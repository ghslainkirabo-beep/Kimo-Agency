
<?php
session_start();

require_once "config/database.php";

// Only logged-in employers can download CVs
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    http_response_code(403);
    exit("Access denied.");
}

$employerId = (int) $_SESSION['employer_id'];
$applicationId = filter_input(INPUT_GET, 'application_id', FILTER_VALIDATE_INT);

if (!$applicationId || $applicationId <= 0) {
    http_response_code(400);
    exit("Invalid application.");
}

// Verify that this application belongs to a job owned by this employer
$sql = "SELECT job_seekers.cv_path
        FROM applications
        INNER JOIN jobs
            ON applications.job_id = jobs.id
        INNER JOIN job_seekers
            ON applications.job_seeker_id = job_seekers.id
        WHERE applications.id = :application_id
          AND jobs.employer_id = :employer_id
        LIMIT 1";

$stmt = $pdo->prepare($sql);
$stmt->execute([
    'application_id' => $applicationId,
    'employer_id' => $employerId
]);

$application = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$application || empty($application['cv_path'])) {
    http_response_code(404);
    exit("CV not found.");
}

// Resolve the CV directory and requested file safely
$cvDirectory = realpath(__DIR__ . "/uploads/cvs");

if ($cvDirectory === false) {
    http_response_code(404);
    exit("CV directory not found.");
}

$storedPath = str_replace('\\', '/', $application['cv_path']);
$fileName = basename($storedPath);
$filePath = realpath($cvDirectory . DIRECTORY_SEPARATOR . $fileName);

// Prevent path traversal and access outside the CV directory
if (
    $filePath === false ||
    !is_file($filePath) ||
    !str_starts_with($filePath, $cvDirectory . DIRECTORY_SEPARATOR)
) {
    http_response_code(404);
    exit("CV file not found.");
}

$extension = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));

$allowedTypes = [
    'pdf' => 'application/pdf',
    'doc' => 'application/msword',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

if (!isset($allowedTypes[$extension])) {
    http_response_code(415);
    exit("Unsupported CV format.");
}

// Send the file as a download
header('Content-Type: ' . $allowedTypes[$extension]);
header('Content-Length: ' . filesize($filePath));
header('Content-Disposition: attachment; filename="Applicant_CV.' . $extension . '"');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');

readfile($filePath);
exit;
