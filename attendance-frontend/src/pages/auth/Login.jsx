import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Login.module.css";
import backgroundImg from "../../assets/gcek1.jpg"; // ✅ keep image inside src/assets
import logo from "../../assets/logo.png";
import { useAuth } from "../../AuthProvider";

function Login() {
  const navigate = useNavigate();
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");
  const { setUser } = useAuth();

  function generateCaptcha() {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    return { num1, num2, answer: num1 + num2 };
  }

  const handleLogin = async (e) => {
    e.preventDefault();

    if (parseInt(captchaInput) !== captcha.answer) {
      alert("Incorrect captcha answer. Please try again.");
      setCaptcha(generateCaptcha());
      setCaptchaInput("");
      return;
    }

    const email = e.target.email.value;
    const password = e.target.password.value;

    try {
      const res = await fetch("http://localhost/attendance-system/attendance-backend/api/auth/login.php", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();


      if (data.status === "success") {
        const userId = data.user_id ?? data.id ?? data.faculty_id;

        // Update shared authentication state
        setUser({
          role: data.role,
          user_id: userId,
        });

        // Preserve existing user details
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("role", data.role);
        localStorage.setItem("name", data.name);
        localStorage.setItem("faculty_id", data.faculty_id ?? "");
        localStorage.setItem("email", data.email || data.data?.email || "");

        alert("Login Successful");

        if (data.role === "admin") {
          navigate("/admin-dashboard");
        }
        else if (data.role === "faculty") {
          navigate("/dashboard");
        }
        else if (data.role === "student") {
          localStorage.setItem("student_id", data.id);
          navigate("/student-dashboard");
        }
        else if (data.role === "da") {
          localStorage.setItem("department_id", data.department_id);
          localStorage.setItem("department_name", data.department_name);
          navigate("/da-dashboard");
        }
        else if (data.role === "hod") {
          localStorage.setItem("department_id", data.department_id);
          localStorage.setItem("department_name", data.department_name);
          navigate("/hod-dashboard");
        }
        else if (data.role === "principal") {
          navigate("/principal-dashboard");
        }
      }
      else {
        alert("Invalid Login");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Server not responding!");
    }
  };

  return (
    <div
      className={styles.loginPage}
      style={{ backgroundImage: `url(${backgroundImg})` }}
    >
      <div className={styles.loginCard}>
        {/* Optional Logo */}

        <div className={styles.logo}>
          <img src={logo} alt="College Logo" />
        </div>

        <h2>Login to your account</h2>
        <p className={styles.collegeName}>
          (Government College of Engineering, Karad)
        </p>

        <form onSubmit={handleLogin}>
          <div className={styles.inputGroup}>
            <input type="email" name="email" placeholder="Email" required autoFocus />
          </div>

          <div className={styles.inputGroup}>
            <input type="password" name="password" placeholder="Password" required />
          </div>

          <div className={styles.captchaGroup}>
            <div className={styles.captchaQuestion}>
              {captcha.num1} + {captcha.num2}
            </div>

            <input
              type="text"
              placeholder="Enter Solution Here"
              value={captchaInput}
              onChange={(e) => setCaptchaInput(e.target.value)}
              required
            />
          </div>

          <button type="submit" className={styles.loginBtn}>
            Login
          </button>

          <button
            type="button"
            className={styles.backBtn}
            onClick={() => navigate("/")}
          >
            Back
          </button>
        </form>
        {/* ✅ Forgot Password Link path: to="/forgot-password" */}
        <Link onClick={() => alert("Sorry, Feature coming soon")}
          className={styles.forgotLink}
        >
          Forgot Password?
        </Link>

        <p className={styles.registerLink}>
          {/* Don't have an account? <Link to="/register">Register</Link> */}
          Don't have an account? <Link onClick={() => alert("Registration not allowed this time, Contact Admin")}>Register</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
