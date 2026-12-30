<?php

include("../cors.php");
include("../db.php");

header("Content-Type: application/json");

ini_set('display_errors', 0);
error_reporting(E_ALL);

// 1. Authenticate user
$token = $_COOKIE['auth_token'] ?? '';

if (!$token) {
    http_response_code(401);
    echo json_encode([
        "status" => false,
        "message" => "Authentication required"
    ]);
    exit;
}

$token_hash = hash("sha256", $token);

$stmt = $conn->prepare("
    SELECT user_type, user_id
    FROM auth_tokens
    WHERE token_hash = ?
    AND expires_at > UTC_TIMESTAMP()
    LIMIT 1
");

$stmt->bind_param("s", $token_hash);
$stmt->execute();

$auth = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$auth) {
    http_response_code(401);
    echo json_encode([
        "status" => false,
        "message" => "Invalid or expired session"
    ]);
    exit;
}

$userType = $auth['user_type'];
$userId = (int)$auth['user_id'];

// 2. Allow only Faculty and HOD
if (!in_array($userType, ["faculty", "hod"], true)) {
    http_response_code(403);
    echo json_encode([
        "status" => false,
        "message" => "You are not authorized"
    ]);
    exit;
}

// 3. Validate student ID
$id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($id <= 0) {
    echo json_encode([
        "status" => false,
        "message" => "Valid Student ID is required"
    ]);
    exit;
}

// 4. Check authorization and fetch student
if ($userType === "faculty") {

    // Faculty can access only students in assigned classes
    $stmt = $conn->prepare("
        SELECT
            s.id,
            s.name,
            s.email,
            s.roll_no,
            s.year,
            s.batch,
            s.department_id,
            s.profile_image
        FROM students s
        JOIN classes c ON s.class_id = c.id
        WHERE s.id = ?
        AND c.class_teacher_id = ?
        LIMIT 1
    ");

    $stmt->bind_param("ii", $id, $userId);

} else {

    // Find HOD's department
    $deptStmt = $conn->prepare("
        SELECT id
        FROM departments
        WHERE hod_id = ?
        LIMIT 1
    ");

    $deptStmt->bind_param("i", $userId);
    $deptStmt->execute();

    $department = $deptStmt->get_result()->fetch_assoc();
    $deptStmt->close();

    if (!$department) {
        http_response_code(403);
        echo json_encode([
            "status" => false,
            "message" => "No department assigned to this HOD"
        ]);
        exit;
    }

    $department_id = (int)$department['id'];

    // HOD can access only students in their department
    $stmt = $conn->prepare("
        SELECT
            id,
            name,
            email,
            roll_no,
            year,
            batch,
            department_id,
            profile_image
        FROM students
        WHERE id = ?
        AND department_id = ?
        LIMIT 1
    ");

    $stmt->bind_param("ii", $id, $department_id);
}

// 5. Execute query
if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Database query failed"
    ]);
    exit;
}

if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode([
        "status" => false,
        "message" => "Failed to fetch student"
    ]);
    exit;
}

$result = $stmt->get_result();

if ($result->num_rows > 0) {

    $student = $result->fetch_assoc();

    echo json_encode([
        "status" => true,
        "data" => $student
    ]);

} else {

    http_response_code(403);

    echo json_encode([
        "status" => false,
        "message" => "Student not found or you are not authorized to access this student"
    ]);
}

$stmt->close();
$conn->close();

?>