
import { useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../AuthProvider";
import "./Header.css";

function Header({ onMenuClick }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef(null);
  const profileContainerRef = useRef(null);
  const dropdownRef = useRef(null);
  const { setUser } = useAuth();

  const [name, setName] = useState(localStorage.getItem("name") || "");
  const [profileImage, setProfileImage] = useState("");
  const [imageError, setImageError] = useState(false);
  const [supportsHover, setSupportsHover] = useState(true);

  // const API_URL =
  //   "http://localhost/attendance-system/attendance-backend/api/common/getProfile.php";

  // const IMAGE_BASE_URL =
  //   "http://localhost/attendance-system/attendance-backend/";
  const isLocalhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const BASE_URL = isLocalhost
    ? "http://localhost/attendance-system/attendance-backend/"
    : `${window.location.origin}/`;

  const API_URL = `${BASE_URL}api/common/getProfile.php`;

  const IMAGE_BASE_URL = BASE_URL;


  const fetchProfile = async () => {
    const email = localStorage.getItem("email");
    if (!email) return;

    try {
      const response = await fetch(
        `${API_URL}?email=${encodeURIComponent(email)}`
      );

      const result = await response.json();

      if (result.status === "success" && result.data) {
        setName(result.data.name || localStorage.getItem("name") || "");
        setProfileImage(result.data.profile_image || "");
        setImageError(false);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  useEffect(() => {
    fetchProfile();

    const updateProfile = () => {
      setName(localStorage.getItem("name") || "");
      fetchProfile();
    };

    window.addEventListener("storage", updateProfile);
    window.addEventListener("profileUpdated", updateProfile);

    return () => {
      window.removeEventListener("storage", updateProfile);
      window.removeEventListener("profileUpdated", updateProfile);
    };
  }, []);

  useEffect(() => {
    const hoverMediaQuery = window.matchMedia("(hover: hover)");
    setSupportsHover(hoverMediaQuery.matches);

    const handleChange = (e) => setSupportsHover(e.matches);

    hoverMediaQuery.addEventListener("change", handleChange);

    return () =>
      hoverMediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        open &&
        profileContainerRef.current &&
        !profileContainerRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  const handleMouseEnter = () => {
    if (!supportsHover) return;
    clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    if (!supportsHover) return;

    timeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 200);
  };

  const handleToggle = () => {
    if (supportsHover) return;
    setOpen((prev) => !prev);
  };

  const handleLogout = async () => {
    try {
      await fetch(
        "http://localhost/attendance-system/attendance-backend/api/auth/logout.php",
        {
          method: "POST",
          credentials: "include",
        }
      );

      localStorage.clear();
      setUser(null);
      navigate("/", { replace: true });

    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to logout. Please try again.");
    }
  };

  return (
    <div className="header">

      {/* Left side: Hamburger + Title */}
      <div className="header-left">
        <button
          type="button"
          className="hamburger-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          ☰
        </button>

        <h1>Attendance System</h1>
      </div>

      {/* Right side: Name + Profile */}
      <div className="header-right">
        <h3 className="user-name">Welcome {name}</h3>

        <div
          className="profile-container"
          ref={profileContainerRef}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={handleToggle}
        >
          <div className="profile-icon">
            {profileImage && !imageError ? (
              <img
                src={`${IMAGE_BASE_URL}${profileImage}`}
                alt="Profile"
                className="header-profile-image"
                onError={() => setImageError(true)}
              />
            ) : (
              "👤"
            )}
          </div>

          <div
            className={`profile-dropdown ${open ? "show" : ""}`}
            ref={dropdownRef}
          >
            <button onClick={() => navigate("/profile")}>
              View Profile
            </button>

            <button onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Header;
