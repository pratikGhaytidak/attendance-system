
<?php

require_once("../cors.php");
require_once("../db.php");

header("Content-Type: application/json");

function sendResponse($status, $message, $httpCode = 200) {
    http_response_code($httpCode);
    echo json_encode([
        "status" => $status,
        "message" => $message
    ]);
    exit();
}

// 1. Request validation
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse("error", "Invalid request method", 405);
}

// 2. Authenticate faculty using HttpOnly cookie
if (empty($_COOKIE["auth_token"])) {
    sendResponse("error", "Authentication required", 401);
}

$tokenHash = hash("sha256", $_COOKIE["auth_token"]);

$stmt = $conn->prepare(
    "SELECT user_type, user_id
     FROM auth_tokens
     WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()
     LIMIT 1"
);

$stmt->bind_param("s", $tokenHash);
$stmt->execute();

$authResult = $stmt->get_result();
$authenticatedUser = $authResult->fetch_assoc();
$stmt->close();

if (!$authenticatedUser) {
    sendResponse("error", "Invalid or expired session", 401);
}

if ($authenticatedUser["user_type"] !== "faculty") {
    sendResponse("error", "Only faculty can add students", 403);
}

$facultyId = (int)$authenticatedUser["user_id"];

// 3. Get submitted data
$name = trim($_POST['name'] ?? '');
$rollNo = trim($_POST['roll_no'] ?? '');
$classId = (int)($_POST['class_id'] ?? 0);
$batch = trim($_POST['batch'] ?? '');
$email = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

if (
    $name === '' ||
    $rollNo === '' ||
    $classId <= 0 ||
    $password === '' ||
    $email === ''
) {
    sendResponse("error", "Required fields are missing", 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendResponse("error", "Invalid email address", 400);
}

// 4. Verify that this faculty member is assigned to the selected class
$stmt = $conn->prepare(
    "SELECT id, department_id, year
     FROM classes
     WHERE id = ? AND class_teacher_id = ?
     LIMIT 1"
);

$stmt->bind_param("ii", $classId, $facultyId);
$stmt->execute();

$classResult = $stmt->get_result();
$class = $classResult->fetch_assoc();
$stmt->close();

if (!$class) {
    sendResponse(
        "error",
        "You are not authorized to add students to this class",
        403
    );
}

// Department and year are taken from the database.
// Frontend values are not trusted.
$departmentId = (int)$class['department_id'];
$year = $class['year'];

// 5. Check duplicate roll number
$stmt = $conn->prepare(
    "SELECT id FROM students WHERE roll_no = ? LIMIT 1"
);

$stmt->bind_param("s", $rollNo);
$stmt->execute();

if ($stmt->get_result()->num_rows > 0) {
    $stmt->close();
    sendResponse("error", "Roll number already exists");
}

$stmt->close();

// 6. Check duplicate email
$stmt = $conn->prepare(
    "SELECT id FROM students WHERE email = ? LIMIT 1"
);

$stmt->bind_param("s", $email);
$stmt->execute();

if ($stmt->get_result()->num_rows > 0) {
    $stmt->close();
    sendResponse("error", "Email already exists");
}

$stmt->close();

// 7. Image upload
$profileImageName = null;

if (isset($_FILES['profile_image'])) {

    if ($_FILES['profile_image']['error'] !== UPLOAD_ERR_OK) {
        sendResponse("error", "Image upload failed");
    }

    $tmpFile = $_FILES['profile_image']['tmp_name'];

    $imageInfo = getimagesize($tmpFile);

    if ($imageInfo === false) {
        sendResponse("error", "Invalid image file");
    }

    $mimeTypes = [
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/gif" => "gif"
    ];

    $mimeType = $imageInfo['mime'];

    if (!isset($mimeTypes[$mimeType])) {
        sendResponse("error", "Only JPG, PNG and GIF images are allowed");
    }

    $ext = $mimeTypes[$mimeType];

    $targetDir = "../../profile_images/";

    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0755, true);
    }

    $profileImageName = bin2hex(random_bytes(16)) . "." . $ext;

    $targetFile = $targetDir . $profileImageName;

    if (!move_uploaded_file($tmpFile, $targetFile)) {
        sendResponse("error", "Image upload failed");
    }
}

// 8. Hash student password
$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

if ($hashedPassword === false) {
    if ($profileImageName) {
        unlink($targetDir . $profileImageName);
    }

    sendResponse("error", "Password processing failed", 500);
}

// 9. Insert student with verified class details
$stmt = $conn->prepare(
    "INSERT INTO students
     (name, roll_no, class_id, department_id, year, batch,
      password, email, profile_image)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
);

$stmt->bind_param(
    "ssiisssss",
    $name,
    $rollNo,
    $classId,
    $departmentId,
    $year,
    $batch,
    $hashedPassword,
    $email,
    $profileImageName
);

if ($stmt->execute()) {

    $stmt->close();
    $conn->close();

    sendResponse("success", "Student added successfully");

} else {

    $error = $stmt->error;

    $stmt->close();

    if ($profileImageName && file_exists($targetDir . $profileImageName)) {
        unlink($targetDir . $profileImageName);
    }

    $conn->close();

    sendResponse("error", "Unable to add student: " . $error, 500);
}

?>
