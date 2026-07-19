import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;

  if (user.status !== 'approved') {
    if (user.status === 'pending') return <Navigate to="/pending" replace />;
    if (user.status === 'rejected') return <Navigate to="/rejected" replace />;
    if (user.status === 'blocked') return <Navigate to="/blocked" replace />;
  }

  if (adminOnly && user.role !== 'admin') return <Navigate to="/chat" replace />;

  return children;
}

export function FullScreenLoader() {
  return (
    <div className="flex h-screen items-center justify-center bg-surface dark:bg-surface-dark">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
    </div>
  );
}
