
<?php
session_start();

require_once "config/database.php";

// Check Employer Login
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    header("Location: login.php");
    exit;
}

$employerId = (int) $_SESSION['employer_id'];

$error = "";
$success = "";

// CSRF token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Get Employer Information
$stmt = $pdo->prepare("
    SELECT *
    FROM employers
    WHERE id = ?
    LIMIT 1
");
$stmt->execute([$employerId]);

$employer = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$employer) {
    exit("Employer account not found.");
}

// Update Profile
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    if (
        !isset($_POST['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
    ) {
        $error = "Invalid request. Please try again.";
    } else {

        $companyName = trim($_POST['company_name'] ?? '');
        $contactPerson = trim($_POST['contact_person'] ?? '');
        $email = trim($_POST['email'] ?? '');
        $phone = trim($_POST['phone'] ?? '');
        $country = trim($_POST['country'] ?? '');
        $address = trim($_POST['business_address'] ?? '');
        $industry = trim($_POST['industry'] ?? '');
        $employeeSize = trim($_POST['employee_size'] ?? '');
        $website = trim($_POST['website'] ?? '');
        $description = trim($_POST['description'] ?? '');

        // Preserve submitted values
        $employer['company_name'] = $companyName;
        $employer['contact_person'] = $contactPerson;
        $employer['email'] = $email;
        $employer['phone'] = $phone;
        $employer['country'] = $country;
        $employer['business_address'] = $address;
        $employer['industry'] = $industry;
        $employer['employee_size'] = $employeeSize;
        $employer['website'] = $website;
        $employer['description'] = $description;

        if (
            $contactPerson === '' ||
            $email === '' ||
            $phone === '' ||
            $country === ''
        ) {
            $error = "Please fill in all required fields.";
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $error = "Please enter a valid email address.";
        } elseif (
            $website !== '' &&
            !filter_var($website, FILTER_VALIDATE_URL)
        ) {
            $error = "Please enter a valid website URL, including https://.";
        } else {

            try {
                $update = $pdo->prepare("
                    UPDATE employers
                    SET company_name = ?,
                        contact_person = ?,
                        email = ?,
                        phone = ?,
                        country = ?,
                        business_address = ?,
                        industry = ?,
                        employee_size = ?,
                        website = ?,
                        description = ?
                    WHERE id = ?
                ");

                $update->execute([
                    $companyName,
                    $contactPerson,
                    $email,
                    $phone,
                    $country,
                    $address,
                    $industry,
                    $employeeSize,
                    $website,
                    $description,
                    $employerId
                ]);

                $success = "Your profile has been updated successfully.";

            } catch (PDOException $e) {
                if ($e->getCode() === '23000') {
                    $error = "This email address is already used by another account.";
                } else {
                    error_log($e->getMessage());
                    $error = "Something went wrong. Please try again.";
                }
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

<title>KIMO | Company Profile</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fc;
    padding: 30px 15px;
    color: #172b4d;
}

.container {
    max-width: 850px;
    margin: auto;
}

.header {
    background: #073b78;
    color: white;
    padding: 25px;
    border-radius: 10px;
    margin-bottom: 25px;
}

.header h1 {
    margin-bottom: 8px;
}

.header p {
    color: #e0e9f5;
}

.profile-box {
    background: white;
    padding: 30px;
    border-radius: 10px;
    box-shadow: 0 5px 20px rgba(0,0,0,0.05);
}

.profile-box h2 {
    color: #073b78;
    margin-bottom: 22px;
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
    font-weight: bold;
    margin-bottom: 8px;
}

input, select, textarea {
    width: 100%;
    padding: 12px;
    border: 1px solid #ccd5e0;
    border-radius: 6px;
    font-size: 14px;
}

textarea {
    min-height: 120px;
    resize: vertical;
}

input:focus, select:focus, textarea:focus {
    outline: none;
    border-color: #073b78;
}

.account-type {
    background: #eef3fa;
    padding: 12px;
    border-radius: 6px;
    color: #073b78;
    font-weight: bold;
}

button {
    background: #073b78;
    color: white;
    padding: 13px 22px;
    border: none;
    border-radius: 6px;
    font-weight: bold;
    cursor: pointer;
}

button:hover {
    background: #d6a62e;
    color: #10294b;
}

.success {
    background: #d4edda;
    color: #155724;
    padding: 13px;
    border-radius: 6px;
    margin-bottom: 18px;
}

.error {
    background: #f8d7da;
    color: #721c24;
    padding: 13px;
    border-radius: 6px;
    margin-bottom: 18px;
}

.back {
    display: inline-block;
    margin-top: 22px;
    color: #073b78;
    text-decoration: none;
    font-weight: bold;
}

@media (max-width: 600px) {
    .form-grid {
        grid-template-columns: 1fr;
    }

    .full {
        grid-column: auto;
    }

    .profile-box {
        padding: 20px;
    }
}
</style>
</head>

<body>

<div class="container">

    <div class="header">
        <h1>Company Profile</h1>
        <p>View and update your employer account information.</p>
    </div>

    <div class="profile-box">

        <h2>Employer Information</h2>

        <?php if ($success): ?>
            <div class="success">
                <?= htmlspecialchars($success) ?>
            </div>
        <?php endif; ?>

        <?php if ($error): ?>
            <div class="error">
                <?= htmlspecialchars($error) ?>
            </div>
        <?php endif; ?>

        <form method="POST">

            <input type="hidden" name="csrf_token"
                   value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">

            <div class="form-grid">

                <div class="form-group">
                    <label>Employer Type</label>
                    <div class="account-type">
                        <?= htmlspecialchars($employer['employer_type']) ?>
                    </div>
                </div>

                <div class="form-group">
                    <label>Company / Business Name</label>
                    <input type="text" name="company_name"
                           value="<?= htmlspecialchars($employer['company_name'] ?? '') ?>">
                </div>

                <div class="form-group">
                    <label>Contact Person *</label>
                    <input type="text" name="contact_person" required
                           value="<?= htmlspecialchars($employer['contact_person']) ?>">
                </div>

                <div class="form-group">
                    <label>Email Address *</label>
                    <input type="email" name="email" required
                           value="<?= htmlspecialchars($employer['email']) ?>">
                </div>

                <div class="form-group">
                    <label>Phone Number *</label>
                    <input type="text" name="phone" required
                           value="<?= htmlspecialchars($employer['phone']) ?>">
                </div>

                <div class="form-group">
                    <label>Country *</label>
                    <input type="text" name="country" required
                           value="<?= htmlspecialchars($employer['country']) ?>">
                </div>

                <div class="form-group">
                    <label>Business Address</label>
                    <input type="text" name="business_address"
                           value="<?= htmlspecialchars($employer['business_address'] ?? '') ?>">
                </div>

                <div class="form-group">
                    <label>Industry</label>
                    <input type="text" name="industry"
                           value="<?= htmlspecialchars($employer['industry'] ?? '') ?>">
                </div>

                <div class="form-group">
                    <label>Number of Employees</label>
                    <input type="text" name="employee_size"
                           value="<?= htmlspecialchars($employer['employee_size'] ?? '') ?>">
                </div>

                <div class="form-group">
                    <label>Website</label>
                    <input type="url" name="website"
                           placeholder="https://example.com"
                           value="<?= htmlspecialchars($employer['website'] ?? '') ?>">
                </div>

                <div class="form-group full">
                    <label>Company Description</label>
                    <textarea name="description"><?= htmlspecialchars($employer['description'] ?? '') ?></textarea>
                </div>

            </div>

            <button type="submit">Save Profile Changes</button>

        </form>

        <a href="employer_dashboard.php" class="back">
            ← Back to Employer Dashboard
        </a>

    </div>

</div>

</body>
</html>
