import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PurchaseProvider } from './context/PurchaseContext';
import { AlertProvider } from './context/AlertContext';
import ClientLayout from './components/layout/ClientLayout';
import AdminLayout from './components/layout/AdminLayout';
import Login from './pages/Login';
import RoleSelection from './pages/RoleSelection';

// Admin Pages
import Dashboard from './pages/admin/Dashboard';
import UserManagement from './pages/admin/UserManagement';
import StadiumManagement from './pages/admin/StadiumManagement';
import MatchManagement from './pages/admin/MatchManagement';
import Reports from './pages/admin/Reports';

// Client Pages
import MatchCatalog from './pages/client/MatchCatalog';
import StadiumMap from './pages/client/StadiumMap';
import Checkout from './pages/client/Checkout';
import Tickets from './pages/client/Tickets';
import Profile from './pages/Profile';

const ProtectedRoute = ({ children, allowedRole }) => {
  const { user, currentRole } = useAuth();
  
  if (!user) return <Navigate to="/login" replace />;
  if (!currentRole) return <Navigate to="/select-role" replace />;
  if (allowedRole && currentRole !== allowedRole) {
    return <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />;
  }
  
  return children;
};

const RequireAuth = ({ children }) => {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  return children;
};

const AppRoutes = () => {
  const { user, currentRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="w-full h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 gap-4">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 font-medium">Verificando sesión...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !user
            ? <Login />
            : !currentRole
              ? <Navigate to="/select-role" replace />
              : <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />
        }
      />
      <Route
        path="/select-role"
        element={
          user && !currentRole
            ? <RoleSelection />
            : user && currentRole
              ? <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />
              : <Navigate to="/login" replace />
        }
      />

      {/* Rutas públicas de Cliente */}
      <Route path="/" element={<ClientLayout />}>
        <Route index element={<MatchCatalog />} />
        <Route path="match/:id/stadium" element={<StadiumMap />} />
        <Route path="profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
        <Route path="tickets" element={<RequireAuth><Tickets /></RequireAuth>} />
      </Route>

      {/* Rutas de Administrador */}
      <Route path="/admin" element={<ProtectedRoute allowedRole="admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="stadiums" element={<StadiumManagement />} />
        <Route path="matches" element={<MatchManagement />} />
        <Route path="reports" element={<Reports />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AlertProvider>
        <AuthProvider>
          <PurchaseProvider>
            <AppRoutes />
          </PurchaseProvider>
        </AuthProvider>
      </AlertProvider>
    </BrowserRouter>
  );
}
