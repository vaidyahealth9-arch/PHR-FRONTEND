import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { ArrowLeft, AlertCircle, Shield, Users } from "lucide-react";

import { TermsModal } from "../components/TermsModal";
import { PrivacyModal } from "../components/PrivacyModal";

const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

export function Signup() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [state, setState] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const navigate = useNavigate();
  const { signup } = useAuth();

  const extractErrorMessage = (err: any, fallback: string) => {
    return (
      err?.response?.data?.error?.message ||
      err?.response?.data?.detail ||
      fallback
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!agreed) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      await signup({
        first_name: firstName,
        last_name: lastName,
        contact_phone: contactPhone,
        contact_email: contactEmail || undefined,
        state: state || undefined,
        country: "India",
      });
      navigate("/otp", {
        replace: true,
        state: {
          phoneNumber: contactPhone,
          autoSendOtp: true,
          fromSignup: true,
        },
      });
    } catch (err: any) {
      setError(extractErrorMessage(err, "Failed to create an account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-dvh flex items-start sm:items-center justify-center px-4 py-5 bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage:
          "linear-gradient(to bottom right, rgba(6, 54, 72, 0.78), rgba(20, 126, 163, 0.4)), url('/login-bg.png')",
      }}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-72 h-72 bg-primary-400/18 rounded-full blur-3xl -top-16 -right-20" />
        <div className="absolute w-64 h-64 bg-success-400/12 rounded-full blur-3xl -bottom-20 -left-20" />
      </div>

      <div className="auth-shell min-w-0">
        <div className="auth-brand-sticky sticky top-3 z-20 glass-panel rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-center">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/logo.png" alt="Vaidya" className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-[0_3px_8px_rgba(15,23,42,0.18)]" />
            <div className="flex flex-col min-w-0">
              <span className="text-base font-lexend font-black text-slate-900 tracking-tight leading-none truncate">VaidyaOne</span>
              <span className="text-[9px] font-medium text-slate-500 leading-none mt-1 truncate">Personal Health Record</span>
            </div>
          </div>
        </div>

        <div className="auth-card">
          <div className="bg-gradient-to-r from-primary-800 to-primary-700 text-white px-4 sm:px-5 pt-4 sm:pt-5 pb-5 sm:pb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-primary-50">
                <Users size={11} /> Step 1 of 4: Basic Details
              </div>
              <h1 className="text-xl sm:text-2xl font-black leading-tight mt-1">Create Account</h1>
              <p className="text-xs text-primary-100 mt-1">Enter your basic details to proceed with OTP verification</p>
            </div>
          </div>

          <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 sm:space-y-5 bg-white">
            {error && (
              <div className="flex gap-3 items-start p-4 bg-danger-50 border border-danger-200 rounded-2xl">
                <AlertCircle className="text-danger-600 flex-shrink-0 mt-0.5" size={20} />
                <p className="text-sm text-danger-700 leading-6">{error}</p>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <section className="space-y-3 sm:space-y-4 rounded-2xl border border-slate-200 p-3.5 sm:p-4 bg-slate-50/50">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Shield size={14} />
                  Necessary Details
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="First Name *" id="first-name" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" required />
                    <Input label="Last Name *" id="last-name" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" required />
                  </div>
                  <Input label="Phone Number (India) *" id="phone-number" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+91 98765 43210" required />
                  <Input label="Email" id="email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="you@example.com" />
                  
                  <div>
                    <label htmlFor="state" className="block text-sm font-semibold text-slate-700 mb-1.5">State *</label>
                    <select id="state" value={state} onChange={(e) => setState(e.target.value)} className="select-clinical rounded-xl border-slate-300" required>
                      <option value="">Select state</option>
                      {INDIAN_STATES_AND_UTS.map((stateOption) => (
                        <option key={stateOption} value={stateOption}>
                          {stateOption}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  By checking this box, you confirm that you have read, understood, and agree to the{" "}
                  <button
                    type="button"
                    onClick={() => setShowTerms(true)}
                    className="text-primary-700 hover:text-primary-800 font-bold underline focus:outline-none"
                  >
                    Terms & Conditions
                  </button>{" "}
                  and{" "}
                  <button
                    type="button"
                    onClick={() => setShowPrivacy(true)}
                    className="text-success-700 hover:text-success-800 font-bold underline focus:outline-none"
                  >
                    Privacy Policy
                  </button>{" "}
                  of VaidyaOne.
                </p>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
                  />
                  <span className="text-[11px] font-semibold text-slate-700">
                    I agree to the Terms of Service and Privacy Policy
                  </span>
                </label>
              </div>

              <Button type="submit" className="w-full btn-primary-clinical rounded-xl py-3.5 text-sm normal-case tracking-normal" size="md" isLoading={loading} disabled={!agreed}>
                Continue to OTP Verification
              </Button>
            </form>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-semibold text-slate-500">Already registered?</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <Link to="/login" className="w-full flex items-center justify-center gap-2 btn btn-secondary btn-md rounded-xl">
              <ArrowLeft className="w-4 h-4" />
              Sign in instead
            </Link>
          </div>
        </div>
      </div>
      
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
    </div>
  );
}
