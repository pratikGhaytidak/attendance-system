
<?php
include "../db.php";
include "../cors.php";

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

header("Content-Type: application/json");

$data = json_decode(file_get_contents("php://input"), true);

$name             = trim($data['name'] ?? "");
$department_id    = $data['department_id'] ?? "";
$year             = $data['year'] ?? "";
$academic_year    = trim($data['academic_year'] ?? "");
$class_teacher_id = !empty($data['class_teacher_id'])
                    ? $data['class_teacher_id']
                    : null;

// Validate required fields
if (
    empty($name) ||
    empty($department_id) ||
    empty($year) ||
    empty($academic_year)
) {
    echo json_encode([
        "status" => false,
        "message" => "Required fields missing"
    ]);
    exit();
}

// Check duplicate class
$checkSql = "SELECT id FROM classes
             WHERE department_id = ?
             AND year = ?
             AND academic_year = ?";

$checkStmt = $conn->prepare($checkSql);

if (!$checkStmt) {
    echo json_encode([
        "status" => false,
        "message" => "Duplicate check failed: " . $conn->error
    ]);
    exit();
}

$checkStmt->bind_param(
    "iis",
    $department_id,
    $year,
    $academic_year
);

$checkStmt->execute();
$checkResult = $checkStmt->get_result();

if ($checkResult->num_rows > 0) {
    echo json_encode([
        "status" => false,
        "message" => "Class already exists"
    ]);

    $checkStmt->close();
    $conn->close();
    exit();
}

$checkStmt->close();

// Insert class
$sql = "INSERT INTO classes
        (department_id, name, year, academic_year, class_teacher_id)
        VALUES (?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode([
        "status" => false,
        "message" => "Insert preparation failed: " . $conn->error
    ]);
    exit();
}

$stmt->bind_param(
    "isisi",
    $department_id,
    $name,
    $year,
    $academic_year,
    $class_teacher_id
);

if ($stmt->execute()) {
    echo json_encode([
        "status" => true,
        "message" => "Class added successfully",
        "class_id" => $stmt->insert_id
    ]);
} else {
    echo json_encode([
        "status" => false,
        "message" => "Failed to add class: " . $stmt->error
    ]);
}

$stmt->close();
$conn->close();
?>
