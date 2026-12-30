
<?php

require_once("../cors.php");
require_once("../db.php");

header("Content-Type: application/json");

// Get authentication token
if (!isset($_COOKIE["auth_token"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Authentication required"
    ]);
    exit();
}

$tokenHash = hash("sha256", $_COOKIE["auth_token"]);

// Verify authenticated user
$stmt = $conn->prepare(
    "SELECT user_type, user_id
     FROM auth_tokens
     WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()
     LIMIT 1"
);

$stmt->bind_param("s", $tokenHash);
$stmt->execute();

$result = $stmt->get_result();
$user = $result->fetch_assoc();
$stmt->close();

if (!$user) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Invalid or expired session"
    ]);
    exit();
}

// Only faculty accounts can access this API
if ($user["user_type"] !== "faculty") {
    http_response_code(403);
    echo json_encode([
        "success" => false,
        "message" => "Access denied"
    ]);
    exit();
}

$facultyId = (int)$user["user_id"];

// Get classes assigned to this faculty member
$stmt = $conn->prepare(
    "SELECT
        c.id AS class_id,
        c.name AS class_name,
        c.department_id,
        d.name AS department_name,
        c.year,
        c.academic_year
     FROM classes c
     JOIN departments d ON c.department_id = d.id
     WHERE c.class_teacher_id = ?
     ORDER BY c.academic_year DESC, c.year ASC"
);

$stmt->bind_param("i", $facultyId);
$stmt->execute();

$result = $stmt->get_result();

$classes = [];

while ($row = $result->fetch_assoc()) {
    $classes[] = $row;
}

$stmt->close();

echo json_encode([
    "success" => true,
    "is_class_teacher" => count($classes) > 0,
    "classes" => $classes
]);

$conn->close();

?>
