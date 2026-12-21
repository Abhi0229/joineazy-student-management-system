import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Layers,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './routes/RouteGuards.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';

import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';

import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentGroups from './pages/student/StudentGroups.jsx';
import StudentAssignments from './pages/student/StudentAssignments.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminAssignments from './pages/admin/AdminAssignments.jsx';
import AdminGroups from './pages/admin/AdminGroups.jsx';
import AdminStudents from './pages/admin/AdminStudents.jsx';

const studentNav = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/groups', label: 'My Groups', icon: Users },
  { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
];

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/admin/groups', label: 'Groups', icon: Layers },
  { to: '/admin/students', label: 'Students', icon: Users },
];

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />

            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />

            {/* Student Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout roleLabel="Student Portal" navItems={studentNav} />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="groups" element={<StudentGroups />} />
              <Route path="assignments" element={<StudentAssignments />} />
            </Route>

            {/* Admin / Professor Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout roleLabel="Professor Portal" navItems={adminNav} />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="assignments" element={<AdminAssignments />} />
              <Route path="groups" element={<AdminGroups />} />
              <Route path="students" element={<AdminStudents />} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
