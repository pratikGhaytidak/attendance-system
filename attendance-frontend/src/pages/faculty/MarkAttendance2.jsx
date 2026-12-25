
import { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import "./MarkAttendance.css";

function MarkAttendance() {

  const location = useLocation();
  const navigate = useNavigate();

  const { subject_id, departmentId, year, time_slot_id } = useParams();

  const [facultyName, setFacultyName] = useState("");
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});

  const [timeSlot, setTimeSlot] = useState(null);

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [draftRestored, setDraftRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const facultyId = localStorage.getItem("faculty_id");

  const passedDate = location.state?.date;
  const date = passedDate || new Date().toISOString().split("T")[0];

  // Unique draft for each lecture
  const draftKey = `attendance_draft_${subject_id}_${date}_${departmentId}_${year}_${time_slot_id}`;

  // Track online/offline status
  useEffect(() => {

    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };

  }, []);

  // Fetch selected time slot details
  useEffect(() => {

    fetch(
      "http://localhost/attendance-system/attendance-backend/api/attendance/getTimeSlots.php"
    )
      .then((res) => res.json())
      .then((data) => {

        if (data.status === "success") {

          const selectedSlot = data.data.find(
            (slot) => String(slot.id) === String(time_slot_id)
          );

          setTimeSlot(selectedSlot || null);
        }

      })
      .catch((err) => {
        console.error("Error loading time slot:", err);
      });

  }, [time_slot_id]);

  // Load students and restore saved draft
  useEffect(() => {

    const name = localStorage.getItem("name");
    setFacultyName(name || "Faculty");

    fetch(
      `http://localhost/attendance-system/attendance-backend/api/student/getStudents.php?department_id=${departmentId}&year=${year}`
    )
      .then((res) => res.json())
      .then((data) => {

        const studentList = data.data || data || [];

        setStudents(studentList);

        // Initial attendance state
        const initial = {};

        studentList.forEach((stu) => {
          const id = stu.id ?? stu.student_id;
          initial[id] = false;
        });

        // Restore saved draft
        let savedDraft = null;

        try {

          const raw = localStorage.getItem(draftKey);

          if (raw) {
            savedDraft = JSON.parse(raw);
          }

        } catch (err) {
          console.error("Could not read saved draft:", err);
        }

        if (savedDraft && savedDraft.attendance) {

          setAttendance({
            ...initial,
            ...savedDraft.attendance
          });

          setDraftRestored(true);

        } else {

          setAttendance(initial);
          setDraftRestored(false);

        }

      })
      .catch((err) => {
        console.error("Error loading students:", err);
      });

  }, [departmentId, year, draftKey]);

  // Save attendance draft
  const saveDraft = (updatedAttendance) => {

    try {

      localStorage.setItem(
        draftKey,
        JSON.stringify({
          attendance: updatedAttendance,
          savedAt: new Date().toISOString()
        })
      );

    } catch (err) {
      console.error("Could not save draft:", err);
    }

  };

  // Clear saved draft
  const clearDraft = () => {

    try {
      localStorage.removeItem(draftKey);
    } catch (err) {
      console.error("Could not clear draft:", err);
    }

  };

  // Toggle student attendance
  const toggleAttendance = (studentId) => {

    setAttendance((prev) => {

      const updated = {
        ...prev,
        [studentId]: !prev[studentId]
      };

      saveDraft(updated);

      return updated;

    });

  };

  // Handle row click
  const handleRowClick = (studentId, e) => {

    if (e.target.closest(".checkbox-label")) return;

    toggleAttendance(studentId);

  };

  // Handle checkbox change
  const handleCheckboxChange = (studentId, e) => {

    e.stopPropagation();

    toggleAttendance(studentId);

  };

  // Select all students
  const selectAllAttendance = () => {

    const allSelected = students.every((stu) => {
      const id = stu.id ?? stu.student_id;
      return attendance[id];
    });

    const updated = {};

    students.forEach((stu) => {

      const id = stu.id ?? stu.student_id;

      updated[id] = !allSelected;

    });

    setAttendance(updated);
    saveDraft(updated);

  };


  // Submit attendance
  const handleSubmit = async (e) => {

    e.preventDefault();

    if (!isOnline) {
      alert("You're offline. Your progress is saved. Submit once you're back online.");
      return;
    }

    if (!time_slot_id || !timeSlot) {
      alert("Invalid time slot. Please go back and select a time slot.");
      return;
    }

    if (students.length === 0) {
      alert("No students found.");
      return;
    }

    if (!facultyId) {
      alert("Faculty ID not found. Please login again.");
      return;
    }

    setSubmitting(true);

    const payload = students.map((stu) => {

      const studentId = stu.id ?? stu.student_id;

      return {
        student_id: studentId,
        subject_id: Number(subject_id),
        faculty_id: Number(facultyId),
        date: date,
        time_slot_id: Number(time_slot_id),
        status: attendance[studentId] ? "present" : "absent"
      };

    });

    try {

      const res = await fetch(
        "http://localhost/attendance-system/attendance-backend/api/attendance/markAttendance.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Server request failed.");
      }

      const inserted = Number(data.inserted ?? 0);
      const duplicates = Number(data.duplicates ?? 0);
      const errors = Number(data.errors ?? 0);

      // Check whether every student was processed
      if (
        (data.status === "success" || data.status === "duplicate") &&
        inserted + duplicates === payload.length &&
        errors === 0
      ) {

        // Clear draft only after complete processing
        clearDraft();

        alert(
          `Attendance processed successfully! ✅\n\n` +
          `Inserted: ${inserted}\n` +
          `Already saved: ${duplicates}`
        );

        navigate("/dashboard");

      } else {

        alert(
          `Attendance was not completely saved.\n\n` +
          `Inserted: ${inserted} out of ${payload.length}\n` +
          `Already saved: ${duplicates}\n` +
          `Errors: ${errors}\n\n` +
          `Your draft has been retained.`
        );

      }

    } catch (err) {

      console.error("Attendance submission error:", err);

      alert(
        "Couldn't process attendance: " + err.message +
        "\nYour progress is retained locally."
      );

    } finally {

      setSubmitting(false);

    }

  };


  const presentCount = students.filter((stu) => {
    const id = stu.id ?? stu.student_id;
    return attendance[id];
  }).length;

  const absentCount = students.length - presentCount;

  return (

    <div className="attendance-container">

      <div className="attendance-card">

        {/* Header */}
        <div className="attendance-header">

          <h1>📋 Mark Attendance</h1>

          <div className="faculty-info">

            <span className="faculty-name">
              👨‍🏫 {facultyName}
            </span>

            <span className="attendance-date">
              📅 {date}
            </span>

            <span className="attandance-time">
              ⏱️ {
                timeSlot
                  ? `${timeSlot.start_time.slice(0, 5)} - ${timeSlot.end_time.slice(0, 5)}`
                  : "Loading time slot..."
              }
            </span>

          </div>

        </div>

        {/* Offline warning */}
        {!isOnline && (

          <div style={{
            background: "#fff3cd",
            color: "#856404",
            padding: "10px 16px",
            borderRadius: "6px",
            margin: "10px 0",
            fontSize: "14px",
            border: "1px solid #ffeeba"
          }}>

            ⚠️ You're offline. Keep marking attendance.
            Your progress is being saved on this device.

          </div>

        )}

        {/* Draft restored message */}
        {draftRestored && (

          <div style={{
            background: "#d1ecf1",
            color: "#0c5460",
            padding: "10px 16px",
            borderRadius: "6px",
            margin: "10px 0",
            fontSize: "14px",
            border: "1px solid #bee5eb"
          }}>

            ↺ Resumed your previous unsaved progress for this class.

          </div>

        )}

        {/* Student table */}
        <div className="table-wrapper">

          <div className="select-all-wrapper">

            <button
              type="button"
              className="select-all-btn"
              onClick={selectAllAttendance}
            >
              ✅ Select All
            </button>

          </div>

          <table className="attendance-table">

            <thead>

              <tr>
                <th>Roll No</th>
                <th>Student Name</th>
                <th>Batch</th>
                <th>Present</th>
              </tr>

            </thead>

            <tbody>

              {students.length > 0 ? (

                students.map((stu) => {

                  const studentId = stu.id ?? stu.student_id;

                  return (

                    <tr
                      key={studentId}
                      onClick={(e) => handleRowClick(studentId, e)}
                      className={attendance[studentId] ? "present-row" : ""}
                    >

                      <td>{stu.roll_no}</td>

                      <td>
                        {stu.name?.replace(/\s+/g, " ").trim()}
                      </td>

                      <td>{stu.batch}</td>

                      <td className="checkbox-cell">

                        <label className="checkbox-label">

                          <input
                            type="checkbox"
                            checked={attendance[studentId] || false}
                            onChange={(e) =>
                              handleCheckboxChange(studentId, e)
                            }
                          />

                          <span className="checkmark"></span>

                        </label>

                      </td>

                    </tr>

                  );

                })

              ) : (

                <tr>
                  <td colSpan="4" className="no-data">
                    No students found
                  </td>
                </tr>

              )}

            </tbody>

          </table>

          {/* Attendance summary */}
          <div className="attendance-summary">

            <div className="summary present-summary">
              ✅ Present: {presentCount}
            </div>

            <div className="summary absent-summary">
              ❌ Absent: {absentCount}
            </div>

            <div className="summary total-summary">
              👥 Total: {students.length}
            </div>

          </div>

        </div>

        {/* Action buttons */}
        <div className="form-actions">

          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={submitting || !timeSlot || students.length === 0}
          >
            {submitting ? "Submitting..." : "✅ Submit Attendance"}
          </button>

          <button
            className="cancel-btn"
            onClick={() => navigate(-1)}
          >
            ↩ Cancel
          </button>

        </div>

      </div>

    </div>

  );

}

export default MarkAttendance;
