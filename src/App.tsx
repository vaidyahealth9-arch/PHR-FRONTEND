import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { __setAuthFailureRedirectForTests } from './api/client';
import { getStorageItem } from './utils/storage';
import { ErrorBoundary } from './components/ErrorBoundary';
import Layout from './components/Layout';

const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup').then((m) => ({ default: m.Signup })));
const SetPassword = lazy(() => import('./pages/SetPassword'));
const CompleteProfile = lazy(() => import('./pages/CompleteProfile'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Records = lazy(() => import('./pages/Records'));
const RecordView = lazy(() => import('./pages/RecordView'));
const UploadRecord = lazy(() => import('./pages/UploadRecord'));
const Profile = lazy(() => import('./pages/Profile'));
const Billing = lazy(() => import('./pages/Billing'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Settings = lazy(() => import('./pages/Settings'));
const SmartTrack = lazy(() => import('./pages/SmartTrack'));
const SharedReport = lazy(() => import('./pages/SharedReport'));
const CheckIn = lazy(() => import('./pages/CheckIn'));

function PageFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-sm text-slate-500">
      Loading...
    </div>
  );
}

function App() {
  const navigate = useNavigate();

  useEffect(() => {
    __setAuthFailureRedirectForTests(() => {
      navigate('/login', { replace: true });
    });
  }, [navigate]);

  return (
    <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/otp" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/checkin" element={<CheckIn />} />
          <Route path="/share/:token" element={<SharedReport />} />
          <Route path="/set-password" element={<ProtectedRoute><SetPassword /></ProtectedRoute>} />
          <Route path="/complete-profile" element={<ProtectedRoute><CompleteProfile /></ProtectedRoute>} />

          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="records" element={<Records />} />
            <Route path="records/view/:id" element={<RecordView />} />
            <Route path="records/:id" element={<RecordView />} />
            <Route path="upload" element={<UploadRecord />} />
            <Route path="profile" element={<Profile />} />
            <Route path="billing" element={<Billing />} />
            <Route path="smart-track" element={<SmartTrack />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  
  // Show nothing while checking auth
  if (loading) {
    return null;
  }
  
  const hasToken = getStorageItem('access_token');
  
  if (!isAuthenticated && !hasToken) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

export default App;
