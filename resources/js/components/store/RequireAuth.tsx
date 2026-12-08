import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/store/auth";

/** Halaman pembeli yang butuh login; kembali ke halaman asal setelah masuk. */
export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="py-32 text-center text-sm text-cd-gray">…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
