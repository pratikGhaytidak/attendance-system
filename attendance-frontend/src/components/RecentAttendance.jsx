import { useEffect, useState } from "react";
import "./RecentAttendance.css";

function RecentAttendance() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const facultyId = localStorage.getItem("faculty_id");

    if (!facultyId) {
      setError("Faculty not logged in");
      setLoading(false);
      return;
    }

    const fetchAttendance = async () => {
      try {
        const res = await fetch(
          `http://localhost/attendance-system/attendance-backend/api/attendance/getAttendanceByFaculty.php?faculty_id=${facultyId}`
        );

        if (!res.ok) {
          throw new Error("Failed to fetch attendance");
        }

        const json = await res.json();
        const records = json.data || [];

        console.log("Attendance API:", records);

        // Group by date + subject + time slot
        const grouped = {};

        records.forEach((item) => {
          const key = `${item.date}_${item.subject_id}_${item.time_slot_id}`;

          if (!grouped[key]) {
            grouped[key] = {
              date: item.date,
              subject: item.subject_name || item.subject_id,
              subject_id: item.subject_id,
              time_slot_id: item.time_slot_id,
              start_time: item.start_time,
              end_time: item.end_time,
              present: 0,
              absent: 0,
            };
          }

          if (item.status?.toLowerCase() === "present") {
            grouped[key].present++;
          } else {
            grouped[key].absent++;
          }
        });

        // Sort latest date and time slot first
        const result = Object.values(grouped).sort((a, b) => {
          const dateDifference =
            new Date(b.date) - new Date(a.date);

          if (dateDifference !== 0) {
            return dateDifference;
          }

          return (Number(b.time_slot_id) || 0) -
                 (Number(a.time_slot_id) || 0);
        });

        setData(result.slice(0, 5));

      } catch (err) {
        console.error(err);
        setError("Failed to fetch attendance");
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  // Loading UI
  if (loading) {
    return <p>Loading attendance...</p>;
  }

  // Error UI
  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  return (
    <div className="table-container">
      <h2>Recent Attendance</h2>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Subject</th>
            <th>Time Slot</th>
            <th>Present</th>
            <th>Absent</th>
          </tr>
        </thead>

        <tbody>
          {data.length > 0 ? (
            data.map((item, index) => (
              <tr key={`${item.date}-${item.subject_id}-${item.time_slot_id}`}>
                <td>{item.date}</td>

                <td>{item.subject}</td>

                <td>
                  {item.start_time && item.end_time
                    ? `${item.start_time} - ${item.end_time}`
                    : `Slot ${item.time_slot_id}`}
                </td>

                <td className="present">{item.present}</td>

                <td className="absent">{item.absent}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" style={{ textAlign: "center" }}>
                No attendance data
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default RecentAttendance;
