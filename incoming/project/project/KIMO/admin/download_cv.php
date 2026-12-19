
<?php
session_start();

require_once __DIR__ . "/../config/database.php";

// ======================================
// 1. ADMIN SECURITY
// ======================================

if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

// ======================================
// 2. VALIDATE APPLICATION ID
// ======================================

$applicationId = filter_input(
    INPUT_GET,
    'application_id',
    FILTER_VALIDATE_INT
);

if (!$applicationId || $applicationId <= 0) {
    http_response_code(400);
    exit("Invalid application ID.");
}

// ======================================
// 3. GET APPLICANT CV PATH
// ======================================

$sql = "
    SELECT
        job_seekers.cv_path
    FROM applications

    INNER JOIN job_seekers
        ON applications.job_seeker_id = job_seekers.id

    WHERE applications.id = :application_id

    LIMIT 1
";

$stmt = $pdo->prepare($sql);

$stmt->execute([
    'application_id' => $applicationId
]);

$cvPath = $stmt->fetchColumn();

if (!$cvPath) {
    http_response_code(404);
    exit("No CV found for this application.");
}

// ======================================
// 4. CV STORAGE DIRECTORY
// Actual location: KIMO/uploads/CVS/
// ======================================

$uploadDirectory = realpath(
    __DIR__ . "/../uploads/CVS"
);

if ($uploadDirectory === false || !is_dir($uploadDirectory)) {
    http_response_code(404);
    exit("CV storage directory not found. Please check KIMO/uploads/CVS.");
}

// ======================================
// 5. GET SAFE FILE NAME
// ======================================

// Support both a stored filename and a stored path.
$fileName = basename(
    str_replace("\\", "/", trim($cvPath))
);

if ($fileName === '' || $fileName === '.' || $fileName === '..') {
    http_response_code(400);
    exit("Invalid CV filename.");
}

// ======================================
// 6. LOCATE CV FILE
// ======================================

$cvFile = realpath(
    $uploadDirectory . DIRECTORY_SEPARATOR . $fileName
);

// Make sure file exists and is inside CVS folder.
if (
    $cvFile === false ||
    !is_file($cvFile) ||
    strpos(
        $cvFile,
        $uploadDirectory . DIRECTORY_SEPARATOR
    ) !== 0
) {
    http_response_code(404);
    exit("CV file not found in KIMO/uploads/CVS.");
}

// ======================================
// 7. CHECK FILE EXTENSION
// ======================================

$extension = strtolower(
    pathinfo($cvFile, PATHINFO_EXTENSION)
);

$allowedExtensions = ['pdf', 'doc', 'docx'];

if (!in_array($extension, $allowedExtensions, true)) {
    http_response_code(403);
    exit("This CV file type is not allowed.");
}

// ======================================
// 8. CHECK MIME TYPE
// ======================================

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mimeType = $finfo->file($cvFile);

$allowedMimeTypes = [
    'pdf' => ['application/pdf'],

    'doc' => [
        'application/msword',
        'application/octet-stream'
    ],

    'docx' => [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
        'application/octet-stream'
    ]
];

if (
    !isset($allowedMimeTypes[$extension]) ||
    !in_array($mimeType, $allowedMimeTypes[$extension], true)
) {
    http_response_code(403);
    exit("Invalid CV file format.");
}

// ======================================
// 9. DOWNLOAD CV
// ======================================

$downloadName = "KIMO_Applicant_CV_"
    . $applicationId
    . "."
    . $extension;

if (ob_get_level()) {
    while (ob_get_level()) {
        ob_end_clean();
    }
}

header("Content-Type: " . $mimeType);

header(
    'Content-Disposition: attachment; filename="'
    . $downloadName
    . '"'
);

header("Content-Length: " . filesize($cvFile));
header("X-Content-Type-Options: nosniff");
header("Cache-Control: private, no-store");

readfile($cvFile);

exit;
