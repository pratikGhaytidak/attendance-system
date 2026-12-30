
import { Navigate } from "react-router-dom";
import { useAuth } from "../../AuthProvider";

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  console.log("ProtectedRoute:", {
  loading,
  user,
  requiredRole: role
});

  if (loading) {
    return <div>Checking authentication...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const allowedRoles = Array.isArray(role) ? role : [role];

  if (role && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
