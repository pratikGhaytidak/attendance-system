
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./ViewAttendance.module.css";

function ViewAttendance() {
    const [attendance, setAttendance] = useState([]);
    const [date, setDate] = useState("");
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(false);

    const facultyId = localStorage.getItem("faculty_id");
    const navigate = useNavigate();

    // Fetch Attendance Data
    const fetchAttendance = async (selectedDate = date) => {
        if (!facultyId) return;

        setLoading(true);

        try {
            let url = `http://localhost/attendance-system/attendance-backend/api/attendance/getAttendanceByFaculty.php?faculty_id=${facultyId}`;

            if (selectedDate) {
                url += `&date=${selectedDate}`;
            }

            const res = await fetch(url);

            if (!res.ok) {
                throw new Error("Failed to fetch attendance");
            }

            const data = await res.json();

            setAttendance(data.data || []);

        } catch (err) {
            console.error("Attendance fetch error:", err);
            setAttendance([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAttendance();
    }, []);

    // Group Attendance by Subject, Date and Time Slot
    const groupedData = () => {
        const map = {};

        attendance.forEach((r) => {

            const key = `${r.subject_id}-${r.date}-${r.time_slot_id}`;

            if (!map[key]) {
                map[key] = {
                    subject: r.subject_name,
                    subject_id: r.subject_id,
                    date: r.date,
                    time_slot_id: r.time_slot_id,
                    start_time: r.start_time,
                    end_time: r.end_time,
                    present: 0,
                    absent: 0,
                    students: [],
                };
            }

            if (r.status?.toLowerCase() === "present") {
                map[key].present++;
            } else {
                map[key].absent++;
            }

            map[key].students.push({
                name: r.student_name,
                status: r.status,
                student_id: r.student_id,
                id: r.id
            });
        });

        return Object.values(map);
    };

    const groups = groupedData();

    return (
        <div className={styles.wrapper}>

            <h1 className={styles.title}>Attendance Dashboard</h1>

            {/* Date Filter */}
            <div className={styles.filter}>
                <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                />

                <button onClick={() => fetchAttendance()}>
                    Apply
                </button>

                {date && (
                    <button
                        className={styles.reset}
                        onClick={() => {
                            setDate("");
                            fetchAttendance("");
                        }}
                    >
                        Reset
                    </button>
                )}
            </div>

            {/* Loading */}
            {loading && (
                <p className={styles.center}>Loading...</p>
            )}

            {/* Attendance Cards */}
            <div className={styles.grid}>

                {groups.length > 0 ? (
                    groups.map((g, i) => (

                        <div
                            key={`${g.subject_id}-${g.date}-${g.time_slot_id}`}
                            className={styles.card}
                            onClick={() => setSelected(g)}
                        >

                            <h3>{g.subject}</h3>

                            <p className={styles.date}>
                                {g.date}
                            </p>

                            <p className={styles.date}>
                                {g.start_time && g.end_time
                                    ? `${g.start_time} - ${g.end_time}`
                                    : "Time slot unavailable"}
                            </p>

                            <div className={styles.stats}>
                                <span className={styles.present}>
                                    ✔ {g.present}
                                </span>

                                <span className={styles.absent}>
                                    ✖ {g.absent}
                                </span>
                            </div>

                            <p className={styles.total}>
                                Total: {g.present + g.absent}
                            </p>

                        </div>

                    ))
                ) : (
                    !loading && (
                        <p className={styles.center}>
                            No records found
                        </p>
                    )
                )}

            </div>

            {/* Attendance Details Modal */}
            {selected && (

                <div
                    className={styles.overlay}
                    onClick={() => setSelected(null)}
                >

                    <div
                        className={styles.modal}
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className={styles.modalHeader}>

                            <h2>
                                {selected.subject} ({selected.date})
                            </h2>

                            <button onClick={() => setSelected(null)}>
                                ×
                            </button>

                        </div>

                        <p>
                            Time: {selected.start_time && selected.end_time
                                ? `${selected.start_time} - ${selected.end_time}`
                                : "Unavailable"}
                        </p>

                        <table className={styles.table}>

                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Status</th>
                                    <th>Edit</th>
                                </tr>
                            </thead>

                            <tbody>

                                {selected.students.map((s, i) => (

                                    <tr key={s.id ?? i}>

                                        <td>{s.name}</td>

                                        <td
                                            className={
                                                s.status?.toLowerCase() === "present"
                                                    ? styles.present
                                                    : styles.absent
                                            }
                                        >
                                            {s.status}
                                        </td>

                                        <td>

                                            <button
                                                className={styles.edit}
                                                onClick={() => {

                                                    navigate(`/edit-attendance/${s.id}`, {
                                                        state: {
                                                            id: s.id,
                                                            status: s.status,
                                                            student_name: s.name,
                                                            subject_name: selected.subject,
                                                            date: selected.date,
                                                            time_slot_id: selected.time_slot_id,
                                                        },
                                                    });

                                                }}
                                            >
                                                Edit
                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                </div>

            )}

        </div>
    );
}

export default ViewAttendance;
