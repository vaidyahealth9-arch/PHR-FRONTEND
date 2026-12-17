import { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, ArrowRight } from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';

interface PwaInstallGateProps {
  tokenNumber: string;
  labName: string;
  patientName: string;
  onOpenDashboard: () => void;
}

export function PwaInstallGate({
  tokenNumber,
  labName,
  patientName,
  onOpenDashboard,
}: PwaInstallGateProps) {
  const { isStandalone, isIos, canPromptInstall, promptInstall } = usePwaInstall();
  const [bypassed, setBypassed] = useState(false);
  const [installing, setInstalling] = useState(false);

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const accepted = await promptInstall();
      if (accepted) {
        setBypassed(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  if (isStandalone || bypassed) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-6 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={32} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Checked In at {labName}
            </p>
            <h1 className="text-xl font-bold text-slate-900 mt-1">
              You&apos;re in the Reception Queue
            </h1>
            <p className="text-sm text-slate-500 mt-1">Patient: {patientName}</p>
          </div>

          <div className="bg-primary-50 border border-primary-100 rounded-2xl py-5 px-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-700">
              Your Queue Token
            </p>
            <p className="text-4xl font-extrabold text-primary-900 tracking-tight mt-1">
              {tokenNumber}
            </p>
            <p className="text-xs text-primary-700 mt-2">
              Please wait for your token to be called at the reception desk.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="w-full py-3 px-4 rounded-xl bg-primary-700 hover:bg-primary-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            Open Vaidya PHR
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-800/90 border border-slate-700 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary-600/20 border border-primary-500/40 flex items-center justify-center text-primary-300">
            <Smartphone size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Check-In Confirmed ({labName})
            </p>
            <h1 className="text-lg font-bold text-white">
              Install Vaidya PHR App
            </h1>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          Install the Vaidya Health app on your phone to reveal your reception queue token and receive your lab reports automatically.
        </p>

        {canPromptInstall ? (
          <button
            type="button"
            onClick={handleInstallClick}
            disabled={installing}
            className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Download size={18} />
            {installing ? 'Installing App...' : 'Install Vaidya PHR App'}
          </button>
        ) : isIos ? (
          <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-4 space-y-2.5 text-sm text-slate-200">
            <p className="font-semibold text-white flex items-center gap-2">
              <Share size={16} className="text-primary-400" />
              Install on iPhone / iPad:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300">
              <li>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Open <strong>Vaidya Health</strong> from your home screen.</li>
            </ol>
          </div>
        ) : (
          <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-4 text-xs text-slate-300 space-y-1.5">
            <p className="font-semibold text-white">Add to Home Screen:</p>
            <p>Open your browser menu (⋮) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setBypassed(true)}
          className="w-full py-2 text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 transition-colors"
        >
          I&apos;ve installed it / Continue in mobile browser
        </button>
      </div>
    </div>
  );
}
