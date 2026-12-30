
import { Navigate } from "react-router-dom";
import { useAuth } from "../../AuthProvider";

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking authentication...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const dashboardRoutes = {
    faculty: "/dashboard",
    hod: "/hod-dashboard",
    student: "/student-dashboard",
    admin: "/admin-dashboard",
    da: "/da-dashboard",
    principal: "/principal-dashboard",
  };

  return (
    <Navigate
      to={dashboardRoutes[user.role] || "/login"}
      replace
    />
  );
}

export default HomeRedirect;
