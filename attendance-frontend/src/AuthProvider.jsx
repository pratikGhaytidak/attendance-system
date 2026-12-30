
import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export function useAuth() {
    return useContext(AuthContext);
}

function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await fetch(
                    "http://localhost/attendance-system/attendance-backend/api/auth/checkAuth.php",
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                const data = await response.json();
                
                if (!response.ok || !data.success) {
                    setUser(null);
                    localStorage.removeItem("isLoggedIn");
                    localStorage.removeItem("role");
                    localStorage.removeItem("faculty_id");
                    localStorage.removeItem("student_id");
                    return;
                }

                const authenticatedUser = {
                    role: data.role,
                    user_id: data.user_id,
                };

                setUser(authenticatedUser);

                localStorage.setItem("isLoggedIn", "true");
                localStorage.setItem("role", data.role);

                if (data.role === "faculty") {
                    localStorage.setItem("faculty_id", data.user_id);
                }

                if (data.role === "student") {
                    localStorage.setItem("student_id", data.user_id);
                }
            } catch (error) {
                console.error("Authentication check failed:", error);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;
