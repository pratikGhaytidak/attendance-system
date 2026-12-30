import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import "./UpdateStudent.css";

function UpdateStudent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const [departments, setDepartments] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [studentPhoto, setStudentPhoto] = useState("");

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    email: "",
    roll_no: "",
    password: "",
    year: "",
    batch: "",
    department_id: "",
  });

  // Set student details including profile image
  const setStudentDetails = (student) => {
    setFormData({
      id: student.id || "",
      name: student.name || "",
      email: student.email || "",
      roll_no: student.roll_no || "",
      password: "",
      year: student.year || "",
      batch: student.batch || "",
      department_id: student.department_id || "",
    });

    // Profile image URL
    setStudentPhoto(
      student.profile_image
        ? `http://localhost/attendance-system/attendance-backend/profile_images/${student.profile_image}`
        : ""
    );
  };

  useEffect(() => {
    if (location.state?.student) {
      setStudentDetails(location.state.student);
    } else if (id) {
      fetchStudentById(id);
    }

    fetchDepartments();
  }, [id, location.state]);

  // Fetch departments
  const fetchDepartments = async () => {
    try {
      const res = await fetch(
        "http://localhost/attendance-system/attendance-backend/api/department/getDepartments.php",
        {
          credentials: "include"
        }
      );

      const data = await res.json();
      setDepartments(data.data || data || []);
    } catch (error) {
      console.error("Department fetch error:", error);
    }
  };

  // Fetch student by ID
  const fetchStudentById = async (studentId) => {
    try {
      setLoading(true);

      const res = await fetch(
        `http://localhost/attendance-system/attendance-backend/api/student/getStudentById.php?id=${studentId}`,
        {
          credentials: "include"
        }
      );

      const data = await res.json();

      if (data.status) {
        setStudentDetails(data.data);
      } else {
        setMessage(data.message || "Failed to fetch student data");
      }
    } catch (error) {
      console.error("Student fetch error:", error);
      setMessage("Server error while fetching student");
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Update student
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.id ||
      !formData.name ||
      !formData.email ||
      !formData.roll_no ||
      !formData.year ||
      !formData.batch ||
      !formData.department_id
    ) {
      setMessage("Please fill all required fields");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const res = await fetch(
        "http://localhost/attendance-system/attendance-backend/api/faculty/updateStudent.php",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await res.json();

      if (data.status) {
        setMessage("Student updated successfully");

        setTimeout(() => {
          navigate(-1);
        }, 1000);
      } else {
        setMessage(data.message || "Update failed");
      }
    } catch (error) {
      console.error("Update error:", error);
      setMessage("Server error while updating student");
    } finally {
      setLoading(false);
    }
  };

  // Get student initials
  const getInitials = () => {
    return formData.name
      ? formData.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase()
      : "ST";
  };

  const selectedDepartment = departments.find(
    (dept) => String(dept.id) === String(formData.department_id)
  );

  return (
    <div className="update-student-container">

      <div className="update-student-header">
        <div>
          <span className="update-breadcrumb">
            Student Management / Edit Student
          </span>
          <h2>Update Student</h2>
          <p>Manage and update student information.</p>
        </div>

        <div className="student-id-badge">
          Student ID: {formData.id || id || "—"}
        </div>
      </div>

      {message && (
        <div className="student-message">
          {message}
        </div>
      )}

      {loading ? (
        <div className="student-loading">
          <div className="student-loader"></div>
          <p>Loading student information...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="update-student-form">

          {/* Student Profile */}
          <div className="student-profile-card">

            <div className="student-avatar">
              {studentPhoto ? (
                <img
                  src={studentPhoto}
                  alt="Student"
                  className="student-profile-image"
                  onError={() => setStudentPhoto("")}
                />
              ) : (
                <div className="student-avatar">
                  {getInitials()}
                </div>
              )}
            </div>

            <div className="student-profile-info">
              <span className="profile-label">STUDENT PROFILE</span>
              <h3>{formData.name || "Student Name"}</h3>
              <p>{formData.email || "Student email"}</p>

              <div className="profile-tags">
                <span>Roll No: {formData.roll_no || "—"}</span>
                <span>Student ID: {formData.id || "—"}</span>
              </div>
            </div>

            <div className="profile-status">
              <span className="status-dot"></span>
              Editing Profile
            </div>

          </div>

          {/* Personal Information */}
          <div className="student-section">

            <div className="section-heading">
              <div className="section-icon">01</div>
              <div>
                <h3>Personal Information</h3>
                <p>Update the student's personal details.</p>
              </div>
            </div>

            <div className="form-grid">

              <div className="form-field">
                <label>Full Name <span>*</span></label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="form-field">
                <label>Email Address <span>*</span></label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="form-field">
                <label>Roll Number <span>*</span></label>
                <input
                  type="text"
                  name="roll_no"
                  value={formData.roll_no}
                  onChange={handleChange}
                  placeholder="Enter roll number"
                  required
                />
              </div>

              <div className="form-field">
                <label>New Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Leave blank to keep old password"
                />
                <small>
                  Leave blank if you don't want to change the password.
                </small>
              </div>

            </div>
          </div>

          {/* Academic Information */}
          <div className="student-section">

            <div className="section-heading">
              <div className="section-icon">02</div>
              <div>
                <h3>Academic Information</h3>
                <p>Manage the student's academic details.</p>
              </div>
            </div>

            <div className="form-grid">

              <div className="form-field">
                <label>Academic Year <span>*</span></label>
                <select
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Academic Year</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>

              <div className="form-field">
                <label>Batch <span>*</span></label>
                <select
                  name="batch"
                  value={formData.batch}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Batch</option>
                  <option value="1">Batch 1</option>
                  <option value="2">Batch 2</option>
                  <option value="3">Batch 3</option>
                  <option value="4">Batch 4</option>
                </select>
              </div>

              <div className="form-field">
                <label>Department <span>*</span></label>
                <select
                  name="department_id"
                  value={formData.department_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Department</option>

                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Selected Department</label>
                <input
                  type="text"
                  value={selectedDepartment?.name || "Not selected"}
                  readOnly
                />
              </div>

            </div>
          </div>

          {/* Form Actions */}
          <div className="student-form-actions">

            <button
              type="button"
              className="student-cancel-btn"
              onClick={() => navigate(-1)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="student-update-btn"
              disabled={loading}
            >
              {loading ? "Updating..." : "Save Changes"}
            </button>

          </div>

        </form>
      )}
    </div>
  );
}

export default UpdateStudent;
