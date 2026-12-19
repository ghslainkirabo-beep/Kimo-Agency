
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
$jobId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$jobId || $jobId <= 0) {
    exit("Invalid job ID.");
}

// Get only this employer's job
$stmt = $pdo->prepare("
    SELECT *
    FROM jobs
    WHERE id = ? AND employer_id = ?
    LIMIT 1
");
$stmt->execute([$jobId, $employerId]);
$job = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$job) {
    http_response_code(404);
    exit("Job not found.");
}

$error = "";

// Create CSRF token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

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
        $employmentType = $_POST['employment_type'] ?? '';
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
            !in_array($employmentType, $allowedTypes, true)
        ) {
            $error = "Please fill in all required fields correctly.";
        } elseif (
            $deadline !== '' &&
            !DateTime::createFromFormat('Y-m-d', $deadline)
        ) {
            $error = "Please enter a valid application deadline.";
        } else {

            $update = $pdo->prepare("
                UPDATE jobs
                SET job_title = ?,
                    job_category = ?,
                    job_description = ?,
                    requirements = ?,
                    location = ?,
                    employment_type = ?,
                    salary = ?,
                    application_deadline = ?
                WHERE id = ? AND employer_id = ?
            ");

            $update->execute([
                $title,
                $category,
                $description,
                $requirements,
                $location,
                $employmentType,
                $salary,
                $deadline !== '' ? $deadline : null,
                $jobId,
                $employerId
            ]);

            header("Location: manage_jobs.php?updated=1");
            exit;
        }

        // Preserve entered values if validation fails
        $job['job_title'] = $title;
        $job['job_category'] = $category;
        $job['job_description'] = $description;
        $job['requirements'] = $requirements;
        $job['location'] = $location;
        $job['employment_type'] = $employmentType;
        $job['salary'] = $salary;
        $job['application_deadline'] = $deadline;
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>KIMO | Edit Job</title>

<style>
* {
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fc;
    padding: 30px 15px;
    color: #172b4d;
}

.container {
    max-width: 750px;
    margin: auto;
    background: white;
    padding: 30px;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0,0,0,0.06);
}

h1 {
    color: #073b78;
    margin-bottom: 10px;
}

.subtitle {
    color: #667085;
    margin-bottom: 25px;
}

.form-group {
    margin-bottom: 18px;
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

button {
    background: #073b78;
    color: white;
    border: none;
    padding: 13px 22px;
    border-radius: 6px;
    font-weight: bold;
    cursor: pointer;
}

button:hover {
    background: #d6a62e;
    color: #10294b;
}

.back {
    display: inline-block;
    margin-top: 20px;
    color: #073b78;
    text-decoration: none;
    font-weight: bold;
}

.error {
    background: #f8d7da;
    color: #721c24;
    padding: 12px;
    border-radius: 6px;
    margin-bottom: 18px;
}
</style>
</head>

<body>

<div class="container">

    <h1>Edit Job Vacancy</h1>
    <p class="subtitle">Update the information about your job vacancy.</p>

    <?php if ($error): ?>
        <div class="error">
            <?= htmlspecialchars($error) ?>
        </div>
    <?php endif; ?>

    <form method="POST">

        <input type="hidden" name="csrf_token"
               value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">

        <div class="form-group">
            <label>Job Title *</label>
            <input type="text" name="job_title" required
                   value="<?= htmlspecialchars($job['job_title']) ?>">
        </div>

        <div class="form-group">
            <label>Job Category *</label>
            <input type="text" name="job_category" required
                   value="<?= htmlspecialchars($job['job_category']) ?>">
        </div>

        <div class="form-group">
            <label>Job Description *</label>
            <textarea name="job_description" required><?= htmlspecialchars($job['job_description']) ?></textarea>
        </div>

        <div class="form-group">
            <label>Requirements</label>
            <textarea name="requirements"><?= htmlspecialchars($job['requirements'] ?? '') ?></textarea>
        </div>

        <div class="form-group">
            <label>Location *</label>
            <input type="text" name="location" required
                   value="<?= htmlspecialchars($job['location']) ?>">
        </div>

        <div class="form-group">
            <label>Employment Type *</label>
            <select name="employment_type" required>
                <?php foreach (
                    ['Full Time', 'Part Time', 'Contract', 'Temporary', 'Internship']
                    as $type
                ): ?>
                    <option value="<?= htmlspecialchars($type) ?>"
                        <?= $job['employment_type'] === $type ? 'selected' : '' ?>>
                        <?= htmlspecialchars($type) ?>
                    </option>
                <?php endforeach; ?>
            </select>
        </div>

        <div class="form-group">
            <label>Salary</label>
            <input type="text" name="salary"
                   value="<?= htmlspecialchars($job['salary'] ?? '') ?>">
        </div>

        <div class="form-group">
            <label>Application Deadline</label>
            <input type="date" name="application_deadline"
                   value="<?= htmlspecialchars($job['application_deadline'] ?? '') ?>">
        </div>

        <button type="submit">Save Changes</button>

    </form>

    <a href="manage_jobs.php" class="back">
        ← Back to Manage Jobs
    </a>

</div>

</body>
</html>
