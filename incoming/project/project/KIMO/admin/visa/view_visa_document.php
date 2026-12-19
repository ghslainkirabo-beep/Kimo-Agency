
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    http_response_code(403);
    exit('Access denied.');
}

require_once __DIR__ . '/../../config/database.php';

$documentId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$documentId || $documentId < 1) {
    http_response_code(400);
    exit('Invalid document ID.');
}

try {
    $stmt = $pdo->prepare("
        SELECT file_path, original_file_name
        FROM visa_documents
        WHERE id = :id
        LIMIT 1
    ");

    $stmt->execute([':id' => $documentId]);
    $document = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$document || empty($document['file_path'])) {
        http_response_code(404);
        exit('Document not found.');
    }

    $projectRoot = realpath(__DIR__ . '/../../');

    if (!$projectRoot) {
        http_response_code(500);
        exit('Project folder unavailable.');
    }

    $uploadsFolder = realpath($projectRoot . '/uploads');
    $filePath = realpath($projectRoot . '/' . $document['file_path']);

    if (
        !$uploadsFolder ||
        !$filePath ||
        strpos($filePath, $uploadsFolder . DIRECTORY_SEPARATOR) !== 0 ||
        !is_file($filePath)
    ) {
        http_response_code(404);
        exit('Document file unavailable.');
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($filePath);

    $allowed = [
        'application/pdf',
        'image/jpeg',
        'image/png'
    ];

    if (!in_array($mime, $allowed, true)) {
        http_response_code(415);
        exit('This document format is not supported for preview.');
    }

    $extension = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));

    $safeExtensions = ['pdf', 'jpg', 'jpeg', 'png'];

    if (!in_array($extension, $safeExtensions, true)) {
        http_response_code(415);
        exit('Invalid document extension.');
    }

    header('Content-Type: ' . $mime);
    header('Content-Disposition: inline; filename="KIMO-Document-' . $documentId . '.' . $extension . '"');
    header('Content-Length: ' . filesize($filePath));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store, no-cache, must-revalidate');

    readfile($filePath);
    exit;

} catch (PDOException $e) {
    error_log("KIMO document view error: " . $e->getMessage());
    http_response_code(500);
    exit('Unable to open document.');
}
