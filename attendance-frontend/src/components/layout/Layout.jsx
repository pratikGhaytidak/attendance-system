
import { useState, useEffect } from "react";
import Header from "./Header";
import Footer from "./Footer";
import { NavLink } from "react-router-dom";

function Layout({ children }) {
  const role = localStorage.getItem("role");
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  // Close sidebar when switching back to desktop width
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Prevent background scrolling while mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <div className="layout">
      <Header onMenuClick={() => setMenuOpen((prev) => !prev)} />

      <div className="main">

        {/* Mobile overlay */}
        {menuOpen && (
          <div
            className="sidebar-overlay"
            onClick={closeMenu}
          />
        )}

        {/* Sidebar */}
        <div className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
          <h3>Menu</h3>

          {/* Admin Menu */}
          {role === "admin" && (
            <>
              <NavLink to="/admin-dashboard" onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/manage-students" onClick={closeMenu}>Manage Students</NavLink>
              <NavLink to="/manage-faculty" onClick={closeMenu}>Manage Faculty</NavLink>
            </>
          )}

          {/* Principal Menu */}
          {role === "principal" && (
            <>
              <NavLink to="/principal-dashboard" onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/manage-hod" onClick={closeMenu}>Manage Hod</NavLink>
              <NavLink to="/principal-faculty-directory" onClick={closeMenu}>Manage Faculties</NavLink>
              <NavLink to="/principal-student-viewer" onClick={closeMenu}>Display All Students</NavLink>
            </>
          )}

          {/* Faculty Menu */}
          {role === "faculty" && (
            <>
              <NavLink to="/dashboard" onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/mark-attendance-form" onClick={closeMenu}>Take Attendance</NavLink>
              <NavLink to="/add-student" onClick={closeMenu}>Add Student</NavLink>
              <NavLink to="/manage-students" onClick={closeMenu}>Manage Student</NavLink>
              <NavLink to="/reports" onClick={closeMenu}>Reports</NavLink>
            </>
          )}

          {/* Student Menu */}
          {role === "student" && (
            <>
              <NavLink to="/student-dashboard" onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/my-attendance" onClick={closeMenu}>My Attendance</NavLink>
            </>
          )}

          {/* HOD Menu */}
          {role === "hod" && (
            <>
              <NavLink to="/hod-dashboard" onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/manage-faculty" onClick={closeMenu}>Manage Faculties</NavLink>
              <NavLink to="/manage-classes" onClick={closeMenu}>Manage Classes</NavLink>
              <NavLink to="/display-students" onClick={closeMenu}>Display All Students</NavLink>
              <NavLink to="/reports" onClick={closeMenu}>Reports</NavLink>
            </>
          )}
        </div>

        <div className="content">
          {children}
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default Layout;
