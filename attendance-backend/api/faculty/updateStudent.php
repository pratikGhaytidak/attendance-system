<?php

include("../cors.php");
include("../db.php");

header("Content-Type: application/json");

ini_set('display_errors', 0);
error_reporting(E_ALL);

// 1. Authenticate user using HttpOnly cookie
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
        "message" => "You are not authorized to update students"
    ]);
    exit;
}

// 3. Read request data
$data = json_decode(file_get_contents("php://input"), true);

$id = isset($data['id']) ? (int)$data['id'] : 0;
$name = trim($data['name'] ?? "");
$email = trim($data['email'] ?? "");
$roll_no = trim($data['roll_no'] ?? "");
$password = $data['password'] ?? "";
$year = $data['year'] ?? "";
$batch = $data['batch'] ?? "";
$department_id = isset($data['department_id'])
    ? (int)$data['department_id']
    : 0;

// 4. Validate fields
if ($id <= 0 || $name === "" || $email === "" ||
    $roll_no === "" || $year === "" || $batch === "" ||
    $department_id <= 0) {

    echo json_encode([
        "status" => false,
        "message" => "Please provide all required fields"
    ]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        "status" => false,
        "message" => "Invalid email format"
    ]);
    exit;
}

try {

    // 5. Verify authorization and get actual department/year
    if ($userType === "faculty") {

        // Faculty must be the assigned class teacher
        $check = $conn->prepare("
            SELECT s.id, c.department_id, c.year
            FROM students s
            JOIN classes c ON s.class_id = c.id
            WHERE s.id = ?
            AND c.class_teacher_id = ?
            LIMIT 1
        ");

        $check->bind_param("ii", $id, $userId);
        $check->execute();

        $student = $check->get_result()->fetch_assoc();
        $check->close();

        if (!$student) {
            http_response_code(403);
            echo json_encode([
                "status" => false,
                "message" => "You are not authorized to update this student"
            ]);
            exit;
        }

        // Faculty cannot transfer a student to another department/year
        $department_id = (int)$student['department_id'];
        $year = $student['year'];

    } elseif ($userType === "hod") {

        // Get the HOD's department
        $check = $conn->prepare("
            SELECT id
            FROM departments
            WHERE hod_id = ?
            LIMIT 1
        ");

        $check->bind_param("i", $userId);
        $check->execute();

        $hodDepartment = $check->get_result()->fetch_assoc();
        $check->close();

        if (!$hodDepartment) {
            http_response_code(403);
            echo json_encode([
                "status" => false,
                "message" => "No department assigned to this HOD"
            ]);
            exit;
        }

        // HOD can update only students in their department
        if ($department_id !== (int)$hodDepartment['id']) {
            http_response_code(403);
            echo json_encode([
                "status" => false,
                "message" => "You are not authorized to update students in this department"
            ]);
            exit;
        }

        $check = $conn->prepare("
            SELECT id
            FROM students
            WHERE id = ?
            AND department_id = ?
            LIMIT 1
        ");

        $check->bind_param("ii", $id, $department_id);
        $check->execute();

        $student = $check->get_result()->fetch_assoc();
        $check->close();

        if (!$student) {
            http_response_code(403);
            echo json_encode([
                "status" => false,
                "message" => "You are not authorized to update this student"
            ]);
            exit;
        }
    }

    // 6. Update student details
    if (trim($password) !== "") {

        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

        $stmt = $conn->prepare("
            UPDATE students
            SET name = ?,
                email = ?,
                roll_no = ?,
                password = ?,
                year = ?,
                batch = ?,
                department_id = ?
            WHERE id = ?
        ");

        $stmt->bind_param(
            "ssssssii",
            $name,
            $email,
            $roll_no,
            $hashedPassword,
            $year,
            $batch,
            $department_id,
            $id
        );

    } else {

        $stmt = $conn->prepare("
            UPDATE students
            SET name = ?,
                email = ?,
                roll_no = ?,
                year = ?,
                batch = ?,
                department_id = ?
            WHERE id = ?
        ");

        $stmt->bind_param(
            "sssssii",
            $name,
            $email,
            $roll_no,
            $year,
            $batch,
            $department_id,
            $id
        );
    }

    if (!$stmt->execute()) {
        throw new Exception("Database update failed");
    }

    echo json_encode([
        "status" => true,
        "message" => "Student updated successfully"
    ]);

    $stmt->close();

} catch (Exception $e) {

    http_response_code(500);

    echo json_encode([
        "status" => false,
        "message" => "Server error while updating student"
    ]);
}

$conn->close();
?>