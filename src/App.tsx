import React from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth, type UserRole } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AdminDashboard from './dashboard/AdminDashboard';
import RecruiterDashboard from './dashboard/RecruiterDashboard';
import StudentDashboard from './dashboard/StudentDashboard';
import AuthPage from './pages/AuthPage';
import LandingPage from './pages/LandingPage';

const useHashRouting =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_HASH_ROUTER === 'true') ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-xl font-bold mb-2">SKILLMAP Interface Recovery</h1>
          <p className="text-sm text-slate-400 max-w-md mb-4">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function RoleProtectedRoute({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D1A] text-slate-300 flex items-center justify-center text-sm">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  if (user.role !== allowedRole) {
    const fallback =
      user.role === 'college_admin' ? '/admin' : user.role === 'recruiter' ? '/recruiter' : '/student';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const Router = useHashRouting ? HashRouter : BrowserRouter;
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <Router>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/student"
              element={
                <RoleProtectedRoute allowedRole="student">
                  <StudentDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <RoleProtectedRoute allowedRole="college_admin">
                  <AdminDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/recruiter"
              element={
                <RoleProtectedRoute allowedRole="recruiter">
                  <RecruiterDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}
