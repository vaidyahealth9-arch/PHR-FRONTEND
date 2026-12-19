import type { ChangeEvent, RefObject } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { AnalyteEditorCard, type PreviewAnalyteRow } from './AnalyteEditorCard';
import { DocumentPreviewCard } from './DocumentPreviewCard';
import { OcrStatusHeaderCard } from './OcrStatusHeaderCard';
import { ReportDetailsCard } from './ReportDetailsCard';

interface OcrPreviewStepProps {
  file: File | null;
  ocrResult: any;
  confirmedTags: string[];
  analytes: PreviewAnalyteRow[];
  errorMessage: string | null;
  isRechecking: boolean;
  isReuploading: boolean;
  isConfirming: boolean;
  reuploadInputRef: RefObject<HTMLInputElement>;
  onRecheck: () => void;
  onReuploadChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onChangeOcrField: (field: string, value: string) => void;
  onChangeTags: (tags: string[]) => void;
  onChangeAnalytes: (updater: (prev: PreviewAnalyteRow[]) => PreviewAnalyteRow[]) => void;
  onConfirm: () => void;
}

export function OcrPreviewStep({
  file,
  ocrResult,
  confirmedTags,
  analytes,
  errorMessage,
  isRechecking,
  isReuploading,
  isConfirming,
  reuploadInputRef,
  onRecheck,
  onReuploadChange,
  onChangeOcrField,
  onChangeTags,
  onChangeAnalytes,
  onConfirm,
}: OcrPreviewStepProps) {
  return (
    <div className="space-y-4">
      <DocumentPreviewCard file={file} />

      <OcrStatusHeaderCard
        confidence={ocrResult?.confidence}
        status={ocrResult?.status}
        analyteCount={analytes.length}
        isRechecking={isRechecking}
        isReuploading={isReuploading}
        reuploadInputRef={reuploadInputRef}
        onRecheck={onRecheck}
        onReuploadChange={onReuploadChange}
      />

      <ReportDetailsCard
        ocrResult={ocrResult}
        confirmedTags={confirmedTags}
        onChangeField={onChangeOcrField}
        onChangeTags={onChangeTags}
      />

      <AnalyteEditorCard analytes={analytes} onChangeAnalytes={onChangeAnalytes} />

      {errorMessage && (
        <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-2xl border border-rose-200 text-rose-700 text-xs font-bold">
          <AlertCircle size={16} className="flex-shrink-0" />
          {errorMessage}
        </div>
      )}

      <div className="pt-1 pb-4 space-y-2.5">
        <p className="text-[11px] text-center text-slate-500 font-medium px-2">
          Please verify extracted values, units, and dates against your original report before saving.
        </p>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isConfirming || isRechecking || isReuploading}
          className="w-full p-4 bg-primary-700 hover:bg-primary-800 disabled:opacity-60 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-primary-100 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
        >
          {isConfirming ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Check size={16} strokeWidth={3} /> Confirm & Save
            </>
          )}
        </button>
      </div>
    </div>
  );
}
