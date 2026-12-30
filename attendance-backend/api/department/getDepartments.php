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

try {

    if ($userType === "faculty") {

        // Departments associated with faculty's assigned classes
        $stmt = $conn->prepare("
            SELECT DISTINCT d.id, d.name
            FROM departments d
            JOIN classes c ON c.department_id = d.id
            WHERE c.class_teacher_id = ?
            ORDER BY d.name ASC
        ");

        $stmt->bind_param("i", $userId);

    } else {

        // Only the HOD's own department
        $stmt = $conn->prepare("
            SELECT id, name
            FROM departments
            WHERE hod_id = ?
            ORDER BY name ASC
        ");

        $stmt->bind_param("i", $userId);
    }

    if (!$stmt) {
        throw new Exception("Database query preparation failed");
    }

    $stmt->execute();

    $result = $stmt->get_result();

    $departments = [];

    while ($row = $result->fetch_assoc()) {
        $departments[] = $row;
    }

    echo json_encode([
        "status" => true,
        "data" => $departments
    ]);

    $stmt->close();

} catch (Exception $e) {

    http_response_code(500);

    echo json_encode([
        "status" => false,
        "message" => "Failed to fetch departments"
    ]);
}

$conn->close();

?>