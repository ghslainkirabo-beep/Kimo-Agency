
<?php
session_start();
require_once __DIR__ . '/config/database.php';

$message = "";
$messageType = "";

if (empty($_SESSION['employer_csrf_token'])) {
    $_SESSION['employer_csrf_token'] = bin2hex(random_bytes(32));
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    try {
        // Verify CSRF token
        if (
            !isset($_POST['csrf_token']) ||
            !hash_equals($_SESSION['employer_csrf_token'], $_POST['csrf_token'])
        ) {
            throw new Exception("Invalid form submission. Please refresh the page.");
        }

        // Collect form data
        $employerType = ucfirst(strtolower(trim($_POST['employer_type'] ?? '')));
        $companyName = trim($_POST['company_name'] ?? '');
        $contactName = trim($_POST['contact_name'] ?? '');
        $email = strtolower(trim($_POST['email'] ?? ''));
        $phone = trim($_POST['phone'] ?? '');
        $country = trim($_POST['country'] ?? '');
        $location = trim($_POST['location'] ?? '');
        $industry = trim($_POST['industry'] ?? '');
        $employees = trim($_POST['employees'] ?? '');
        $website = trim($_POST['website'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $password = $_POST['password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';

        // Validate employer type
        $allowedTypes = ['Individual', 'Company', 'Organization'];

        if (!in_array($employerType, $allowedTypes, true)) {
            throw new Exception("Please select a valid employer type.");
        }

        // Required fields
        if (
            !$contactName || !$email || !$phone ||
            !$country || !$location || !$industry || !$description
        ) {
            throw new Exception("Please complete all required fields.");
        }

        // Company name required for companies and organizations
        if (
            in_array($employerType, ['Company', 'Organization'], true) &&
            !$companyName
        ) {
            throw new Exception("Please enter your company or organization name.");
        }

        // Validate email
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new Exception("Please enter a valid email address.");
        }

        // Validate optional website
        if ($website !== '' && !filter_var($website, FILTER_VALIDATE_URL)) {
            throw new Exception("Please enter a valid website URL.");
        }

        // Validate password
        if (strlen($password) < 8) {
            throw new Exception("Password must contain at least 8 characters.");
        }

        if ($password !== $confirmPassword) {
            throw new Exception("Passwords do not match.");
        }

        // Terms must be accepted
        if (!isset($_POST['terms'])) {
            throw new Exception("You must accept the Terms and Conditions.");
        }

        // Check duplicate email
        $check = $pdo->prepare(
            "SELECT id FROM employers WHERE email = ?"
        );
        $check->execute([$email]);

        if ($check->fetch()) {
            throw new Exception("This email is already registered.");
        }

        // Hash password securely
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        // Save employer information
        $sql = "INSERT INTO employers (
            employer_type,
            company_name,
            contact_person,
            email,
            phone,
            country,
            business_address,
            industry,
            employee_size,
            website,
            description,
            password_hash
        ) VALUES (
            :employer_type,
            :company_name,
            :contact_person,
            :email,
            :phone,
            :country,
            :business_address,
            :industry,
            :employee_size,
            :website,
            :description,
            :password_hash
        )";

        $stmt = $pdo->prepare($sql);

        $stmt->execute([
            ':employer_type' => $employerType,
            ':company_name' => $companyName ?: null,
            ':contact_person' => $contactName,
            ':email' => $email,
            ':phone' => $phone,
            ':country' => $country,
            ':business_address' => $location,
            ':industry' => $industry,
            ':employee_size' => $employees ?: null,
            ':website' => $website ?: null,
            ':description' => $description,
            ':password_hash' => $passwordHash
        ]);

        $message = "Congratulations! Your Employer account has been created successfully. Your account is pending Admin verification.";
        $messageType = "success";

        // Refresh CSRF token
        $_SESSION['employer_csrf_token'] = bin2hex(random_bytes(32));

    } catch (PDOException $e) {

        error_log($e->getMessage());

        if ($e->getCode() == '23000') {
            $message = "This email is already registered.";
        } else {
            $message = "Registration failed. Please try again.";
        }

        $messageType = "error";

    } catch (Exception $e) {

        $message = $e->getMessage();
        $messageType = "error";
    }
}
?>


<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Employer Registration</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fb;
    color: #172b4d;
}

header {
    background: #073b75;
    color: white;
    padding: 20px 8%;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

header h2 span {
    color: #d4af37;
}

header a {
    color: white;
    text-decoration: none;
}

.container {
    max-width: 900px;
    margin: 45px auto;
    padding: 20px;
}

.form-box {
    background: white;
    padding: 35px;
    border-radius: 12px;
    box-shadow: 0 5px 25px rgba(0,0,0,0.07);
}

.heading {
    text-align: center;
    margin-bottom: 30px;
}

.heading h1 {
    color: #073b75;
    margin-bottom: 10px;
}

.heading p {
    color: #667085;
    line-height: 1.6;
}

.section-title {
    color: #073b75;
    font-size: 18px;
    margin: 25px 0 18px;
    padding-bottom: 10px;
    border-bottom: 2px solid #d4af37;
}

.form-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
}

.form-group {
    margin-bottom: 18px;
}

.full {
    grid-column: 1 / -1;
}

label {
    display: block;
    margin-bottom: 8px;
    font-weight: bold;
    font-size: 14px;
}

input, select, textarea {
    width: 100%;
    padding: 13px;
    border: 1px solid #d0d5dd;
    border-radius: 6px;
    font-size: 14px;
    outline: none;
    background: white;
}

input:focus, select:focus, textarea:focus {
    border-color: #073b75;
    box-shadow: 0 0 4px rgba(7,59,117,0.2);
}

textarea {
    resize: vertical;
    min-height: 110px;
}

.submit-btn {
    width: 100%;
    background: #073b75;
    color: white;
    padding: 15px;
    border: none;
    border-radius: 6px;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    margin-top: 15px;
}

.submit-btn:hover {
    background: #d4af37;
    color: #073b75;
}

.login-link {
    text-align: center;
    margin-top: 20px;
}

.login-link a {
    color: #073b75;
    font-weight: bold;
}

footer {
    text-align: center;
    padding: 25px;
    color: #667085;
}

@media(max-width: 600px) {
    .form-grid {
        grid-template-columns: 1fr;
    }

    .form-box {
        padding: 22px;
    }

    header {
        padding: 18px 5%;
    }
}
</style>
</head>

<body>

<header>
    <h2>KIMO<span>.</span></h2>
    <a href="register.php">← Back</a>
</header>

<div class="container">

<div class="form-box">

<div class="heading">
    <h1>Employer Registration</h1>
    <p>
        Find talented workers and connect with the right people.
        Create your employer account today.
    </p>
</div>
<?php if ($message !== ""): ?>
    <div style="
        padding: 14px;
        margin-bottom: 20px;
        border-radius: 6px;
        background: <?php echo $messageType === 'success' ? '#d1fae5' : '#fee2e2'; ?>;
        color: <?php echo $messageType === 'success' ? '#065f46' : '#991b1b'; ?>;
    ">
        <?php echo htmlspecialchars($message); ?>
    </div>
<?php endif; ?>

<form action="" method="POST">
    <input type="hidden" name="csrf_token"
    value="<?php echo htmlspecialchars($_SESSION['employer_csrf_token']); ?>">

<h3 class="section-title">1. Employer Information</h3>

<div class="form-grid">

    <div class="form-group">
        <label>Employer Type *</label>
        <select name="employer_type" required>
            <option value="">Select employer type</option>
            <option value="individual">Individual</option>
            <option value="company">Company</option>
            <option value="organization">Organization</option>
        </select>
    </div>

    <div class="form-group">
        <label>Company / Organization Name</label>
        <input type="text" name="company_name"
        placeholder="Enter company name">
    </div>

    <div class="form-group">
        <label>Contact Person Full Name *</label>
        <input type="text" name="contact_name"
        placeholder="Enter full name" required>
    </div>

    <div class="form-group">
        <label>Official Email Address *</label>
        <input type="email" name="email"
        placeholder="company@example.com" required>
    </div>

    <div class="form-group">
        <label>Phone Number *</label>
        <input type="tel" name="phone"
        placeholder="+250 7XX XXX XXX" required>
    </div>

    <div class="form-group">
        <label>Country *</label>
        <input type="text" name="country"
        placeholder="e.g. Rwanda" required>
    </div>

    <div class="form-group full">
        <label>Business Location / Address *</label>
        <input type="text" name="location"
        placeholder="District, City, Street..." required>
    </div>

</div>

<h3 class="section-title">2. Business Information</h3>

<div class="form-grid">

    <div class="form-group">
        <label>Industry / Business Category *</label>
        <select name="industry" required>
            <option value="">Select industry</option>
            <option>Information Technology</option>
            <option>Education</option>
            <option>Construction</option>
            <option>Hospitality & Tourism</option>
            <option>Healthcare</option>
            <option>Agriculture</option>
            <option>Transport & Logistics</option>
            <option>Manufacturing</option>
            <option>Retail & Trade</option>
            <option>Other</option>
        </select>
    </div>

    <div class="form-group">
        <label>Number of Employees</label>
        <select name="employees">
            <option value="">Select company size</option>
            <option>1 - 5</option>
            <option>6 - 20</option>
            <option>21 - 50</option>
            <option>51 - 100</option>
            <option>101 - 500</option>
            <option>Above 500</option>
        </select>
    </div>

    <div class="form-group full">
        <label>Company Website (Optional)</label>
        <input type="url" name="website"
        placeholder="https://www.example.com">
    </div>

    <div class="form-group full">
        <label>About Your Business *</label>
        <textarea name="description"
        placeholder="Describe your company, services and activities..."
        required></textarea>
    </div>

</div>

<h3 class="section-title">3. Account Security</h3>

<div class="form-grid">

    <div class="form-group">
        <label>Create Password *</label>
        <input type="password" name="password"
        placeholder="Create password" required minlength="8">
    </div>

    <div class="form-group">
        <label>Confirm Password *</label>
        <input type="password" name="confirm_password"
        placeholder="Confirm password" required minlength="8">
    </div>

</div>

<h3 class="section-title">4. Terms & Conditions</h3>

<div class="form-group">
    <label>
        <input type="checkbox" name="terms"
        required style="width:auto;">
        I agree to KIMO's Terms and Conditions.
    </label>
</div>

<button type="submit" class="submit-btn">
    Create Employer Account
</button>

<div class="login-link">
    Already have an account?
    <a href="login.php">Login Here</a>
</div>

</form>
</div>
</div>

<footer>
    © 2026 KIMO Travel Agency. All Rights Reserved.
</footer>

</body>
</html>
