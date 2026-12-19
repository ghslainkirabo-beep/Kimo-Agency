
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    header("Location: ../admin_login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';

$applicationId = filter_input(INPUT_POST, 'application_id', FILTER_VALIDATE_INT);
$newStatus = $_POST['application_status'] ?? '';
$statusNote = trim($_POST['status_note'] ?? '');
$token = $_POST['visa_status_csrf'] ?? '';

function backToApplication($id, $result) {
    header(
        "Location: application_details.php?id=" .
        (int)$id . "&" . $result . "=1"
    );
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !$applicationId) {
    http_response_code(400);
    exit('Invalid request.');
}

if (
    empty($_SESSION['visa_status_csrf']) ||
    !hash_equals($_SESSION['visa_status_csrf'], $token)
) {
    backToApplication($applicationId, 'review_error');
}

$allowedStatuses = [
    'submitted',
    'under_review',
    'processing',
    'documents_required',
    'approved',
    'rejected',
    'completed',
    'cancelled'
];

if (!in_array($newStatus, $allowedStatuses, true)) {
    backToApplication($applicationId, 'review_error');
}

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare("
        SELECT application_status
        FROM visa_applications
        WHERE id = :id
        FOR UPDATE
    ");

    $stmt->execute([':id' => $applicationId]);
    $application = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$application) {
        $pdo->rollBack();
        exit('Application not found.');
    }

    $oldStatus = $application['application_status'];

    if ($oldStatus !== $newStatus) {
        $update = $pdo->prepare("
            UPDATE visa_applications
            SET application_status = :status
            WHERE id = :id
        ");

        $update->execute([
            ':status' => $newStatus,
            ':id' => $applicationId
        ]);

        $history = $pdo->prepare("
            INSERT INTO visa_status_history
            (
                visa_application_id,
                old_status,
                new_status,
                status_note,
                changed_by,
                changed_by_role
            )
            VALUES
            (
                :application_id,
                :old_status,
                :new_status,
                :status_note,
                :admin_id,
                'admin'
            )
        ");

        $history->execute([
            ':application_id' => $applicationId,
            ':old_status' => $oldStatus,
            ':new_status' => $newStatus,
            ':status_note' => $statusNote !== '' ? $statusNote : null,
            ':admin_id' => (int)$_SESSION['admin_id']
        ]);
    }

    $pdo->commit();
    backToApplication($applicationId, 'status_saved');

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("KIMO visa status update error: " . $e->getMessage());
    backToApplication($applicationId, 'review_error');
}
