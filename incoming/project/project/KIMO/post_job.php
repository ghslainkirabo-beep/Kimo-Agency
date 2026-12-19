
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

$success = "";
$error = "";

// CSRF Token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    if (
        !isset($_POST['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
    ) {
        $error = "Invalid request. Please try again.";
    } else {

        $title = trim($_POST['job_title'] ?? '');
        $category = trim($_POST['job_category'] ?? '');
        $description = trim($_POST['job_description'] ?? '');
        $requirements = trim($_POST['requirements'] ?? '');
        $location = trim($_POST['location'] ?? '');
        $type = trim($_POST['employment_type'] ?? '');
        $salary = trim($_POST['salary'] ?? '');
        $deadline = trim($_POST['application_deadline'] ?? '');

        $allowedTypes = [
            'Full Time',
            'Part Time',
            'Contract',
            'Temporary',
            'Internship'
        ];

        if (
            $title === '' ||
            $category === '' ||
            $description === '' ||
            $location === '' ||
            !in_array($type, $allowedTypes, true)
        ) {
            $error = "Please complete all required fields.";
        } elseif (
            $deadline !== '' &&
            (
                !preg_match('/^\d{4}-\d{2}-\d{2}$/', $deadline) ||
                !DateTime::createFromFormat('!Y-m-d', $deadline) ||
                DateTime::createFromFormat('!Y-m-d', $deadline)->format('Y-m-d') !== $deadline ||
                $deadline < date('Y-m-d')
            )
        ) {
            $error = "Please enter a valid future application deadline.";
        } else {
            try {
                $stmt = $pdo->prepare("
                    INSERT INTO jobs (
                        employer_id,
                        job_title,
                        job_category,
                        job_description,
                        requirements,
                        location,
                        employment_type,
                        salary,
                        application_deadline
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");

                $stmt->execute([
                    $_SESSION['employer_id'],
                    $title,
                    $category,
                    $description,
                    $requirements,
                    $location,
                    $type,
                    $salary,
                    $deadline !== '' ? $deadline : null
                ]);

                $success = "Job submitted successfully! Waiting for Admin approval.";

            } catch (PDOException $e) {
                error_log($e->getMessage());
                $error = "Unable to submit the job. Please try again.";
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
<title>KIMO | Post a Job</title>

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
    max-width: 800px;
    margin: auto;
    background: white;
    padding: 35px;
    border-radius: 12px;
    box-shadow: 0 5px 25px rgba(0,0,0,0.07);
}

h1 {
    color: #073b78;
    margin-bottom: 10px;
}

.subtitle {
    color: #666;
    margin-bottom: 25px;
}

label {
    display: block;
    margin: 17px 0 8px;
    font-weight: bold;
}

input, select, textarea {
    width: 100%;
    padding: 12px;
    border: 1px solid #d5dce8;
    border-radius: 6px;
    font-size: 15px;
}

textarea {
    min-height: 120px;
    resize: vertical;
}

button {
    width: 100%;
    padding: 14px;
    margin-top: 25px;
    background: #073b78;
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
}

button:hover {
    background: #d6a62e;
    color: #10294b;
}

.message {
    padding: 12px;
    margin: 15px 0;
    border-radius: 6px;
}

.success {
    background: #e3f8e9;
    color: #176b32;
}

.error {
    background: #fde8e8;
    color: #a21d1d;
}

.back {
    display: inline-block;
    margin-top: 20px;
    color: #073b78;
    text-decoration: none;
    font-weight: bold;
}
</style>
</head>

<body>

<div class="container">

<h1>Post a New Job</h1>
<p class="subtitle">
Find the right people for your organization through KIMO.
</p>

<?php if ($success): ?>
    <div class="message success">
        <?= htmlspecialchars($success) ?>
    </div>
<?php endif; ?>

<?php if ($error): ?>
    <div class="message error">
        <?= htmlspecialchars($error) ?>
    </div>
<?php endif; ?>

<form method="POST" action="">

<input type="hidden" name="csrf_token"
value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">

<label>Job Title *</label>
<input type="text" name="job_title" required>

<label>Job Category *</label>
<input type="text" name="job_category"
placeholder="e.g. Information Technology" required>

<label>Job Description *</label>
<textarea name="job_description" required></textarea>

<label>Job Requirements</label>
<textarea name="requirements"></textarea>

<label>Job Location *</label>
<input type="text" name="location"
placeholder="e.g. Kigali, Rwanda" required>

<label>Employment Type *</label>
<select name="employment_type" required>
    <option value="">Select Employment Type</option>
    <option value="Full Time">Full Time</option>
    <option value="Part Time">Part Time</option>
    <option value="Contract">Contract</option>
    <option value="Temporary">Temporary</option>
    <option value="Internship">Internship</option>
</select>

<label>Salary</label>
<input type="text" name="salary"
placeholder="e.g. Negotiable">

<label>Application Deadline</label>
<input type="date" name="application_deadline"
min="<?= date('Y-m-d') ?>">

<button type="submit">Submit Job for Approval</button>

</form>

<a class="back" href="employer_dashboard.php">
← Back to Employer Dashboard
</a>

</div>

</body>
</html>
