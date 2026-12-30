import { useNavigate } from "react-router-dom";
import styles from "./Home.module.css";
import logo from "../assets/logo.png";
import backgroundImg from "../assets/gcek1.jpg";

function Home() {
  const navigate = useNavigate();

  return (
    <div
      className={styles.homePage}
      style={{ backgroundImage: `url(${backgroundImg})` }}
    >
      <div className={styles.homeCard}>
        {/* Logo */}
        <div className={styles.logo}>
          <img src={logo} alt="College Logo" />
        </div>

        <h1 className={styles.homeTitle}>Attendance System</h1>

        <p className={styles.homeSubtitle}>
          Welcome! Please login to continue.
        </p>

        <div className={styles.buttonContainer}>
          <button
            className={styles.loginBtn}
            onClick={() => navigate("/login")}
          >
            Login
          </button>

          {/* <button
            className={styles.registerBtn}
            onClick={() => navigate("/register")}
          >
            Register
          </button> */}
        </div>
      </div>
    </div>
  );
}

export default Home;