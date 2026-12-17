import { useEffect, useState, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, 
  Check, 
  TrendingUp,
  AlertCircle,
  User
} from 'lucide-react';
import { useConfirmOCR, useExtractOCR, useProfiles, useUploadRecord } from '../hooks/useApi';
import { useActiveProfile } from '../context/ProfileContext';
import { ocrApi } from '../api/client';
import { compressImageIfNeeded } from '../utils/imageCompression';
import BackButton from '../components/BackButton';
import { getStorageItem } from '../utils/storage';

export default function UploadRecord() {
  const navigate = useNavigate();
  const { activeProfileId } = useActiveProfile();

  const { data: profilesList } = useProfiles();
  const uploadMutation = useUploadRecord();
  const extractMutation = useExtractOCR();
  const confirmMutation = useConfirmOCR();
  
  const [formData, setFormData] = useState({
    profile_id: '',
    record_type: 'lab_report',
    title: '',
    description: '',
    issued_date: '',
    source_facility: '',
    source_doctor: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showPickerOptions, setShowPickerOptions] = useState(false);

  const handleUploadAreaClick = (e: React.MouseEvent) => {
    if (Capacitor.isNativePlatform()) {
      e.preventDefault();
      setShowPickerOptions(true);
    }
  };

  const handleCameraCapture = async (source: 'camera' | 'photos') => {
    try {
      const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      });
      
      if (photo.webPath) {
        const response = await fetch(photo.webPath);
        const blob = await response.blob();
        const generatedFile = new File([blob], `medical-record-${Date.now()}.${photo.format}`, { type: blob.type });
        setFile(generatedFile);
      }
    } catch (err) {
      console.error('Camera capture error:', err);
    } finally {
      setShowPickerOptions(false);
    }
  };
  const [uploadedRecordId, setUploadedRecordId] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedTags, setConfirmedTags] = useState<string[]>([]);
  const [analytes, setAnalytes] = useState<any[]>([]);

  useEffect(() => {
    if (!profilesList || profilesList.length === 0 || formData.profile_id) return;
    const storedActiveProfileId = getStorageItem('active_profile_id');
    const nextProfileId = storedActiveProfileId || String(profilesList[0].id);
    setFormData((prev) => ({ ...prev, profile_id: nextProfileId }));
  }, [profilesList, formData.profile_id, activeProfileId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    const maxBytes = 15 * 1024 * 1024;
    const allowedTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/webp']);
    if (file.size > maxBytes) {
      setErrorMessage('File exceeds the 15 MB maximum upload limit.');
      return;
    }
    if (file.type && !allowedTypes.has(file.type)) {
      setErrorMessage('Only PDF, JPEG, PNG, and WEBP files are supported.');
      return;
    }

    setErrorMessage(null);
    const fileToUpload = await compressImageIfNeeded(file);
    const formDataToSend = new FormData();
    formDataToSend.append('file', fileToUpload);
    formDataToSend.append('profile_id', formData.profile_id);
    formDataToSend.append('record_type', formData.record_type);
    formDataToSend.append('title', formData.title.trim() || file.name);

    try {
      const uploadResponse = await uploadMutation.mutateAsync(formDataToSend);
      const recordId = String(uploadResponse.data.record_id);
      setUploadedRecordId(recordId);

      const extractResponse = await extractMutation.mutateAsync(recordId);
      let finalOcr = extractResponse.data;

      // Poll if backend returned async processing status
      let attempts = 0;
      while (
        finalOcr &&
        (finalOcr.status === 'processing' || finalOcr.status === 'pending') &&
        attempts < 20
      ) {
        await new Promise((r) => window.setTimeout(r, 1500));
        const pollRes = await ocrApi.get(recordId);
        finalOcr = pollRes.data;
        attempts += 1;
      }

      setOcrResult(finalOcr);
      setConfirmedTags(finalOcr.extracted_tags || []);
      const extractedAnalytes = finalOcr.analytes || finalOcr.extracted_analytes || [];
      setAnalytes(
        extractedAnalytes.map((a: any) => ({
          analyte_name: a.analyte_name || a.name || '',
          value: String(a.value ?? ''),
          unit: a.unit || '',
          reference_range: a.reference_range || '',
          status: a.status || 'normal',
        }))
      );
    } catch (err: any) {
      const apiMsg = err?.response?.data?.error?.message || err?.response?.data?.detail?.message;
      setErrorMessage(apiMsg || 'Upload failed. Please check the file and try again.');
    }
  };

  const handleConfirm = async () => {
    if (!uploadedRecordId || !ocrResult) return;
    try {
      await confirmMutation.mutateAsync({
        recordId: uploadedRecordId,
        payload: {
          title: ocrResult.extracted_title,
          record_type: ocrResult.extracted_record_type,
          issued_date: ocrResult.extracted_issued_date || undefined,
          source_facility: ocrResult.extracted_source_facility,
          source_doctor: ocrResult.extracted_source_doctor,
          confirmed_tags: confirmedTags,
          ...(analytes.length > 0
            ? {
                analytes: analytes
                  .filter((a: any) => (a.analyte_name || '').trim() && String(a.value ?? '').trim())
                  .map((a: any) => ({
                    analyte_name: String(a.analyte_name).trim(),
                    value: String(a.value).trim(),
                    unit: a.unit ? String(a.unit).trim() : null,
                    reference_range: a.reference_range ? String(a.reference_range).trim() : null,
                    status: a.status || 'normal',
                  })),
              }
            : {}),
        },
      });
      navigate('/records');
    } catch {
      setErrorMessage('Failed to save record. Please try again.');
    }
  };

  // Find the selected profile name for display
  const selectedProfile = profilesList?.find((p: any) => String(p.id) === String(formData.profile_id));

  return (
    <div className="w-full py-4 pb-6 space-y-4 sm:space-y-5">
      {/* Navigation Header */}
      <header className="flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Upload Record</h1>
          <p className="text-xs font-medium text-slate-500 mt-0.5">Add a medical document to your health records</p>
        </div>
      </header>

      {!uploadedRecordId ? (
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Active Profile Banner */}
          {selectedProfile && (
            <div className="flex items-center gap-3 px-4 py-3 bg-primary-50 border border-primary-100 rounded-2xl">
              <div className="w-8 h-8 bg-primary-700 rounded-xl flex items-center justify-center text-white flex-shrink-0">
                <User size={15} strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black text-primary-500 uppercase tracking-widest">Uploading for</p>
                <p className="text-xs font-black text-primary-800 truncate">{selectedProfile.full_name}</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-[2rem] border border-slate-100 p-6 shadow-sm space-y-6">
            {/* File Drop Zone */}
            <div className="relative">
              <input 
                type="file" 
                ref={fileInputRef}
                accept="image/*,application/pdf" 
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 ${Capacitor.isNativePlatform() ? 'pointer-events-none' : ''}`}
                required={!file} 
              />
              <div 
                onClick={handleUploadAreaClick}
                className={`border-2 border-dashed rounded-[2rem] p-10 text-center transition-all ${file ? 'border-success-200 bg-success-50/20' : 'border-primary-100 bg-primary-50/10'}`}
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm ${file ? 'bg-success-700 text-white' : 'bg-white text-primary-700'}`}>
                  {file ? <Check size={28} strokeWidth={3} /> : <Upload size={28} strokeWidth={3} />}
                </div>
                <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                  {file ? file.name : 'Tap to select a file'}
                </h3>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mt-1">
                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'PDF or Image (JPG, PNG)'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Profile Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Select Profile</label>
                <select 
                  value={formData.profile_id} 
                  onChange={(e) => setFormData({...formData, profile_id: e.target.value})}
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-primary-600 appearance-none"
                >
                  {profilesList?.map((p: any) => <option key={p.id} value={p.id}>{p.full_name}{p.is_primary ? ' (Primary)' : ''}</option>)}
                </select>
              </div>

              {/* Record Title */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Record Title <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                <input 
                  type="text" 
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g. Blood Test - June 2024"
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold placeholder:text-slate-300 placeholder:font-normal focus:ring-2 focus:ring-primary-600"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-2xl border border-rose-100 text-rose-600 text-xs font-bold">
                <AlertCircle size={16} className="flex-shrink-0" />
                {errorMessage}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={uploadMutation.isPending || !file}
            className="w-full p-4 bg-primary-700 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-primary-100 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploadMutation.isPending ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing...</>
            ) : (
              <><Upload size={16} /> Upload Record</>
            )}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          {/* OCR Preview */}
          <div className="bg-gradient-to-br from-primary-800 to-primary-700 rounded-[2rem] p-6 text-white relative overflow-hidden shadow-premium">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/20 rounded-full blur-3xl -mr-16 -mt-16" />
            <div className="relative space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg text-white border border-white/20">
                  <TrendingUp size={22} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-tight">Extracted Data Preview</h3>
                  <p className="text-[10px] font-semibold text-primary-200 mt-0.5">Review the extracted information below</p>
                </div>
              </div>

              {analytes.length > 0 ? (
                <div className="space-y-2.5">
                  {analytes.map((item: any, idx: number) => (
                    <div key={idx} className="bg-white/10 rounded-2xl p-3 border border-white/10 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={item.analyte_name || ''}
                          onChange={(e) =>
                            setAnalytes((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, analyte_name: e.target.value } : row))
                            )
                          }
                          placeholder="Parameter name"
                          className="bg-white/90 text-slate-900 text-xs font-bold rounded-lg px-2.5 py-1.5"
                        />
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={item.value || ''}
                            onChange={(e) =>
                              setAnalytes((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row))
                              )
                            }
                            placeholder="Value"
                            className="w-full bg-white/90 text-slate-900 text-xs font-bold rounded-lg px-2.5 py-1.5"
                          />
                          <input
                            type="text"
                            value={item.unit || ''}
                            onChange={(e) =>
                              setAnalytes((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, unit: e.target.value } : row))
                              )
                            }
                            placeholder="Unit"
                            className="w-20 bg-white/90 text-slate-900 text-xs rounded-lg px-2 py-1.5"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={item.reference_range || ''}
                          onChange={(e) =>
                            setAnalytes((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, reference_range: e.target.value } : row))
                            )
                          }
                          placeholder="Printed ref range (e.g. 13.0 - 17.0)"
                          className="flex-1 bg-white/85 text-slate-800 text-[11px] rounded-lg px-2.5 py-1"
                        />
                        <button
                          type="button"
                          onClick={() => setAnalytes((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[11px] font-bold text-rose-200 hover:text-white px-2 py-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/10 rounded-2xl p-4 border border-white/10 text-center">
                  <p className="text-xs font-semibold text-primary-100 opacity-80">
                    File uploaded. Add parameters below or confirm to save to your records.
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  setAnalytes((prev) => [
                    ...prev,
                    { analyte_name: '', value: '', unit: '', reference_range: '', status: 'normal' },
                  ])
                }
                className="w-full py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
              >
                + Add Parameter Row
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-100 p-6 shadow-sm space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Source Facility</h4>
                <div className="px-2 py-0.5 bg-success-50 rounded-full text-[8px] font-black text-success-700 uppercase tracking-widest">Extracted</div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <p className="text-xs font-black text-slate-900">{ocrResult?.extracted_source_facility || 'Not detected'}</p>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-2xl border border-rose-100 text-rose-600 text-xs font-bold">
                <AlertCircle size={16} className="flex-shrink-0" />
                {errorMessage}
              </div>
            )}

            <button
              onClick={handleConfirm}
              disabled={confirmMutation.isPending}
              className="w-full p-4 bg-primary-700 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-primary-100 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              {confirmMutation.isPending ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
              ) : (
                <><Check size={16} strokeWidth={3} /> Confirm & Save</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Native Bottom Sheet picker options */}
      {showPickerOptions && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end justify-center animate-fade-in" onClick={() => setShowPickerOptions(false)}>
          <div 
            className="w-full max-w-md bg-white rounded-t-[2rem] p-6 space-y-4 shadow-2xl border-t border-slate-100 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-2" />
            <h4 className="text-sm font-lexend font-black text-slate-800 text-center uppercase tracking-wider">Select Record Source</h4>
            <div className="grid grid-cols-3 gap-3">
              <button 
                type="button"
                onClick={() => handleCameraCapture('camera')}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-700 font-bold text-[11px] gap-2 active:scale-95 transition-transform"
              >
                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-700">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>
                </div>
                Camera
              </button>
              <button 
                type="button"
                onClick={() => handleCameraCapture('photos')}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-700 font-bold text-[11px] gap-2 active:scale-95 transition-transform"
              >
                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-700">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                </div>
                Gallery
              </button>
              <button 
                type="button"
                onClick={() => {
                  fileInputRef.current?.click();
                  setShowPickerOptions(false);
                }}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-700 font-bold text-[11px] gap-2 active:scale-95 transition-transform"
              >
                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-700">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M9 15h6"/><path d="M9 11h6"/></svg>
                </div>
                Files / PDF
              </button>
            </div>
            <button 
              type="button"
              onClick={() => setShowPickerOptions(false)}
              className="w-full py-3 bg-slate-100 rounded-xl font-bold text-xs text-slate-600 active:scale-95 transition-transform"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
