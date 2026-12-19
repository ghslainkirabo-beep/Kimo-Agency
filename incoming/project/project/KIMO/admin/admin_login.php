
<?php
session_start();

require_once "../config/database.php";

$error = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $email = trim($_POST["email"] ?? "");
    $password = $_POST["password"] ?? "";

    if ($email === "" || $password === "") {

        $error = "Please enter your email and password.";

    } else {

        $stmt = $pdo->prepare(
            "SELECT id, full_name, email, password_hash
             FROM admins
             WHERE email = ? AND status = 'active'
             LIMIT 1"
        );

        $stmt->execute([$email]);

        $admin = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($admin && password_verify(
            $password,
            $admin["password_hash"]
        )) {

            session_regenerate_id(true);

            $_SESSION["admin_id"] = $admin["id"];
            $_SESSION["admin_name"] = $admin["full_name"];
            $_SESSION["admin_email"] = $admin["email"];

            header("Location: dashboard.php");
            exit();

        } else {

            $error = "Invalid email or password.";

        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>

<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Admin Login</title>

<style>

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fb;
    min-height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
}

.login-container {
    background: white;
    width: 100%;
    max-width: 430px;
    padding: 40px;
    border-radius: 12px;
    box-shadow: 0 5px 25px rgba(0,0,0,0.08);
}

.logo {
    text-align: center;
    color: #073b75;
    font-size: 35px;
    font-weight: bold;
    margin-bottom: 10px;
}

.logo span {
    color: #d4af37;
}

.subtitle {
    text-align: center;
    color: #667085;
    margin-bottom: 30px;
}

h2 {
    color: #073b75;
    text-align: center;
    margin-bottom: 25px;
}

label {
    display: block;
    font-weight: bold;
    margin-bottom: 8px;
    font-size: 14px;
}

input {
    width: 100%;
    padding: 13px;
    border: 1px solid #d0d5dd;
    border-radius: 6px;
    margin-bottom: 20px;
    outline: none;
}

input:focus {
    border-color: #073b75;
}

button {
    width: 100%;
    padding: 14px;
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

.error {
    background: #fee2e2;
    color: #b91c1c;
    padding: 12px;
    border-radius: 6px;
    margin-bottom: 20px;
    font-size: 14px;
}

.back {
    display: block;
    text-align: center;
    margin-top: 22px;
    color: #073b75;
    text-decoration: none;
}

</style>
</head>

<body>

<div class="login-container">

    <div class="logo">KIMO<span>.</span></div>

    <p class="subtitle">ADMINISTRATOR PORTAL</p>

    <h2>Welcome Back, Admin</h2>

    <?php if ($error !== ""): ?>
        <div class="error">
            <?= htmlspecialchars($error) ?>
        </div>
    <?php endif; ?>

    <form method="POST">

        <label>Administrator Email</label>

        <input
            type="email"
            name="email"
            placeholder="Enter admin email"
            required
        >

        <label>Password</label>

        <input
            type="password"
            name="password"
            placeholder="Enter password"
            required
        >

        <button type="submit">
            LOGIN TO DASHBOARD
        </button>

    </form>

    <a href="../index.php" class="back">
        ← Back to Home
    </a>

</div>

</body>
</html>
