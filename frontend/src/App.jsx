import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';

// Lazy-loaded — produces a separate bundle chunk (evidence for Task 2)
const AgentPanel = lazy(() => import('./pages/AgentPanel'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected routes — redirect to /login if no token */}
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookParcelPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-parcels"
            element={
              <ProtectedRoute>
                <MyParcelsPage />
              </ProtectedRoute>
            }
          />

          {/* Lazy-loaded + role-restricted agent panel */}
          <Route
            path="/agent"
            element={
              <ProtectedRoute requiredRole="agent">
                <Suspense fallback={<div style={fallbackStyle}>Loading agent tools…</div>}>
                  <AgentPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/my-parcels" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

const fallbackStyle = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#6b7280',
  fontSize: '16px',
};
