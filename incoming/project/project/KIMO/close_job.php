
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
$jobId = filter_input(INPUT_POST, 'job_id', FILTER_VALIDATE_INT);

// Accept POST requests only
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit("Method not allowed.");
}

// Verify CSRF token
if (
    !isset($_POST['csrf_token'], $_SESSION['csrf_token']) ||
    !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
) {
    exit("Invalid request. Please try again.");
}

if (!$jobId || $jobId <= 0) {
    exit("Invalid job ID.");
}

// Close only a job owned by this employer
$stmt = $pdo->prepare("
    UPDATE jobs
    SET status = 'closed'
    WHERE id = ?
      AND employer_id = ?
      AND status IN ('published', 'pending')
");

$stmt->execute([$jobId, $employerId]);

header("Location: manage_jobs.php?closed=1");
exit;
