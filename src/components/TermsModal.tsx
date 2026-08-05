import React from 'react';
import { X, Scale, Shield, AlertTriangle, UserCheck, HelpCircle, FileText, Trash2, Heart, Award, RefreshCw, Lock } from 'lucide-react';

interface TermsModalProps {
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-slate-100 overflow-hidden transform transition-all scale-100">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-gradient-to-r from-primary-50 to-primary-100/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary-600 rounded-2xl text-white shadow-md shadow-primary-500/20">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 leading-tight">Terms & Conditions</h2>
              <p className="text-[10px] font-semibold text-primary-700 tracking-wider uppercase mt-0.5">VaidyaOne • Effective July 2026</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200/50 text-slate-400 hover:text-slate-600 rounded-xl transition-colors"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
          
          <p className="text-sm text-slate-600 leading-relaxed font-medium">
            Welcome to VaidyaOne (Personal Health Record). Please read these Terms & Conditions carefully before using our application. By accessing or using the platform, you acknowledge that you have read, understood, and agreed to be bound by these terms.
          </p>

          <div className="h-px bg-slate-100" />

          {/* 1. Health Data Consent */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-primary-600" />
              1. Consent for Data Collection
            </h3>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-slate-800 mb-1">Health Data Consent</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                By using VaidyaOne, you consent to the collection, storage, processing, and display of your health information for providing the services of this application. Your data will only be processed in accordance with applicable Indian laws and our Privacy Policy.
              </p>
            </div>
          </section>

          {/* 2. User Rights */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary-600" />
              2. User Rights
            </h3>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-slate-800 mb-1.5">Your Rights</h4>
              <p className="text-xs text-slate-600 leading-relaxed mb-2">You may request to:</p>
              <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 pl-1">
                <li>Access your stored health records</li>
                <li>Correct inaccurate personal information</li>
                <li>Download your health records</li>
                <li>Delete your account (subject to legal retention requirements)</li>
              </ul>
            </div>
          </section>

          {/* 3. Data Sharing */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary-600" />
              3. Data Sharing
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Vaidya will never share your personal health information with third parties without your consent, except where required by law or to provide services you have requested.
            </p>
          </section>

          {/* 4. Laboratory Data Disclaimer */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary-600" />
              4. Laboratory Data Disclaimer
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Vaidya only displays laboratory reports received from connected laboratories. We do not modify, verify, or interpret these reports and are not responsible for laboratory errors.
            </p>
          </section>

          {/* 5. Medical Emergencies */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-danger-600" />
              5. Medical Emergencies
            </h3>
            <div className="bg-danger-50 border border-danger-100 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-danger-800 mb-1 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 fill-danger-600 text-danger-600" />
                Medical Emergencies
              </h4>
              <p className="text-xs text-danger-700 leading-relaxed">
                VaidyaOne must not be used during a medical emergency. If you believe you are experiencing a medical emergency, immediately contact your nearest emergency medical service or hospital.
              </p>
            </div>
          </section>

          {/* 6. Limitation of Liability */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-primary-600" />
              6. Limitation of Liability
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Vaidya shall not be liable for any direct, indirect, incidental, or consequential damages arising from the use of the application, reliance on stored records, service interruptions, or inaccurate information supplied by users or connected providers.
            </p>
          </section>

          {/* 7. Account Deletion & Data Retention */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-primary-600" />
              7. Account Deletion & Data Retention
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Upon deletion of your account, your personal information will be removed from active systems within a reasonable period unless retention is required by applicable law or ongoing legal obligations.
            </p>
          </section>

          {/* 8. Intellectual Property */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-primary-600" />
              8. Intellectual Property
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              All content, software, logos, trademarks, and designs within the application remain the intellectual property of Vaidya Health.
            </p>
          </section>

          {/* 9. Service Availability */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-primary-600" />
              9. Service Availability
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              We strive for continuous availability but do not guarantee uninterrupted service. Scheduled maintenance or technical issues may temporarily affect access.
            </p>
          </section>

          {/* 10. Future-proof for ABHA Integration */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary-600" />
              10. Future-proof for ABHA Integration
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              If you choose to link your ABHA account in the future, data exchange will occur only after obtaining your explicit consent in accordance with the Ayushman Bharat Digital Mission (ABDM) framework.
            </p>
          </section>

          {/* 11. Governing Law */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-primary-600" />
              11. Governing Law
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              These Terms shall be governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana.
            </p>
          </section>

          {/* 12. Contact Information */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-primary-600" />
              12. Contact Information
            </h3>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5 pl-4">
              <p className="font-semibold text-slate-700">Questions regarding these Terms may be sent to:</p>
              <p className="font-mono text-primary-700 font-semibold">support@vaidyahealth.in</p>
              <p className="font-bold text-slate-800 mt-1">Vaidya Health</p>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end rounded-b-[2rem]">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-primary-700 hover:bg-primary-800 text-white rounded-xl font-semibold text-sm transition-all shadow-md shadow-primary-500/10 hover:shadow-primary-500/20 hover:-translate-y-0.5"
          >
            I Understand & Close
          </button>
        </div>

      </div>
    </div>
  );
};
