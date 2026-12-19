
<?php
session_start();

require_once __DIR__ . '/config/database.php';

// Generate CSRF token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$error = '';
$showWhatsAppButton = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    // Verify CSRF token
    $token = $_POST['csrf_token'] ?? '';

    if (!hash_equals($_SESSION['csrf_token'], $token)) {

        $error = "Invalid request. Please refresh the page and try again.";

    } else {

        $role = $_POST['account_type'] ?? '';
        $email = trim($_POST['email'] ?? '');
        $password = $_POST['password'] ?? '';

        // Only allow these two account types
        $allowedRoles = ['jobseeker', 'employer'];

        if (!in_array($role, $allowedRoles, true)) {

            $error = "Please select a valid account type.";

        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {

            $error = "Please enter a valid email address.";

        } elseif ($password === '') {

            $error = "Please enter your password.";

        } else {

            // Select the correct table
            if ($role === 'jobseeker') {
                $table = 'job_seekers';
            } else {
                $table = 'employers';
            }

            try {

                $stmt = $pdo->prepare(
                    "SELECT * FROM $table WHERE email = :email LIMIT 1"
                );

                $stmt->execute([
                    'email' => $email
                ]);

                $user = $stmt->fetch(PDO::FETCH_ASSOC);

                // Verify email and password
                if (
                    !$user ||
                    !password_verify($password, $user['password_hash'])
                ) {

                    $error = "Incorrect email or password.";

                }

                // Verify account status
                elseif ($user['status'] !== 'active') {

                    if (
                        $role === 'employer' &&
                        $user['status'] === 'pending'
                    ) {

                        $error = "Your Employer account is waiting for Admin verification. Please try again later.";

                    } elseif (
                        $role === 'employer' &&
                        $user['status'] === 'rejected'
                    ) {

                        $error = "Your Employer account has been rejected by KIMO Administration. Please contact us for more information.";

                        $showWhatsAppButton = true;

                    } elseif (
                        $role === 'employer' &&
                        $user['status'] === 'inactive'
                    ) {

                        $error = "Your Employer account has been deactivated. Please contact KIMO Administration.";

                        $showWhatsAppButton = true;

                    } else {

                        $error = "Your account is inactive. Please contact KIMO Administration.";

                        $showWhatsAppButton = true;

                    }

                }

                // Successful login
                else {

                    // Create a new session ID after successful login
                    session_regenerate_id(true);

                    if ($role === 'jobseeker') {

                        $_SESSION['jobseeker_id'] = $user['id'];

                        $_SESSION['jobseeker_name'] =
                            $user['first_name'] . ' ' . $user['last_name'];

                        $_SESSION['user_role'] = 'jobseeker';

                        header("Location: jobseeker_dashboard.php");
                        exit;

                    } else {

                        $_SESSION['employer_id'] = $user['id'];

                        $_SESSION['employer_name'] =
                            $user['contact_person'];

                        $_SESSION['user_role'] = 'employer';

                        header("Location: employer_dashboard.php");
                        exit;

                    }

                }

            } catch (PDOException $e) {

                error_log($e->getMessage());

                $error = "Something went wrong. Please try again later.";

            }

        }

    }

}
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>KIMO | Login</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: Arial, sans-serif;
        }

        body {
            min-height: 100vh;
            background: linear-gradient(135deg, #071b3a, #123d70);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .login-container {
            width: 100%;
            max-width: 450px;
            background: white;
            padding: 40px;
            border-radius: 15px;
            box-shadow: 0 10px 35px rgba(0,0,0,0.25);
        }

        .logo {
            text-align: center;
            font-size: 35px;
            font-weight: bold;
            color: #123d70;
            margin-bottom: 8px;
        }

        .logo span {
            color: #d6a52a;
        }

        h2 {
            text-align: center;
            color: #123d70;
            margin-bottom: 10px;
        }

        .subtitle {
            text-align: center;
            color: #666;
            margin-bottom: 25px;
            font-size: 14px;
        }

        .form-group {
            margin-bottom: 18px;
        }

        label {
            display: block;
            margin-bottom: 8px;
            font-weight: bold;
            color: #26384f;
        }

        input, select {
            width: 100%;
            padding: 13px;
            border: 1px solid #ccc;
            border-radius: 7px;
            font-size: 15px;
            outline: none;
        }

        input:focus, select:focus {
            border-color: #d6a52a;
        }

        button {
            width: 100%;
            padding: 14px;
            background: #123d70;
            color: white;
            border: none;
            border-radius: 7px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
            transition: 0.3s;
        }

        button:hover {
            background: #d6a52a;
            color: #071b3a;
        }

        .error {
            background: #ffe5e5;
            color: #a00000;
            padding: 12px;
            border-radius: 6px;
            margin-bottom: 18px;
            font-size: 14px;
        }

        .whatsapp-btn {
            display: block;
            text-align: center;
            background: #25D366;
            color: white;
            padding: 13px;
            border-radius: 7px;
            text-decoration: none;
            font-weight: bold;
            margin-bottom: 18px;
            transition: 0.3s;
        }

        .whatsapp-btn:hover {
            background: #1da851;
            color: white;
        }

        .links {
            text-align: center;
            margin-top: 22px;
            line-height: 2;
            font-size: 14px;
        }

        .links a {
            color: #123d70;
            text-decoration: none;
            font-weight: bold;
        }

        .links a:hover {
            color: #d6a52a;
        }

        .back-home {
            display: block;
            text-align: center;
            margin-top: 18px;
            color: #777;
            text-decoration: none;
            font-size: 13px;
        }
    </style>
</head>

<body>

    <div class="login-container">

        <div class="logo">KIMO<span>.   Login  HERE . </span></div>

        <!-- <h2>Welcome Back!</h2> -->

        <p class="subtitle">
            Login to access your KIMO account.
        </p>

        <?php if (!empty($error)): ?>

            <div class="error">
                <?php echo htmlspecialchars($error); ?>
            </div>

            <?php if ($showWhatsAppButton): ?>

                <a
                    href="https://wa.me/250736151515?text=Hello%20KIMO%20Admin%2C%20my%20account%20needs%20assistance.%20Please%20help%20me."
                    target="_blank"
                    rel="noopener noreferrer"
                    class="whatsapp-btn"
                >
                    Contact KIMO on WhatsApp
                </a>

            <?php endif; ?>

        <?php endif; ?>

        <form action="" method="POST">

            <input
                type="hidden"
                name="csrf_token"
                value="<?php echo htmlspecialchars($_SESSION['csrf_token']); ?>"
            >

            <div class="form-group">
                <label>Account Type</label>

                <select name="account_type" required>
                    <option value="">Select Account Type</option>
                    <option value="jobseeker">Job Seeker</option>
                    <option value="employer">Employer</option>
                </select>
            </div>

            <div class="form-group">
                <label>Email Address</label>

                <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    required
                >
            </div>

            <div class="form-group">
                <label>Password</label>

                <input
                    type="password"
                    name="password"
                    placeholder="Enter your password"
                    required
                >
            </div>

            <button type="submit">
                LOGIN
            </button>

        </form>

        <div class="links">
            Don't have an account?
            <a href="register.php">Register Here</a>
        </div>

        <a href="index.php" class="back-home">
            ← Back to Home
        </a>

    </div>

</body>
</html>
