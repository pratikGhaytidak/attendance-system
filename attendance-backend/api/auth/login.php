
<?php

ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once("../cors.php");
require_once("../db.php");

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method not allowed"]);
    exit();
}

$data = json_decode(file_get_contents("php://input"));

if (!$data || empty($data->email) || empty($data->password)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Email and password are required"]);
    exit();
}

$email = trim($data->email);
$password = $data->password;

function verifyAndUpgradePassword($conn, $table, $storedPassword, $enteredPassword, $userId) {

    // Check whether the stored password is already hashed.
    $info = password_get_info($storedPassword);

    if ($info['algoName'] !== 'unknown') {
        return password_verify($enteredPassword, $storedPassword);
    }

    // Existing plain-text password: verify and upgrade it.
    if (hash_equals($storedPassword, $enteredPassword)) {

        $newHash = password_hash($enteredPassword, PASSWORD_DEFAULT);

        $stmt = $conn->prepare("UPDATE `$table` SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $newHash, $userId);
        $stmt->execute();
        $stmt->close();

        return true;
    }

    return false;
}

$user = null;
$userType = null;
$response = null;

// 1. Check Admin
$stmt = $conn->prepare("SELECT * FROM admin WHERE email = ? LIMIT 1");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $row = $result->fetch_assoc();

    if (verifyAndUpgradePassword($conn, "admin", $row['password'], $password, $row['id'])) {
        $user = $row;
        $userType = "admin";

        $response = [
            "status" => "success",
            "role" => "admin",
            "name" => $row['name'] ?? "Admin",
            "email" => $row['email']
        ];
    }
}
$stmt->close();

// 2. Check Faculty / HOD / DA / Principal
if (!$user) {

    $stmt = $conn->prepare("SELECT * FROM faculty WHERE email = ? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $row = $result->fetch_assoc();

        if (verifyAndUpgradePassword($conn, "faculty", $row['password'], $password, $row['id'])) {

            $user = $row;
            $userType = $row['role'];

            $response = [
                "status" => "success",
                "role" => $row['role'],
                "name" => $row['name'],
                "faculty_id" => $row['id'],
                "email" => $row['email']
            ];

            if ($row['role'] === 'hod') {

                $facultyId = $row['id'];

                $deptStmt = $conn->prepare(
                    "SELECT id, name FROM departments WHERE hod_id = ? LIMIT 1"
                );

                $deptStmt->bind_param("i", $facultyId);
                $deptStmt->execute();

                $deptResult = $deptStmt->get_result();

                if ($deptResult->num_rows > 0) {
                    $dept = $deptResult->fetch_assoc();

                    $response["department_id"] = $dept['id'];
                    $response["department_name"] = $dept['name'];
                } else {
                    $response["department_id"] = null;
                    $response["department_name"] = null;
                }

                $deptStmt->close();
            }
        }
    }

    $stmt->close();
}

// 3. Check Student
if (!$user) {

    $stmt = $conn->prepare("SELECT * FROM students WHERE email = ? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $row = $result->fetch_assoc();

        if (verifyAndUpgradePassword($conn, "students", $row['password'], $password, $row['id'])) {

            $user = $row;
            $userType = "student";

            $response = [
                "status" => "success",
                "role" => "student",
                "id" => $row['id'],
                "name" => $row['name'],
                "email" => $row['email']
            ];
        }
    }

    $stmt->close();
}

// 4. Invalid credentials
if (!$user) {
    http_response_code(401);
    echo json_encode([
        "status" => "error",
        "message" => "Invalid email or password"
    ]);
    $conn->close();
    exit();
}

// 5. Create persistent authentication token
$token = bin2hex(random_bytes(32));
$tokenHash = hash('sha256', $token);

$expiresAt = date('Y-m-d H:i:s', time() + (30 * 24 * 60 * 60));

$deleteStmt = $conn->prepare(
    "DELETE FROM auth_tokens WHERE expires_at < UTC_TIMESTAMP()"
);
$deleteStmt->execute();
$deleteStmt->close();

$insertStmt = $conn->prepare(
    "INSERT INTO auth_tokens (user_type, user_id, token_hash, expires_at)
     VALUES (?, ?, ?, ?)"
);

$userId = (int)$user['id'];

$insertStmt->bind_param(
    "siss",
    $userType,
    $userId,
    $tokenHash,
    $expiresAt
);

if (!$insertStmt->execute()) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => "Could not create authentication session"
    ]);

    $insertStmt->close();
    $conn->close();
    exit();
}

$insertStmt->close();

// 6. Set persistent HttpOnly cookie
$isSecure = (
    !empty($_SERVER['HTTPS']) &&
    $_SERVER['HTTPS'] !== 'off'
);

setcookie("auth_token", $token, [
    "expires" => time() + (30 * 24 * 60 * 60),
    "path" => "/",
    "secure" => $isSecure,
    "httponly" => true,
    "samesite" => "Lax"
]);

echo json_encode($response);

$conn->close();

?>
