import type { ChangeEvent, RefObject } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Sparkles, Upload } from 'lucide-react';

interface OcrStatusHeaderCardProps {
  confidence?: number | null;
  status?: string;
  analyteCount: number;
  isRechecking: boolean;
  isReuploading: boolean;
  reuploadInputRef: RefObject<HTMLInputElement>;
  onRecheck: () => void;
  onReuploadChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

export function OcrStatusHeaderCard({
  confidence,
  status,
  analyteCount,
  isRechecking,
  isReuploading,
  reuploadInputRef,
  onRecheck,
  onReuploadChange,
}: OcrStatusHeaderCardProps) {
  const confidencePct = typeof confidence === 'number' ? Math.round(confidence * 100) : null;
  const isLowQuality =
    (typeof confidence === 'number' && confidence < 0.65) || analyteCount === 0 || status === 'failed';

  const qualityBadge =
    confidencePct === null
      ? null
      : confidencePct >= 80
        ? { label: `High ${confidencePct}%`, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
        : confidencePct >= 65
          ? { label: `Fair ${confidencePct}%`, className: 'bg-amber-50 text-amber-700 border-amber-200' }
          : { label: `Low ${confidencePct}%`, className: 'bg-rose-50 text-rose-700 border-rose-200' };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center flex-shrink-0">
            <Sparkles size={18} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">Extracted Data Preview</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Review and adjust extracted details before saving
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {qualityBadge && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${qualityBadge.className}`}
                >
                  {confidencePct !== null && confidencePct >= 80 && <CheckCircle2 size={11} />}
                  OCR Quality: {qualityBadge.label}
                </span>
              )}
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                {analyteCount} {analyteCount === 1 ? 'parameter' : 'parameters'} detected
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRecheck}
            disabled={isRechecking || isReuploading}
            className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 transition-colors border border-slate-200"
          >
            <RefreshCw size={13} className={isRechecking ? 'animate-spin text-primary-600' : 'text-slate-500'} />
            {isRechecking ? 'Re-checking...' : 'Re-check'}
          </button>
          <button
            type="button"
            onClick={() => reuploadInputRef.current?.click()}
            disabled={isRechecking || isReuploading}
            className="px-3 py-1.5 rounded-xl bg-primary-50 hover:bg-primary-100 disabled:opacity-60 text-primary-700 text-[11px] font-bold flex items-center gap-1.5 transition-colors border border-primary-200/80"
          >
            <Upload size={13} />
            {isReuploading ? 'Re-uploading...' : 'Re-upload'}
          </button>
          <input
            ref={reuploadInputRef}
            type="file"
            accept=".pdf,image/*"
            onChange={onReuploadChange}
            aria-label="Re-upload file"
            className="hidden"
          />
        </div>
      </div>

      {isLowQuality && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-800 text-[11px] font-semibold">
          <AlertTriangle size={15} className="flex-shrink-0 mt-0.5 text-amber-600" />
          <span>
            OCR quality looks low or incomplete. Try <strong>Re-check</strong> for deeper analysis or{' '}
            <strong>Re-upload</strong> a clearer photo.
          </span>
        </div>
      )}
    </div>
  );
}
