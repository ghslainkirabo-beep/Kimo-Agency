
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    header("Location: ../admin_login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';

function returnToDetails($applicationId, $message) {
    header(
        "Location: application_details.php?id=" .
        (int)$applicationId . "&payment_" . $message . "=1"
    );
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method not allowed.');
}

$applicationId = filter_input(INPUT_POST, 'application_id', FILTER_VALIDATE_INT);
$paymentId = filter_input(INPUT_POST, 'payment_id', FILTER_VALIDATE_INT);
$decision = $_POST['decision'] ?? '';
$adminNote = trim($_POST['admin_note'] ?? '');
$token = $_POST['payment_csrf'] ?? '';

if (!$applicationId || !$paymentId) {
    exit('Invalid application or payment ID.');
}

if (
    empty($_SESSION['payment_verify_csrf']) ||
    !hash_equals($_SESSION['payment_verify_csrf'], $token)
) {
    returnToDetails($applicationId, 'error');
}

if (!in_array($decision, ['confirm', 'reject'], true)) {
    returnToDetails($applicationId, 'error');
}

if ($decision === 'reject' && $adminNote === '') {
    returnToDetails($applicationId, 'note_required');
}

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare("
        SELECT id, visa_application_id, payment_status
        FROM visa_payments
        WHERE id = :payment_id
          AND visa_application_id = :application_id
        FOR UPDATE
    ");

    $stmt->execute([
        ':payment_id' => $paymentId,
        ':application_id' => $applicationId
    ]);

    $payment = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$payment) {
        $pdo->rollBack();
        returnToDetails($applicationId, 'error');
    }

    if ($payment['payment_status'] !== 'awaiting_confirmation') {
        $pdo->rollBack();
        returnToDetails($applicationId, 'already_processed');
    }

    $newStatus = $decision === 'confirm' ? 'confirmed' : 'rejected';

    $update = $pdo->prepare("
        UPDATE visa_payments
        SET payment_status = :status,
            admin_id = :admin_id,
            admin_note = :admin_note,
            verified_at = NOW()
        WHERE id = :payment_id
          AND visa_application_id = :application_id
          AND payment_status = 'awaiting_confirmation'
    ");

    $update->execute([
        ':status' => $newStatus,
        ':admin_id' => (int)$_SESSION['admin_id'],
        ':admin_note' => $adminNote !== '' ? $adminNote : null,
        ':payment_id' => $paymentId,
        ':application_id' => $applicationId
    ]);

    if ($update->rowCount() !== 1) {
        $pdo->rollBack();
        returnToDetails($applicationId, 'already_processed');
    }

    $pdo->commit();

    returnToDetails($applicationId, 'saved');

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("KIMO payment verification error: " . $e->getMessage());
    returnToDetails($applicationId, 'error');
}
