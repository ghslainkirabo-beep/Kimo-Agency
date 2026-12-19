
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    http_response_code(403);
    exit('Access denied.');
}

require_once __DIR__ . '/../../config/database.php';

$paymentId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$paymentId || $paymentId < 1) {
    http_response_code(400);
    exit('Invalid payment ID.');
}

try {
    $stmt = $pdo->prepare("
        SELECT proof_file
        FROM visa_payments
        WHERE id = :id
        LIMIT 1
    ");

    $stmt->execute([':id' => $paymentId]);
    $payment = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$payment || empty($payment['proof_file'])) {
        http_response_code(404);
        exit('Payment proof not found.');
    }

    $projectRoot = realpath(__DIR__ . '/../../');

    if (!$projectRoot) {
        http_response_code(500);
        exit('Project folder unavailable.');
    }

    $proofFolder = realpath($projectRoot . '/uploads/visa_payments');
    $proofPath = realpath($projectRoot . '/' . $payment['proof_file']);

    if (
        !$proofFolder ||
        !$proofPath ||
        strpos($proofPath, $proofFolder . DIRECTORY_SEPARATOR) !== 0 ||
        !is_file($proofPath)
    ) {
        http_response_code(404);
        exit('Payment proof file unavailable.');
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($proofPath);

    if ($mime !== 'application/pdf') {
        http_response_code(415);
        exit('Invalid PDF file.');
    }

    header('Content-Type: application/pdf');
    header('Content-Disposition: inline; filename="KIMO-Payment-Proof-' . $paymentId . '.pdf"');
    header('Content-Length: ' . filesize($proofPath));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store, no-cache, must-revalidate');

    readfile($proofPath);
    exit;

} catch (PDOException $e) {
    error_log("KIMO payment proof error: " . $e->getMessage());
    http_response_code(500);
    exit('Unable to open payment proof.');
}
