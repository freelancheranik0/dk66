<?php
$host = "localhost";
$user = "root"; // XAMPP হলে root
$pass = "";     // XAMPP হলে পাসওয়ার্ড ফাঁকা
$db = "tk999";

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
?>