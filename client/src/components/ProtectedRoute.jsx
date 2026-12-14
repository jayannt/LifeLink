import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Loading } from "./Loading";

// ProtectedRoute — supports a single role or an array of roles.
// If permission is given, also checks the user's permission list.
export default function ProtectedRoute({ children, role, roles, permission }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;

  const allowedRoles = roles || (role ? [role] : null);
  if (allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to="/" replace />;

  if (permission && user.permissions && !user.permissions.includes(permission))
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-3xl">🔒</p>
        <h1 className="mt-3 text-xl font-bold text-slate-800">
          You do not have permission to view this page
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Contact your administrator if you believe this is an error.
        </p>
      </div>
    );

  return children;
}
