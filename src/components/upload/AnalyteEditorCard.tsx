import { Plus, Trash2 } from 'lucide-react';

export interface PreviewAnalyteRow {
  analyte_name: string;
  value: string;
  unit: string;
  reference_range: string;
  status: string;
}

interface AnalyteEditorCardProps {
  analytes: PreviewAnalyteRow[];
  onChangeAnalytes: (updater: (prev: PreviewAnalyteRow[]) => PreviewAnalyteRow[]) => void;
}

const STATUS_OPTIONS = [
  { value: 'normal', label: 'Normal', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'low', label: 'Low', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'high', label: 'High', className: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export function AnalyteEditorCard({ analytes, onChangeAnalytes }: AnalyteEditorCardProps) {
  const updateRow = (idx: number, patch: Partial<PreviewAnalyteRow>) => {
    onChangeAnalytes((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const removeRow = (idx: number) => {
    onChangeAnalytes((prev) => prev.filter((_, i) => i !== idx));
  };

  const addRow = () => {
    onChangeAnalytes((prev) => [
      ...prev,
      { analyte_name: '', value: '', unit: '', reference_range: '', status: 'normal' },
    ]);
  };

  const inputClass =
    'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all';
  const labelClass = 'block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Parameters / Results</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Verify values, units, and printed reference ranges</p>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
          {analytes.length}
        </span>
      </div>

      {analytes.length > 0 ? (
        <div className="space-y-2.5">
          {analytes.map((item, idx) => {
            const currentStatus = (item.status || 'normal').toLowerCase();
            const statusMeta = STATUS_OPTIONS.find((s) => s.value === currentStatus) || STATUS_OPTIONS[0];
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <label className={labelClass}>Parameter</label>
                    <input
                      type="text"
                      value={item.analyte_name || ''}
                      onChange={(e) => updateRow(idx, { analyte_name: e.target.value })}
                      placeholder="e.g. Hemoglobin"
                      className={inputClass}
                    />
                  </div>
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      aria-label={`Remove parameter ${item.analyte_name || idx + 1}`}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-4">
                    <label className={labelClass}>Value</label>
                    <input
                      type="text"
                      value={item.value || ''}
                      onChange={(e) => updateRow(idx, { value: e.target.value })}
                      placeholder="14.2"
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-3">
                    <label className={labelClass}>Unit</label>
                    <input
                      type="text"
                      value={item.unit || ''}
                      onChange={(e) => updateRow(idx, { unit: e.target.value })}
                      placeholder="g/dL"
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-5">
                    <label className={labelClass}>Ref Range</label>
                    <input
                      type="text"
                      value={item.reference_range || ''}
                      onChange={(e) => updateRow(idx, { reference_range: e.target.value })}
                      placeholder="13.0 - 17.0"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider mr-1">Status</span>
                  {STATUS_OPTIONS.map((opt) => {
                    const active = statusMeta.value === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateRow(idx, { status: opt.value })}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-all ${
                          active
                            ? opt.className
                            : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
          <p className="text-xs font-semibold text-slate-500">
            No parameters detected automatically. Add them manually below or try Re-check / Re-upload above.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={addRow}
        className="w-full py-2.5 rounded-xl border border-dashed border-primary-300 bg-primary-50/50 hover:bg-primary-50 text-primary-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
      >
        <Plus size={14} /> Add Parameter Row
      </button>
    </div>
  );
}
