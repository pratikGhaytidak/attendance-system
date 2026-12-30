
<?php

include("../cors.php");
include("../db.php");

header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$id = $_POST['id'] ?? null;
$name = trim($_POST['name'] ?? "");
$email = trim($_POST['email'] ?? "");
$phone = trim($_POST['phone'] ?? "");
$role = trim($_POST['role'] ?? "");

if (!$id || !$name || !$email || !$phone || !$role) {
    echo json_encode([
        "status" => false,
        "message" => "Required fields missing"
    ]);
    exit;
}

if (!filter_var($id, FILTER_VALIDATE_INT) || $id <= 0) {
    echo json_encode([
        "status" => false,
        "message" => "Invalid user ID"
    ]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        "status" => false,
        "message" => "Invalid email address"
    ]);
    exit;
}

if (!preg_match('/^[0-9]{10,15}$/', $phone)) {
    echo json_encode([
        "status" => false,
        "message" => "Invalid phone number"
    ]);
    exit;
}

// Select table according to role
if ($role === "student") {
    $table = "students";
} elseif (in_array($role, ["faculty", "hod", "principal"])) {
    $table = "faculty";
} else {
    echo json_encode([
        "status" => false,
        "message" => "Invalid role"
    ]);
    exit;
}

// Get existing profile image
$check = $conn->prepare(
    "SELECT profile_image FROM `$table` WHERE id = ?"
);

if (!$check) {
    echo json_encode([
        "status" => false,
        "message" => "Database error: " . $conn->error
    ]);
    exit;
}

$check->bind_param("i", $id);
$check->execute();

$result = $check->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        "status" => false,
        "message" => "Profile not found"
    ]);
    $check->close();
    exit;
}

$existing = $result->fetch_assoc();
$profileImage = $existing['profile_image'] ?? "";

$check->close();

// Handle uploaded image
if (
    isset($_FILES['profile_image']) &&
    $_FILES['profile_image']['error'] !== UPLOAD_ERR_NO_FILE
) {

    if ($_FILES['profile_image']['error'] !== UPLOAD_ERR_OK) {
        echo json_encode([
            "status" => false,
            "message" => "Image upload failed. Upload error code: " .
                         $_FILES['profile_image']['error']
        ]);
        exit;
    }

    // Maximum size: 2 MB
    if ($_FILES['profile_image']['size'] > 2 * 1024 * 1024) {
        echo json_encode([
            "status" => false,
            "message" => "Image size must be less than 2 MB"
        ]);
        exit;
    }

    // Validate actual image
    $imageInfo = getimagesize($_FILES['profile_image']['tmp_name']);

    if ($imageInfo === false) {
        echo json_encode([
            "status" => false,
            "message" => "Invalid image file"
        ]);
        exit;
    }

    $allowedTypes = [
        IMAGETYPE_JPEG => "jpg",
        IMAGETYPE_PNG => "png",
        IMAGETYPE_WEBP => "webp"
    ];

    $imageType = $imageInfo[2];

    if (!isset($allowedTypes[$imageType])) {
        echo json_encode([
            "status" => false,
            "message" => "Only JPG, PNG and WEBP images are allowed"
        ]);
        exit;
    }

    // Correct folder: attendance-backend/profile_images/
    $uploadDir = dirname(__DIR__, 2) . "/profile_images/";

    if (!is_dir($uploadDir)) {
        if (!mkdir($uploadDir, 0755, true)) {
            echo json_encode([
                "status" => false,
                "message" => "Unable to create image directory"
            ]);
            exit;
        }
    }

    if (!is_writable($uploadDir)) {
        echo json_encode([
            "status" => false,
            "message" => "Image directory is not writable"
        ]);
        exit;
    }

    // Generate unique filename
    $extension = $allowedTypes[$imageType];

    $fileName = "profile_" . $role . "_" . $id . "_" .
                time() . "." . $extension;

    $targetPath = $uploadDir . $fileName;

    if (!move_uploaded_file(
        $_FILES['profile_image']['tmp_name'],
        $targetPath
    )) {
        echo json_encode([
            "status" => false,
            "message" => "Unable to save profile image"
        ]);
        exit;
    }

    if (!file_exists($targetPath)) {
        echo json_encode([
            "status" => false,
            "message" => "Image file was not created"
        ]);
        exit;
    }

    // Store filename only in database
    $profileImage = $fileName;
}

// Update profile
$stmt = $conn->prepare(
    "UPDATE `$table`
     SET name = ?, email = ?, phone = ?, profile_image = ?
     WHERE id = ?"
);

if (!$stmt) {
    echo json_encode([
        "status" => false,
        "message" => "Database error: " . $conn->error
    ]);
    exit;
}

$stmt->bind_param(
    "ssssi",
    $name,
    $email,
    $phone,
    $profileImage,
    $id
);

if ($stmt->execute()) {

    echo json_encode([
        "status" => true,
        "message" => "Profile updated successfully",
        "data" => [
            "id" => $id,
            "name" => $name,
            "email" => $email,
            "phone" => $phone,
            "profile_image" => $profileImage
        ]
    ]);

} else {

    echo json_encode([
        "status" => false,
        "message" => "Update failed: " . $stmt->error
    ]);

}

$stmt->close();
$conn->close();

?>
