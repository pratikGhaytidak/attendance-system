
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from './AddStudent.module.css';

function AddStudent() {
    const navigate = useNavigate();

    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState("");

    const [formData, setFormData] = useState({
        name: "",
        roll_no: "",
        department_id: "",
        year: "",
        batch: "",
        password: "",
        email: "",
        student_image: null,
    });

    const [loading, setLoading] = useState(false);
    const [fetchingClasses, setFetchingClasses] = useState(true);

    const yearMap = {
        "1": "First Year",
        "2": "Second Year",
        "3": "Third Year",
        "4": "Final Year"
    };

    const [departmentName, setDepartmentName] = useState("");

    // Fetch classes assigned to logged-in faculty
    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const response = await fetch(
                    "http://localhost/attendance-system/attendance-backend/api/faculty/getAssignedClasses.php",
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    alert(data.message || "Unable to fetch assigned classes");
                    navigate("/dashboard");
                    return;
                }

                if (!data.is_class_teacher || data.classes.length === 0) {
                    alert("You are not assigned as a class teacher.");
                    navigate("/dashboard");
                    return;
                }

                setClasses(data.classes);

                // Automatically select class if only one is assigned
                if (data.classes.length === 1) {
                    handleClassSelection(data.classes[0]);
                }

            } catch (error) {
                console.error("Error fetching classes:", error);
                alert("Unable to connect to server.");
                navigate("/dashboard");
            } finally {
                setFetchingClasses(false);
            }
        };

        fetchClasses();
    }, [navigate]);

    const handleClassSelection = (selected) => {
        setSelectedClass(String(selected.class_id));

        setDepartmentName(selected.department_name);

        setFormData(prev => ({
            ...prev,
            department_id: selected.department_id,
            year: selected.year
        }));
    };

    const handleChange = (e) => {
        if (e.target.name === "student_image") {
            setFormData(prev => ({
                ...prev,
                student_image: e.target.files[0],
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [e.target.name]: e.target.value,
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedClass) {
            alert("Please select a class.");
            return;
        }

        setLoading(true);

        const data = new FormData();

        data.append("name", formData.name);
        data.append("roll_no", formData.roll_no);
        data.append("class_id", selectedClass);
        // data.append("department_id", formData.department_id);
        // data.append("year", formData.year);
        data.append("batch", formData.batch);
        data.append("password", formData.password);
        data.append("email", formData.email);

        if (formData.student_image) {
            data.append("profile_image", formData.student_image);
        }

        try {
            const response = await fetch(
                "http://localhost/attendance-system/attendance-backend/api/student/addStudent.php",
                {
                    method: "POST",
                    credentials: "include",
                    body: data,
                }
            );

            const text = await response.text();
            console.log("Server response:", text);

            const jsonStart = text.indexOf("{");
            const jsonEnd = text.lastIndexOf("}");

            if (jsonStart === -1 || jsonEnd === -1) {
                throw new Error("Server returned invalid JSON.");
            }

            const result = JSON.parse(
                text.substring(jsonStart, jsonEnd + 1)
            );

            alert(result.message);

            if (result.status === "success") {
                setFormData({
                    name: "",
                    roll_no: "",
                    department_id: formData.department_id,
                    year: formData.year,
                    batch: "",
                    password: "",
                    email: "",
                    student_image: null,
                });

                navigate("/dashboard");
            }

        } catch (error) {
            console.error("Error adding student:", error);
            alert(error.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    if (fetchingClasses) {
        return <div>Loading assigned classes...</div>;
    }

    return (
        <div className="addstudent-app">
            <div className={styles['form-container']}>
                <div className={styles['form-card']}>

                    <h2>Add Student</h2>

                    <form onSubmit={handleSubmit} autoComplete="off">

                        {classes.length > 1 && (
                            <>
                                <label>Select Class</label>
                                <select
                                    value={selectedClass}
                                    onChange={(e) => {
                                        const selected = classes.find(
                                            c => String(c.class_id) === e.target.value
                                        );

                                        if (selected) {
                                            handleClassSelection(selected);
                                        }
                                    }}
                                    required
                                >
                                    <option value="">Select your assigned class</option>

                                    {classes.map(cls => (
                                        <option
                                            key={cls.class_id}
                                            value={cls.class_id}
                                        >
                                            {cls.class_name} ({cls.academic_year})
                                        </option>
                                    ))}
                                </select>
                            </>
                        )}

                        <label>Name</label>
                        <input
                            type="text"
                            name="name"
                            placeholder="Enter student name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                        <label>Roll No</label>
                        <input
                            type="text"
                            name="roll_no"
                            placeholder="Enter roll number"
                            value={formData.roll_no}
                            onChange={handleChange}
                            required
                        />

                        <label>Department</label>
                        <input
                            type="text"
                            value={departmentName}
                            disabled
                        />

                        <label>Year</label>
                        <input
                            type="text"
                            value={yearMap[formData.year] || formData.year}
                            disabled
                        />

                        <label>Batch</label>
                        <input
                            type="text"
                            name="batch"
                            placeholder="Enter batch (e.g. 2023-27)"
                            value={formData.batch}
                            onChange={handleChange}
                        />

                        <label>Email</label>
                        <input
                            type="email"
                            name="email"
                            autoComplete="new-email"
                            placeholder="Enter email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />

                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            autoComplete="new-password"
                            placeholder="Enter password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />

                        <label>Student Image</label>
                        <input
                            type="file"
                            name="student_image"
                            accept="image/*"
                            onChange={handleChange}
                            required
                        />

                        <button
                            type="submit"
                            disabled={loading || !selectedClass}
                        >
                            {loading ? "Adding..." : "Add Student"}
                        </button>

                    </form>
                </div>
            </div>
        </div>
    );
}

export default AddStudent;
