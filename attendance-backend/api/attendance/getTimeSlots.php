
<?php

include("../cors.php");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

include "../db.php";

header("Content-Type: application/json");

try {
    $sql = "SELECT id, start_time, end_time FROM time_slots ORDER BY start_time";
    $result = $conn->query($sql);

    $slots = [];

    while ($row = $result->fetch_assoc()) {
        $slots[] = $row;
    }

    echo json_encode([
        "status" => "success",
        "data" => $slots
    ]);

} catch (Exception $e) {
    echo json_encode([
        "status" => "error",
        "message" => $e->getMessage()
    ]);
}
?>
