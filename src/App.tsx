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
  import.meta.env.VITE_HASH_ROUTER === 'true' ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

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
  );
}
