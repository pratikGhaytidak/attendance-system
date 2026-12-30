
<?php

require_once("../cors.php");
require_once("../db.php");

header("Content-Type: application/json");

// 1. Verify authentication cookie
if (empty($_COOKIE["auth_token"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Authentication required"
    ]);
    exit();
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
$user = $authResult->fetch_assoc();
$stmt->close();

if (!$user) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Invalid or expired session"
    ]);
    exit();
}

$userType = $user["user_type"];
$userId = (int)$user["user_id"];

// 2. Faculty: verify assigned class
if ($userType === "faculty") {

    $classId = (int)($_GET["class_id"] ?? 0);

    if ($classId <= 0) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Class ID is required"
        ]);
        exit();
    }

    $stmt = $conn->prepare(
        "SELECT id
         FROM classes
         WHERE id = ? AND class_teacher_id = ?
         LIMIT 1"
    );

    $stmt->bind_param("ii", $classId, $userId);
    $stmt->execute();

    $classResult = $stmt->get_result();
    $class = $classResult->fetch_assoc();
    $stmt->close();

    if (!$class) {
        http_response_code(403);
        echo json_encode([
            "success" => false,
            "message" => "You are not authorized to access this class"
        ]);
        exit();
    }

    // Fetch students belonging only to the verified class
    $stmt = $conn->prepare(
        "SELECT *
         FROM students
         WHERE class_id = ?
         ORDER BY roll_no ASC"
    );

    $stmt->bind_param("i", $classId);
}

// 3. HOD: verify department assigned to this HOD
elseif ($userType === "hod") {

    $stmt = $conn->prepare(
        "SELECT id
         FROM departments
         WHERE hod_id = ?
         LIMIT 1"
    );

    $stmt->bind_param("i", $userId);
    $stmt->execute();

    $deptResult = $stmt->get_result();
    $department = $deptResult->fetch_assoc();
    $stmt->close();

    if (!$department) {
        http_response_code(403);
        echo json_encode([
            "success" => false,
            "message" => "No department assigned to this HOD"
        ]);
        exit();
    }

    $departmentId = (int)$department["id"];

    $stmt = $conn->prepare(
        "SELECT *
         FROM students
         WHERE department_id = ?
         ORDER BY year ASC, roll_no ASC"
    );

    $stmt->bind_param("i", $departmentId);
}

// 4. Other roles are not allowed
else {
    http_response_code(403);
    echo json_encode([
        "success" => false,
        "message" => "Access denied"
    ]);
    exit();
}

// 5. Execute student query
$stmt->execute();

$result = $stmt->get_result();

$students = [];

while ($row = $result->fetch_assoc()) {
    $students[] = $row;
}

$stmt->close();
$conn->close();

// Preserve existing JSON array response
echo json_encode($students);

?>
