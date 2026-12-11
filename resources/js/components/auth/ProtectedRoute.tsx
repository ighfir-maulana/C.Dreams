import { Navigate, Outlet, useLocation } from "react-router";
import { getToken, isTokenValid } from "@/lib/auth";
import { useAuth } from "@/store/auth";

/** Penjaga area admin: harus login dan berperan admin/superadmin. */
export default function ProtectedRoute() {
  const { user, loading, isAdmin } = useAuth();
  const token = getToken();
  const location = useLocation();

  if (!isTokenValid(token)) {
    localStorage.removeItem("token");
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // Pembeli yang membuka /admin dikembalikan ke toko.
  if (!isAdmin) return <Navigate to="/" replace />;

  return <Outlet />;
}
