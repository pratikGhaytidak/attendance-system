
<?php
require_once("../cors.php");
require_once("../db.php");

if (isset($_COOKIE["auth_token"])) {
    $tokenHash = hash("sha256", $_COOKIE["auth_token"]);

    $stmt = $conn->prepare(
        "DELETE FROM auth_tokens WHERE token_hash = ?"
    );

    $stmt->bind_param("s", $tokenHash);
    $stmt->execute();
    $stmt->close();
}

// Clear browser cookie
$isSecure = isset($_SERVER["HTTPS"]) &&
            $_SERVER["HTTPS"] !== "off";

setcookie("auth_token", "", [
    "expires" => time() - 3600,
    "path" => "/",
    "secure" => $isSecure,
    "httponly" => true,
    "samesite" => "Lax"
]);

echo json_encode([
    "success" => true,
    "message" => "Logged out successfully"
]);

$conn->close();
?>
