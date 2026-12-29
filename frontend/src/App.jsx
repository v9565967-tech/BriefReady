import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ClientDashboardPage from './pages/ClientDashboardPage';
import ProjectSubmissionPage from './pages/ProjectSubmissionPage';
import FreelancerDashboardPage from './pages/FreelancerDashboardPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import RequirementReviewPage from './pages/RequirementReviewPage';
import UIGenerationPage from './pages/UIGenerationPage';
import GeneratedPreviewPage from './pages/GeneratedPreviewPage';
import PublicClientPreviewPage from './pages/PublicClientPreviewPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/preview/:token" element={<PublicClientPreviewPage />} />

            {/* Client Routes */}
            <Route
              path="/client/dashboard"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/submit"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ProjectSubmissionPage />
                </ProtectedRoute>
              }
            />

            {/* Freelancer Routes */}
            <Route
              path="/freelancer/dashboard"
              element={
                <ProtectedRoute allowedRoles={['freelancer']}>
                  <FreelancerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/projects/:id"
              element={
                <ProtectedRoute allowedRoles={['freelancer']}>
                  <ProjectDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/projects/:id/checklist"
              element={
                <ProtectedRoute allowedRoles={['freelancer']}>
                  <RequirementReviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/projects/:id/generate"
              element={
                <ProtectedRoute allowedRoles={['freelancer']}>
                  <UIGenerationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/freelancer/projects/:id/preview"
              element={
                <ProtectedRoute allowedRoles={['freelancer']}>
                  <GeneratedPreviewPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
