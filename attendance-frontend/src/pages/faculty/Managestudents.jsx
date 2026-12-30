
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./ManageStudents.css";

function ManageStudents() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [year, setYear] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const role = localStorage.getItem("role");

  // Fetch assigned classes for faculty
  useEffect(() => {
    if (role === "faculty") {
      fetchAssignedClasses();
    } else if (role === "hod") {
      fetchHODStudents();
    } else {
      setError("Unauthorized access");
      setLoading(false);
    }
  }, [role]);

  const fetchAssignedClasses = async () => {
    try {
      const response = await fetch(
        "http://localhost/attendance-system/attendance-backend/api/faculty/getAssignedClasses.php",
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch assigned classes");
      }

      if (!data.classes || data.classes.length === 0) {
        setError("No class assigned to this faculty");
        return;
      }

      setClasses(data.classes);

      if (data.classes.length === 1) {
        selectClass(data.classes[0]);
      }

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load assigned classes");
    } finally {
      setLoading(false);
    }
  };

  // Fetch students for HOD
  const fetchHODStudents = async () => {
    try {
      const response = await fetch(
        "http://localhost/attendance-system/attendance-backend/api/student/getStudents.php",
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch students");
      }

      setStudents(data);

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  // Select class and fetch its students
  const selectClass = async (cls) => {
    setSelectedClass(String(cls.class_id));
    setDepartmentName(cls.department_name);
    setYear(cls.year);

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `http://localhost/attendance-system/attendance-backend/api/student/getStudents.php?class_id=${cls.class_id}`,
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch students");
      }

      setStudents(data);

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  // Search students by name or roll number
  const filteredStudents = students.filter((stu) => {
    const search = searchTerm.trim().toLowerCase();

    const studentName = (stu.name || "").toLowerCase();
    const rollNumber = String(stu.roll_no || "").toLowerCase();

    return (
      studentName.includes(search) ||
      rollNumber.includes(search)
    );
  });

  return (
    <div className="managestudent-app">
      <div className="ms-container">

        {/* Header */}
        <div className="ms-header-wrapper">
          <div className="ms-header">
            <button
              onClick={() => navigate(-1)}
              className="ms-back-btn"
            >
              ← Back
            </button>

            <h1 className="ms-title">Manage Students</h1>
          </div>
        </div>

        {/* Class selection for faculty */}
        {role === "faculty" && classes.length > 1 && (
          <div className="ms-search-section">
            <label className="ms-search-label">
              Select Class
            </label>

            <select
              value={selectedClass}
              onChange={(e) => {
                const cls = classes.find(
                  c => String(c.class_id) === e.target.value
                );

                if (cls) selectClass(cls);
              }}
            >
              <option value="">Select assigned class</option>

              {classes.map(cls => (
                <option
                  key={cls.class_id}
                  value={cls.class_id}
                >
                  {cls.class_name} ({cls.academic_year})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Meta */}
        <p className="ms-meta">
          {role === "faculty"
            ? `Dept: ${departmentName || "—"} | Year: ${year || "—"}`
            : "Department Students"}
        </p>

        {/* Content */}
        {loading ? (
          <div className="ms-status">Loading...</div>
        ) : error ? (
          <div className="ms-status ms-error">{error}</div>
        ) : (
          <>
            {/* Search Section */}
            <div className="ms-search-section">
              <label
                htmlFor="student-search"
                className="ms-search-label"
              >
                Search Student
              </label>

              <div className="ms-search-control">
                <input
                  id="student-search"
                  type="text"
                  className="search-input"
                  placeholder="Enter student name or roll number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />

                {searchTerm && (
                  <button
                    type="button"
                    className="ms-search-clear"
                    onClick={() => setSearchTerm("")}
                  >
                    Clear
                  </button>
                )}
              </div>

              <p className="ms-search-count">
                Showing {filteredStudents.length} of {students.length} students
              </p>
            </div>

            {/* Student Cards */}
            {filteredStudents.length > 0 ? (
              <div className="ms-grid">
                {filteredStudents.map((stu) => (
                  <div
                    key={stu.id}
                    className="ms-card"
                    onClick={() =>
                      navigate(`/update-student/${stu.id}`, {
                        state: stu,
                      })
                    }
                  >
                    <h3 className="ms-name">
                      {stu.name?.replace(/\s+/g, " ").trim() || "Unnamed"}
                    </h3>

                    <div className="ms-info">
                      <p>
                        <span>Roll No:</span> {stu.roll_no || "—"}
                      </p>

                      <p>
                        <span>Batch:</span> {stu.batch || "—"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="ms-status">
                {searchTerm.trim()
                  ? `No students found for "${searchTerm}"`
                  : "No students found"}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ManageStudents;
