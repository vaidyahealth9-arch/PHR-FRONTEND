import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, FileText, Image as ImageIcon, Maximize2, X } from 'lucide-react';

interface DocumentPreviewCardProps {
  file: File | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentPreviewCard({ file }: DocumentPreviewCardProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const isPdf = file ? file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf') : false;
  const isImage = file ? file.type.startsWith('image/') && !isPdf : false;

  useEffect(() => {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    };
  }, [file]);

  if (!file) return null;

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                isPdf ? 'bg-rose-50 text-rose-600' : 'bg-primary-50 text-primary-600'
              }`}
            >
              {isPdf ? <FileText size={18} /> : <ImageIcon size={18} />}
            </div>
            <div className="text-left min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{file.name}</p>
              <p className="text-[11px] text-slate-500 font-medium">
                {isPdf ? 'PDF Document' : 'Image'} &middot; {formatFileSize(file.size)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {isExpanded ? 'Hide' : 'Preview'}
            </span>
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </button>

        {isExpanded && (
          <div className="px-4 pb-4 border-t border-slate-100 pt-3">
            {previewUrl && isImage ? (
              <button
                type="button"
                onClick={() => setIsZoomOpen(true)}
                className="relative group w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-h-56 flex items-center justify-center"
              >
                <img
                  src={previewUrl}
                  alt={file.name}
                  className="w-full max-h-56 object-contain"
                />
                <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-sm">
                  <Maximize2 size={12} /> Tap to zoom
                </span>
              </button>
            ) : previewUrl && isPdf ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <iframe
                  src={previewUrl}
                  title={file.name}
                  className="w-full h-48 bg-white"
                />
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-sm hover:bg-slate-900"
                >
                  <Maximize2 size={12} /> Expand PDF
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                Preview unavailable in this browser.
              </div>
            )}
          </div>
        )}
      </div>

      {isZoomOpen && previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Document Preview"
        >
          <div
            className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
              <p className="text-xs font-bold text-slate-900 truncate">{file.name}</p>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="Close preview"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-2 flex items-center justify-center">
              {isPdf ? (
                <iframe src={previewUrl} title={file.name} className="w-full h-[75vh] bg-white rounded-lg" />
              ) : (
                <img src={previewUrl} alt={file.name} className="max-w-full max-h-[80vh] object-contain rounded-lg" />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
