import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Receipt, RefreshCw, IndianRupee, CheckCircle2, Clock, XCircle, AlertCircle, ChevronRight, X } from 'lucide-react';
import { limsApi } from '../api/client';
import { useActiveProfile } from '../context/ProfileContext';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '../components/PageHeader';
import ProfileSwitcher from '../components/ProfileSwitcher';
import EmptyState from '../components/EmptyState';

interface BillData {
  billId: number;
  invoiceNumber: string;
  status: string;
  totalAmount: number | null;
  discountAmount: number | null;
  netAmount: number | null;
  amountPaid: number | null;
  amountDue: number | null;
  paymentMethod: string | null;
  invoiceDate: string;
  patientName: string | null;
}

function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '₹0';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function getStatusStyle(status: string) {
  const s = (status || '').toUpperCase();
  if (s === 'PAID') return { label: 'Paid', icon: CheckCircle2, bg: 'var(--phr-normal-soft)', fg: 'var(--phr-normal-ink)', dot: 'var(--phr-normal)' };
  if (s === 'PARTIALLY_PAID') return { label: 'Partial', icon: Clock, bg: 'var(--phr-warn-soft)', fg: 'var(--phr-warn-ink)', dot: 'var(--phr-warn)' };
  if (s === 'CANCELLED') return { label: 'Cancelled', icon: XCircle, bg: 'var(--phr-danger-soft)', fg: 'var(--phr-danger-ink)', dot: 'var(--phr-danger)' };
  if (s === 'DUE' || s === 'ISSUED')
    return { label: s === 'DUE' ? 'Due' : 'Issued', icon: AlertCircle, bg: 'var(--phr-warn-soft)', fg: 'var(--phr-warn-ink)', dot: 'var(--phr-warn)' };
  return { label: status, icon: Clock, bg: 'var(--phr-surface-subtle)', fg: 'var(--phr-text-secondary)', dot: 'var(--phr-text-muted)' };
}

export default function Billing() {
  const { profiles, activeProfileId } = useActiveProfile();
  const [selectedBill, setSelectedBill] = useState<BillData | null>(null);
  const validActiveProfileId =
    activeProfileId && profiles.some((p) => p.id === activeProfileId) ? activeProfileId : '';

  const { data: bills = [], isLoading: loading, isError, refetch } = useQuery<BillData[]>({
    queryKey: ['bills', validActiveProfileId],
    queryFn: async () => {
      const res = await limsApi.getLinkedBills(validActiveProfileId || undefined);
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: !!validActiveProfileId,
  });

  const error = isError ? 'Failed to load billing statements. Please try again.' : null;
  const fetchBills = () => {
    refetch();
  };

  const totalBilled = bills.reduce((sum, b) => sum + (b.netAmount || 0), 0);
  const totalPaid = bills.reduce((sum, b) => sum + (b.amountPaid || 0), 0);
  const totalDue = bills.reduce((sum, b) => sum + (b.amountDue || 0), 0);

  const headerStats = [
    { label: 'Billed', value: formatCurrency(totalBilled) },
    { label: 'Paid', value: formatCurrency(totalPaid) },
    { label: 'Due', value: formatCurrency(totalDue) },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-2 pb-6 space-y-4">
      <PageHeader
        icon={<IndianRupee size={20} strokeWidth={2.2} />}
        title="Billing & Receipts"
        subtitle="Lab invoices & payment history"
        stats={headerStats}
        action={
          <button
            onClick={fetchBills}
            className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all active:scale-95"
            style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)', color: 'var(--phr-text-secondary)' }}
            title="Refresh bills"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        }
      />

      <ProfileSwitcher label="Viewing bills for" />

      <div className="flex items-center justify-between px-0.5 pt-1">
        <p className="section-label mb-0">Invoices</p>
        <span className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--phr-text-muted)' }}>
          {bills.length} total
        </span>
      </div>

      {loading ? (
        <div className="py-16 text-center space-y-3">
          <div
            className="w-9 h-9 border-2 rounded-full animate-spin mx-auto"
            style={{ borderColor: 'var(--phr-brand-soft)', borderTopColor: 'var(--phr-brand)' }}
          />
          <p className="text-xs font-semibold" style={{ color: 'var(--phr-text-muted)' }}>
            Loading invoices...
          </p>
        </div>
      ) : error ? (
        <div
          className="p-6 rounded-2xl border text-center space-y-3"
          style={{ backgroundColor: 'var(--phr-danger-soft)', borderColor: 'var(--phr-border)' }}
        >
          <AlertCircle className="w-9 h-9 mx-auto" style={{ color: 'var(--phr-danger)' }} />
          <p className="text-sm font-bold" style={{ color: 'var(--phr-danger-ink)' }}>
            {error}
          </p>
          <button onClick={fetchBills} className="btn btn-secondary h-9 px-5 text-xs font-bold uppercase">
            Retry
          </button>
        </div>
      ) : bills.length === 0 ? (
        <EmptyState
          icon={<Receipt size={24} />}
          title="No invoices yet"
          subtitle="Visit a connected lab to see billing statements here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {bills.map((bill, idx) => {
            const st = getStatusStyle(bill.status);
            const StatusIcon = st.icon;
            return (
              <motion.button
                key={bill.billId}
                type="button"
                onClick={() => setSelectedBill(bill)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="w-full text-left rounded-[20px] border p-4 space-y-3 transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.99]"
                style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--phr-text-muted)' }}>
                      Invoice #{bill.invoiceNumber}
                    </p>
                    <h4 className="font-lexend text-lg font-extrabold tabular-nums mt-0.5" style={{ color: 'var(--phr-text)' }}>
                      {formatCurrency(bill.netAmount)}
                    </h4>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0"
                    style={{ backgroundColor: st.bg, color: st.fg }}
                  >
                    <StatusIcon className="w-3 h-3" strokeWidth={2.4} />
                    {st.label}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-2 border-t border-dashed" style={{ borderColor: 'var(--phr-border)' }}>
                  <div className="min-w-0 truncate" style={{ color: 'var(--phr-text-muted)' }}>
                    <span className="font-semibold" style={{ color: 'var(--phr-text-secondary)' }}>
                      {bill.patientName || 'Primary Member'}
                    </span>
                    {' • '}
                    {bill.invoiceDate
                      ? new Date(bill.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                      : '—'}
                  </div>
                  <ChevronRight size={15} style={{ color: 'var(--phr-text-muted)' }} className="shrink-0" />
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Support Footer */}
      <div
        className="rounded-2xl border p-3.5"
        style={{ backgroundColor: 'var(--phr-surface-subtle)', borderColor: 'var(--phr-border)' }}
      >
        <div className="flex items-center gap-2 mb-1">
          <AlertCircle size={13} style={{ color: 'var(--phr-text-muted)' }} />
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--phr-text-muted)' }}>
            Billing Support
          </p>
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--phr-text-secondary)' }}>
          Payment processing can take up to 24 hours. For disputes, contact your lab directly using the invoice number.
        </p>
      </div>

      {/* Receipt Detail Modal */}
      <AnimatePresence>
        {selectedBill && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedBill(null)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-[26px] sm:rounded-[24px] p-5 space-y-4 shadow-2xl border"
              style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)', color: 'var(--phr-text)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase mb-1.5"
                    style={{ backgroundColor: getStatusStyle(selectedBill.status).bg, color: getStatusStyle(selectedBill.status).fg }}
                  >
                    {getStatusStyle(selectedBill.status).label}
                  </span>
                  <h3 className="text-lg font-bold">Invoice #{selectedBill.invoiceNumber}</h3>
                  <p className="text-xs" style={{ color: 'var(--phr-text-muted)' }}>
                    {selectedBill.invoiceDate
                      ? new Date(selectedBill.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                      : '—'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedBill(null)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-text-secondary)' }}
                  aria-label="Close receipt"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="rounded-2xl p-4 space-y-2.5 text-sm" style={{ backgroundColor: 'var(--phr-surface-subtle)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--phr-text-muted)' }}>Patient</span>
                  <span className="font-semibold">{selectedBill.patientName || 'Primary Member'}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--phr-text-muted)' }}>Payment mode</span>
                  <span className="font-semibold capitalize">{selectedBill.paymentMethod || '—'}</span>
                </div>
                {(selectedBill.discountAmount ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--phr-text-muted)' }}>Discount</span>
                    <span className="font-semibold tabular-nums">-{formatCurrency(selectedBill.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span style={{ color: 'var(--phr-text-muted)' }}>Paid</span>
                  <span className="font-semibold tabular-nums" style={{ color: 'var(--phr-normal-ink)' }}>
                    {formatCurrency(selectedBill.amountPaid)}
                  </span>
                </div>
                {(selectedBill.amountDue ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--phr-text-muted)' }}>Due</span>
                    <span className="font-bold tabular-nums" style={{ color: 'var(--phr-danger-ink)' }}>
                      {formatCurrency(selectedBill.amountDue)}
                    </span>
                  </div>
                )}
                <div
                  className="flex justify-between pt-2.5 border-t border-dashed font-bold"
                  style={{ borderColor: 'var(--phr-border-strong)' }}
                >
                  <span>Net Amount</span>
                  <span className="font-lexend text-base tabular-nums">{formatCurrency(selectedBill.netAmount)}</span>
                </div>
              </div>

              <button type="button" onClick={() => setSelectedBill(null)} className="phr-brand-btn w-full py-3 rounded-2xl text-xs font-bold">
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
