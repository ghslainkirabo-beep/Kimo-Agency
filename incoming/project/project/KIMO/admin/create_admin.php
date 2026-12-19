
<?php
session_start();

require_once "../config/database.php";

// Allow setup only from the local computer
$allowed = ["127.0.0.1", "::1"];

if (!in_array($_SERVER["REMOTE_ADDR"] ?? "", $allowed, true)) {
    http_response_code(403);
    exit("Access denied.");
}

// Check whether an administrator already exists
$count = $pdo->query("SELECT COUNT(*) FROM admins")->fetchColumn();

if ($count > 0) {
    exit("An administrator already exists. Setup is closed.");
}

if (empty($_SESSION["setup_token"])) {
    $_SESSION["setup_token"] = bin2hex(random_bytes(32));
}

$message = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    if (!hash_equals(
        $_SESSION["setup_token"],
        $_POST["csrf_token"] ?? ""
    )) {
        exit("Invalid request.");
    }

    $name = trim($_POST["full_name"] ?? "");
    $email = trim($_POST["email"] ?? "");
    $password = $_POST["password"] ?? "";
    $confirm = $_POST["confirm_password"] ?? "";

    if ($name === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $message = "Please enter valid personal information.";

    } elseif (strlen($password) < 12) {
        $message = "Password must contain at least 12 characters.";

    } elseif ($password !== $confirm) {
        $message = "Passwords do not match.";

    } else {

        $hash = password_hash($password, PASSWORD_DEFAULT);

        $stmt = $pdo->prepare(
            "INSERT INTO admins (full_name, email, password_hash)
             VALUES (?, ?, ?)"
        );

        try {
            $stmt->execute([$name, $email, $hash]);

            unset($_SESSION["setup_token"]);

            $message = "Administrator account created successfully!";

        } catch (PDOException $e) {
            error_log($e->getMessage());
            $message = "Unable to create administrator account.";
        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>KIMO | Create First Admin</title>

<style>
* {
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fb;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    padding: 20px;
}

.container {
    background: white;
    width: 100%;
    max-width: 450px;
    padding: 35px;
    border-radius: 12px;
    box-shadow: 0 5px 25px rgba(0,0,0,0.08);
}

h1 {
    text-align: center;
    color: #073b75;
}

h1 span {
    color: #d4af37;
}

p {
    text-align: center;
    color: #667085;
    margin-bottom: 25px;
}

label {
    display: block;
    margin: 15px 0 8px;
    font-weight: bold;
}

input {
    width: 100%;
    padding: 13px;
    border: 1px solid #d0d5dd;
    border-radius: 6px;
}

button {
    width: 100%;
    padding: 14px;
    margin-top: 25px;
    background: #073b75;
    color: white;
    border: none;
    border-radius: 6px;
    font-weight: bold;
    cursor: pointer;
}

button:hover {
    background: #d4af37;
    color: #073b75;
}

.message {
    background: #e8f5e9;
    color: #166534;
    padding: 12px;
    border-radius: 6px;
    margin-bottom: 15px;
    text-align: center;
}
</style>
</head>

<body>

<div class="container">

<h1>KIMO<span>.</span></h1>

<p>Create the first administrator account</p>

<?php if ($message): ?>
<div class="message">
    <?= htmlspecialchars($message) ?>
</div>
<?php endif; ?>

<?php if ($count == 0): ?>

<form method="POST">

    <input type="hidden" name="csrf_token"
    value="<?= htmlspecialchars($_SESSION['setup_token']) ?>">

    <label>Full Name</label>
    <input type="text" name="full_name"
    placeholder="Administrator full name" required>

    <label>Email Address</label>
    <input type="email" name="email"
    placeholder="admin@kimo.com" required>

    <label>Password</label>
    <input type="password" name="password"
    placeholder="Minimum 12 characters" minlength="12" required>

    <label>Confirm Password</label>
    <input type="password" name="confirm_password"
    placeholder="Confirm your password" minlength="12" required>

    <button type="submit">CREATE ADMIN ACCOUNT</button>

</form>

<?php endif; ?>

</div>

</body>
</html>
