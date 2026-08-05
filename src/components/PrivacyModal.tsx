import React from 'react';
import { X, Lock, Eye, Server, Key, Clock, ShieldCheck, Layers, Settings, FileText } from 'lucide-react';

interface PrivacyModalProps {
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-slate-100 overflow-hidden transform transition-all scale-100">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-gradient-to-r from-success-50 to-success-100/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-success-600 rounded-2xl text-white shadow-md shadow-success-500/20">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 leading-tight">Privacy Policy</h2>
              <p className="text-[10px] font-semibold text-success-700 tracking-wider uppercase mt-0.5">VaidyaOne • Effective July 2026</p>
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
            At VaidyaOne, your privacy and health data security are our highest priorities. This Privacy Policy details how we collect, use, store, process, and protect your information in accordance with applicable laws, including the Digital Personal Data Protection Act, 2023 (DPDPA).
          </p>

          <div className="h-px bg-slate-100" />

          {/* 1. What Data is Collected */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Eye className="w-4.5 h-4.5 text-success-600" />
              1. What Data is Collected
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              We collect personal information such as your name, contact phone number, email address, gender, date of birth, address, and state. We also store and process health data, including laboratory reports and medical records uploaded by you or received from connected laboratories.
            </p>
          </section>

          {/* 2. Why it is Collected */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4.5 h-4.5 text-success-600" />
              2. Why it is Collected
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Your data is collected to provide tracking and display of your health records, facilitate sharing, manage your profile, and deliver the services requested through the VaidyaOne application.
            </p>
          </section>

          {/* 3. Where it is Stored */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4.5 h-4.5 text-success-600" />
              3. Where it is Stored
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6 font-semibold text-slate-700">
              All user data is stored on secure cloud servers located within the territory of India in compliance with local regulations.
            </p>
          </section>

          {/* 4. Encryption Practices */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Key className="w-4.5 h-4.5 text-success-600" />
              4. Encryption Practices
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              We implement industry-standard encryption practices. Your data is encrypted in transit using SSL/TLS protocols and encrypted at rest using strong AES-256 cryptographic standards.
            </p>
          </section>

          {/* 5. Data Retention Period */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4.5 h-4.5 text-success-600" />
              5. Data Retention Period
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              We retain your data for as long as your account is active or as necessary to provide services, comply with legal obligations, resolve disputes, and enforce agreements.
            </p>
          </section>

          {/* 6. Cookies & Storage */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-4.5 h-4.5 text-success-600" />
              6. Cookies & Local Storage
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              We use cookies and similar browser local storage technologies to keep you logged in, secure your session, and remember your display preferences.
            </p>
          </section>

          {/* 7. Third-Party Integrations */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4.5 h-4.5 text-success-600" />
              7. Third-Party Integrations
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              VaidyaOne integrates with diagnostic laboratories to receive reports. Future integrations may include the Ayushman Bharat Digital Mission (ABDM) system. Data sharing occurs only with your explicit consent.
            </p>
          </section>

          {/* 8. User Rights */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4.5 h-4.5 text-success-600" />
              8. User Rights
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              You have the right to access, rectify, request download, or delete your health records and personal information. You can manage these rights directly within the application settings.
            </p>
          </section>

          {/* 9. Grievance Officer Details */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4.5 h-4.5 text-success-600" />
              9. Grievance Officer Details (DPDPA 2023)
            </h3>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5 pl-4">
              <p className="font-semibold text-slate-700 leading-relaxed">
                In accordance with India’s Digital Personal Data Protection Act, 2023, you may contact our Grievance Officer for any concerns regarding your personal data processing:
              </p>
              <div className="mt-2 space-y-1">
                <p><span className="font-bold text-slate-800">Grievance Officer:</span> Mr. Vaidya Support Team</p>
                <p><span className="font-bold text-slate-800">Email:</span> <span className="font-mono text-success-700 font-semibold">grievance@vaidyahealth.in</span></p>
                <p><span className="font-bold text-slate-800">Address:</span> Vaidya Health, Hyderabad, Telangana, India</p>
              </div>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end rounded-b-[2rem]">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-success-700 hover:bg-success-800 text-white rounded-xl font-semibold text-sm transition-all shadow-md shadow-success-500/10 hover:shadow-success-500/20 hover:-translate-y-0.5"
          >
            I Understand & Close
          </button>
        </div>

      </div>
    </div>
  );
};
