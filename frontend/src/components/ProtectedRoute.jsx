
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRole }) {
    const token = localStorage.getItem("token");

    let user;
    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    const userRole = user.role === "user" ? "citizen" : user.role;
    const requiredRole = allowedRole === "user" ? "citizen" : allowedRole;

    if (requiredRole && userRole !== requiredRole) {
        return (
            <Navigate
                to={userRole === "admin" ? "/admin" : "/dashboard"}
                replace
            />
        );
    }

    return children;
}

export default ProtectedRoute;
