
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./EditProfile.css";

function EditProfile() {
    const navigate = useNavigate();
    const storedEmail = localStorage.getItem("email");

    const [formData, setFormData] = useState({
        id: "",
        name: "",
        email: "",
        department: "",
        profile_image: "",
        phone: "",
        role: ""
    });

    const [profileFile, setProfileFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);

    const API_URL = "http://localhost/attendance-system/attendance-backend/api/common/";

    // Fetch profile details
    useEffect(() => {
        if (!storedEmail) {
            setMessage("Email not found in localStorage");
            setIsError(true);
            setLoading(false);
            return;
        }

        fetch(`${API_URL}getProfile.php?email=${encodeURIComponent(storedEmail)}`)
            .then((res) => {
                if (!res.ok) throw new Error("Failed to fetch profile");
                return res.json();
            })
            .then((data) => {
                console.log("API Response:", data);

                if (data.status && data.data) {
                    setFormData({
                        id: data.data.id || "",
                        name: data.data.name || "",
                        email: data.data.email || "",
                        department: data.data.department || "",
                        profile_image: data.data.profile_image || "",
                        phone: data.data.phone || "",
                        role: data.data.role || ""
                    });
                } else {
                    setMessage(data.message || "Profile not found");
                    setIsError(true);
                }
            })
            .catch((err) => {
                console.error("Fetch error:", err);
                setMessage("Server error");
                setIsError(true);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [storedEmail]);

    // Handle text input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle profile image selection
    const handleImageChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image file.");
            e.target.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Image size must be less than 2 MB.");
            e.target.value = "";
            return;
        }

        setProfileFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    // Clean up temporary image preview
    useEffect(() => {
        return () => {
            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    // Submit profile updates
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!/^[0-9]{10,15}$/.test(formData.phone)) {
            alert("Please enter a valid phone number (10-15 digits).");
            return;
        }

        try {
            setSubmitting(true);

            const payload = new FormData();

            payload.append("id", formData.id);
            payload.append("name", formData.name);
            payload.append("email", formData.email);
            payload.append("phone", formData.phone);
            payload.append("role", formData.role);

            if (profileFile) {
                payload.append("profile_image", profileFile);
            }

            const res = await fetch(`${API_URL}updateProfile.php`, {
                method: "POST",
                body: payload
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Server request failed");
            }

            if (data.status) {
                localStorage.setItem("name", formData.name);
                localStorage.setItem("email", formData.email);

                window.dispatchEvent(new Event("profileUpdated"));

                alert("Profile Updated Successfully!");
                navigate("/profile");
            } else {
                alert(data.message || "Update Failed");
            }

        } catch (error) {
            console.error("Profile update error:", error);
            alert(error.message || "Server Error");
        } finally {
            setSubmitting(false);
        }
    };

    // Loading screen
    if (loading) {
        return (
            <div className="editprofile-app">
                <div className="loading-container">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    // Existing profile image URL
    const currentImage = formData.profile_image
        ? `http://localhost/attendance-system/attendance-backend/${formData.profile_image.replace(/^\/+/, "")}`
        : "";

    return (
        <div className="editprofile-app">
            <div className="editprofile-container">
                <div className="editprofile-card">

                    <div className="editprofile-header">
                        <h2>Edit Profile</h2>
                        <div className="header-underline"></div>
                    </div>

                    {message && (
                        <div className={isError ? "error-message" : "info-message"}>
                            {message}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        {/* Profile Image */}
                        <div className="form-group">
                            <label>Profile Image</label>

                            <div style={{ textAlign: "center", marginBottom: "15px" }}>
                                {imagePreview || currentImage ? (
                                    <img
                                        src={imagePreview || currentImage}
                                        alt="Profile Preview"
                                        style={{
                                            width: "120px",
                                            height: "120px",
                                            borderRadius: "50%",
                                            objectFit: "cover",
                                            border: "3px solid #ddd"
                                        }}
                                    />
                                ) : (
                                    <p>No profile image available</p>
                                )}
                            </div>

                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                            />

                            <small>Maximum image size: 2 MB.</small>
                        </div>

                        {/* Full Name */}
                        <div className="form-group">
                            <label>Full Name <span className="required-star">*</span></label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {/* Email and Phone - Same Row */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Email Address <span className="required-star">*</span></label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Phone Number <span className="required-star">*</span></label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    maxLength="15"
                                    pattern="[0-9]{10,15}"
                                    title="Enter a phone number containing 10 to 15 digits"
                                    placeholder="Add mobile number"
                                    required
                                />
                            </div>
                        </div>

                        {/* Department and Role - Same Row */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Department <span className="required-star">*</span></label>
                                <input
                                    type="text"
                                    value={formData.department}
                                    required
                                    disabled
                                />
                            </div>

                            <div className="form-group">
                                <label>Role <span className="required-star">*</span></label>
                                <input
                                    type="text"
                                    value={formData.role}
                                    disabled
                                />
                            </div>
                        </div>

                        {/* Buttons */}
                        <div className="form-actions">
                            <button
                                type="button"
                                className="cancel-btn"
                                onClick={() => navigate(-1)}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="update-btn"
                                disabled={submitting}
                            >
                                {submitting ? "Updating..." : "Update Profile"}
                            </button>
                        </div>

                    </form>
                </div>
            </div>
        </div>
    );
}

export default EditProfile;
