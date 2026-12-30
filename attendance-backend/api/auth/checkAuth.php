
<?php
require_once("../cors.php");
require_once("../db.php");

if (!isset($_COOKIE["auth_token"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Not logged in"
    ]);
    exit;
}

$token = $_COOKIE["auth_token"];
$tokenHash = hash("sha256", $token);

$stmt = $conn->prepare("
    SELECT user_type, user_id
    FROM auth_tokens
    WHERE token_hash = ?
    AND expires_at > UTC_TIMESTAMP()
    LIMIT 1
");

$stmt->bind_param("s", $tokenHash);
$stmt->execute();

$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Session expired or invalid"
    ]);
    exit;
}

$user = $result->fetch_assoc();

echo json_encode([
    "success" => true,
    "role" => $user["user_type"],
    "user_id" => $user["user_id"]
]);

$stmt->close();
$conn->close();
?>
