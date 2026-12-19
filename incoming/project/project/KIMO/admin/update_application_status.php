
<?php
session_start();

require_once "../config/database.php";

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

// Accept POST requests only
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit("Invalid request method.");
}

// Check CSRF token
$submittedToken = $_POST['csrf_token'] ?? '';
$sessionToken = $_SESSION['csrf_token'] ?? '';

if (
    empty($submittedToken) ||
    empty($sessionToken) ||
    !hash_equals($sessionToken, $submittedToken)
) {
    http_response_code(403);
    exit("Security verification failed. Please refresh the page.");
}

// Get submitted values
$applicationId = filter_input(
    INPUT_POST,
    'application_id',
    FILTER_VALIDATE_INT
);

$newStatus = trim($_POST['status'] ?? '');

$allowedStatuses = [
    'pending',
    'reviewed',
    'shortlisted',
    'rejected',
    'hired'
];

// Validate application ID
if (!$applicationId || $applicationId < 1) {
    http_response_code(400);
    exit("Invalid application ID.");
}

// Validate status
if (!in_array($newStatus, $allowedStatuses, true)) {
    http_response_code(400);
    exit("Invalid application status.");
}

try {

    // Check whether application exists
    $checkStmt = $pdo->prepare("
        SELECT id
        FROM applications
        WHERE id = :application_id
        LIMIT 1
    ");

    $checkStmt->execute([
        'application_id' => $applicationId
    ]);

    if (!$checkStmt->fetchColumn()) {
        http_response_code(404);
        exit("Application not found.");
    }

    // Update application status
    $updateStmt = $pdo->prepare("
        UPDATE applications
        SET status = :status
        WHERE id = :application_id
    ");

    $updateStmt->execute([
        'status' => $newStatus,
        'application_id' => $applicationId
    ]);

// Return success response
header('Content-Type: application/json');

echo json_encode([
    'success' => true,
    'message' => 'Application status updated successfully!',
    'application_id' => $applicationId,
    'status' => $newStatus
]);

exit;

} catch (PDOException $e) {

    error_log("Application status update error: " . $e->getMessage());

    http_response_code(500);

    header('Content-Type: application/json');

    echo json_encode([
        'success' => false,
        'message' => 'A database error occurred. Please try again.'
    ]);

    exit;
}
