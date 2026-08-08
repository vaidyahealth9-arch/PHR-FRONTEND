import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/client';
import { UserCheck, MapPin, Calendar, User, ArrowRight } from 'lucide-react';

export default function CompleteProfile() {
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handlePostalCodeChange = (value: string) => {
    setPostalCode(value.replace(/\D/g, ''));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.updateMe({
        gender: gender || undefined,
        date_of_birth: dateOfBirth || undefined,
        address_line1: addressLine1 || undefined,
        city: city || undefined,
        postal_code: postalCode || undefined,
      });

      navigate('/', { replace: true });
    } catch (err) {
      // Continue to home even if optional save fails
      navigate('/', { replace: true });
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    navigate('/', { replace: true });
  };

  return (
    <div
      className="min-h-dvh flex items-center justify-center px-4 py-8 bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage:
          "linear-gradient(to bottom right, rgba(6, 54, 72, 0.78), rgba(20, 126, 163, 0.4)), url('/login-bg.png')",
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="bg-gradient-to-r from-primary-700 to-primary-600 px-6 py-6 text-white text-center">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
            <UserCheck className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-bold">Complete Your Profile</h2>
          <p className="text-xs text-primary-100 mt-1">
            Add remaining details for a personalized experience (Optional)
          </p>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800">
                <User className="inline w-3.5 h-3.5 mr-1 text-primary-600" />
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="input rounded-xl border-slate-300 w-full text-xs"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800">
                <Calendar className="inline w-3.5 h-3.5 mr-1 text-primary-600" />
                Date of Birth
              </label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="input rounded-xl border-slate-300 w-full text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-800">
              <MapPin className="inline w-3.5 h-3.5 mr-1 text-primary-600" />
              Address
            </label>
            <input
              type="text"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="Flat, House no., Building, Street"
              className="input rounded-xl border-slate-300 w-full text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="input rounded-xl border-slate-300 w-full text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800">PIN Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => handlePostalCodeChange(e.target.value)}
                placeholder="6-digit PIN"
                maxLength={6}
                className="input rounded-xl border-slate-300 w-full text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 btn btn-primary btn-md rounded-xl font-semibold flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Save & Go to Dashboard <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleSkip}
              className="btn btn-outline btn-md rounded-xl font-semibold text-slate-600 hover:text-slate-800"
            >
              Skip for Now
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
