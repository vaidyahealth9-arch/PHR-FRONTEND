import { useState } from 'react';
import { Building2, Calendar, FileText, Plus, Stethoscope, Tag, X } from 'lucide-react';

interface ReportDetailsCardProps {
  ocrResult: any;
  confirmedTags: string[];
  onChangeField: (field: string, value: string) => void;
  onChangeTags: (tags: string[]) => void;
}

const RECORD_TYPE_OPTIONS = [
  { value: 'lab_report', label: 'Lab Report' },
  { value: 'prescription', label: 'Prescription' },
  { value: 'radiology', label: 'Radiology / Scan' },
  { value: 'other', label: 'Other' },
];

export function ReportDetailsCard({
  ocrResult,
  confirmedTags,
  onChangeField,
  onChangeTags,
}: ReportDetailsCardProps) {
  const [tagInput, setTagInput] = useState('');

  const addTag = () => {
    const cleaned = tagInput.trim();
    if (!cleaned) return;
    if (!confirmedTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onChangeTags([...confirmedTags, cleaned]);
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove: string) => {
    onChangeTags(confirmedTags.filter((t) => t !== tagToRemove));
  };

  const inputClass =
    'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white transition-all';
  const labelClass = 'flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Report Details</h4>
        <span className="text-[10px] font-bold text-slate-400">Editable</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="preview-title">
            <FileText size={11} /> Report Title
          </label>
          <input
            id="preview-title"
            type="text"
            value={ocrResult?.extracted_title || ''}
            onChange={(e) => onChangeField('extracted_title', e.target.value)}
            placeholder="e.g. Complete Blood Count (CBC)"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="preview-type">
            Record Type
          </label>
          <select
            id="preview-type"
            value={ocrResult?.extracted_record_type || 'lab_report'}
            onChange={(e) => onChangeField('extracted_record_type', e.target.value)}
            className={inputClass}
          >
            {RECORD_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="preview-date">
            <Calendar size={11} /> Report Date
          </label>
          <input
            id="preview-date"
            type="date"
            value={(ocrResult?.extracted_issued_date || '').slice(0, 10)}
            onChange={(e) => onChangeField('extracted_issued_date', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="preview-facility">
            <Building2 size={11} /> Source Facility / Lab
          </label>
          <input
            id="preview-facility"
            type="text"
            value={ocrResult?.extracted_source_facility || ''}
            onChange={(e) => onChangeField('extracted_source_facility', e.target.value)}
            placeholder="Not detected — enter lab name"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="preview-doctor">
            <Stethoscope size={11} /> Doctor / Referred By
          </label>
          <input
            id="preview-doctor"
            type="text"
            value={ocrResult?.extracted_source_doctor || ''}
            onChange={(e) => onChangeField('extracted_source_doctor', e.target.value)}
            placeholder="Not detected — enter doctor"
            className={inputClass}
          />
        </div>
      </div>

      <div className="pt-1 border-t border-slate-100 space-y-2">
        <label className={labelClass} htmlFor="preview-tag-input">
          <Tag size={11} /> Tags
        </label>
        <div className="flex flex-wrap gap-1.5">
          {confirmedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 border border-primary-200/70 text-[11px] font-bold"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove tag ${tag}`}
                className="hover:text-primary-900 rounded-full p-0.5"
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {confirmedTags.length === 0 && (
            <span className="text-[11px] text-slate-400 italic">No tags yet</span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            id="preview-tag-input"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTag();
              }
            }}
            placeholder="Add a tag (e.g. CBC, Thyroid)"
            className={inputClass}
          />
          <button
            type="button"
            onClick={addTag}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 flex-shrink-0 transition-colors"
          >
            <Plus size={14} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
