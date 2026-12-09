import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="p-8 text-center text-navy">Завантаження...</p>;
  }
  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }
  return <Outlet />;
}