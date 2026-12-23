<?php

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $conn = new mysqli(
        "localhost",
        "u114542219_developer",
        "MH13at@1825",
        "u114542219_attendance"
    );

    echo "Database Connected Successfully!";
} catch (Exception $e) {
    die("Error: " . $e->getMessage());
}