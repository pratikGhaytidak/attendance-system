
<?php
include "../db.php";
include "../cors.php";

header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

$email = $_GET['email'] ?? '';

if (empty($email)) {
    echo json_encode([
        "status" => "error",
        "message" => "Email is required"
    ]);
    exit;
}

// Function to execute prepared queries safely
function fetchProfile($conn, $sql, $email) {
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        error_log("SQL Prepare Error: " . $conn->error);
        return false;
    }

    $stmt->bind_param("s", $email);

    if (!$stmt->execute()) {
        error_log("SQL Execute Error: " . $stmt->error);
        $stmt->close();
        return false;
    }

    $result = $stmt->get_result();
    $data = $result ? $result->fetch_assoc() : false;

    $stmt->close();

    return $data;
}

// 1. Check Student
$sql = "
    SELECT
        s.id,
        s.name,
        s.email,
        s.phone,
        s.batch,
        s.year,
        d.name AS department,
        CASE
            WHEN s.profile_image IS NULL OR s.profile_image = ''
            THEN NULL
            ELSE CONCAT('profile_images/', s.profile_image)
        END AS profile_image,
        'student' AS role
    FROM students s
    LEFT JOIN departments d ON s.department_id = d.id
    WHERE s.email = ?
";

$user = fetchProfile($conn, $sql, $email);

// 2. Check Faculty / HOD
if (!$user) {
    $sql = "
        SELECT
            f.id,
            f.name,
            f.email,
            f.phone,
            d.name AS department,
            CASE
                WHEN f.profile_image IS NULL OR f.profile_image = ''
                THEN NULL
                ELSE CONCAT('profile_images/', f.profile_image)
            END AS profile_image,
            f.role
        FROM faculty f
        LEFT JOIN departments d ON f.department_id = d.id
        WHERE f.email = ?
    ";

    $user = fetchProfile($conn, $sql, $email);
}

// 3. Check Admin
if (!$user) {
    $sql = "
        SELECT
            id,
            name,
            email,
            NULL AS phone,
            NULL AS department,
            NULL AS profile_image,
            'admin' AS role
        FROM admin
        WHERE email = ?
    ";

    $user = fetchProfile($conn, $sql, $email);
}

// Response
if ($user) {
    echo json_encode([
        "status" => "success",
        "data" => $user
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "User not found or database query failed"
    ]);
}

?>
