
<?php
session_start();

require_once "config/database.php";

// Check employer login
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    header("Location: login.php");
    exit;
}

// Accept POST requests only
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: employer_applications.php");
    exit;
}

// Verify CSRF token
if (
    !isset($_POST['csrf_token'], $_SESSION['csrf_token']) ||
    !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
) {
    exit("Invalid security token. Please go back and try again.");
}

$applicationId = filter_input(INPUT_POST, 'application_id', FILTER_VALIDATE_INT);
$newStatus = $_POST['status'] ?? '';

$allowedStatuses = [
    'reviewed',
    'shortlisted',
    'rejected',
    'hired'
];

if (!$applicationId || !in_array($newStatus, $allowedStatuses, true)) {
    exit("Invalid application information.");
}

// Update only applications belonging to this employer
$sql = "UPDATE applications
        INNER JOIN jobs ON applications.job_id = jobs.id
        SET applications.status = :status
        WHERE applications.id = :application_id
        AND jobs.employer_id = :employer_id";

$stmt = $pdo->prepare($sql);

$stmt->execute([
    'status' => $newStatus,
    'application_id' => $applicationId,
    'employer_id' => $_SESSION['employer_id']
]);

header("Location: employer_applications.php?updated=1");
exit;
?>
