
<?php
session_start();

require_once "config/database.php";

if (
    !isset($_SESSION['jobseeker_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'jobseeker'
) {
    header("Location: login.php");
    exit;
}

$jobSeekerId = (int) $_SESSION['jobseeker_id'];
$jobId = filter_input(INPUT_GET, 'job_id', FILTER_VALIDATE_INT);

if (!$jobId) {
    exit("Invalid job selected.");
}

// Get published job
$stmt = $pdo->prepare("
    SELECT id, job_title, job_category, location,
           employment_type, salary
    FROM jobs
    WHERE id = ? AND status = 'published'
");
$stmt->execute([$jobId]);
$job = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$job) {
    exit("This job is not available.");
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$error = "";
$success = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    if (
        !isset($_POST['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
    ) {
        $error = "Invalid request. Please try again.";
    } else {

        $coverLetter = trim($_POST['cover_letter'] ?? '');

        if ($coverLetter === '') {
            $error = "Please write your cover letter.";
        } elseif (strlen($coverLetter) > 10000) {
            $error = "Your cover letter is too long.";
        } else {

            try {
                $stmt = $pdo->prepare("
                    INSERT INTO applications (
                        job_id,
                        job_seeker_id,
                        cover_letter
                    ) VALUES (?, ?, ?)
                ");

                $stmt->execute([
                    $jobId,
                    $jobSeekerId,
                    $coverLetter
                ]);

                $success = "Your application has been submitted successfully!";

            } catch (PDOException $e) {

                if ($e->getCode() === '23000') {
                    $error = "You have already applied for this job.";
                } else {
                    error_log($e->getMessage());
                    $error = "Unable to submit your application. Please try again.";
                }
            }
        }
    }
}

function e($value) {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Apply for Job</title>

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
    max-width: 750px;
    margin: auto;
    background: white;
    padding: 35px;
    border-radius: 12px;
    box-shadow: 0 5px 25px rgba(0,0,0,0.07);
}

h1 {
    color: #073b78;
    margin-bottom: 12px;
}

.job-info {
    background: #eef3fa;
    padding: 20px;
    border-radius: 8px;
    margin: 20px 0;
    line-height: 1.9;
}

label {
    display: block;
    font-weight: bold;
    margin: 20px 0 8px;
}

textarea {
    width: 100%;
    min-height: 180px;
    padding: 14px;
    border: 1px solid #d5dce8;
    border-radius: 6px;
    font-size: 15px;
    resize: vertical;
}

button {
    width: 100%;
    padding: 14px;
    margin-top: 20px;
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
    padding: 13px;
    border-radius: 6px;
    margin: 15px 0;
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

    <h1>Apply for Job</h1>

    <p>Submit your application through KIMO.</p>

    <div class="job-info">
        <h2><?= e($job['job_title']) ?></h2>
        <p><strong>Category:</strong> <?= e($job['job_category']) ?></p>
        <p><strong>Location:</strong> <?= e($job['location']) ?></p>
        <p><strong>Employment:</strong> <?= e($job['employment_type']) ?></p>
        <p><strong>Salary:</strong> <?= e($job['salary'] ?: 'Negotiable') ?></p>
    </div>

    <?php if ($success): ?>

        <div class="message success">
            <?= e($success) ?>
        </div>

        <a class="back" href="view_jobs.php">
            ← Back to Available Jobs
        </a>

    <?php else: ?>

        <?php if ($error): ?>
            <div class="message error"><?= e($error) ?></div>
        <?php endif; ?>

        <form method="POST">

            <input type="hidden" name="csrf_token"
                value="<?= e($_SESSION['csrf_token']) ?>">

            <label>Cover Letter *</label>

            <textarea
                name="cover_letter"
                placeholder="Introduce yourself and explain why you are suitable for this job..."
                required
            ></textarea>

            <button type="submit">
                Submit Application
            </button>

        </form>

        <a class="back" href="view_jobs.php">
            ← Back to Available Jobs
        </a>

    <?php endif; ?>

</div>

</body>
</html>
