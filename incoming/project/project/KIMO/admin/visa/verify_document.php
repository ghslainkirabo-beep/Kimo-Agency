
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    header("Location: ../admin_login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';

function returnToDetails($id, $result) {
    header(
        "Location: application_details.php?id=" .
        (int)$id . "&" . $result . "=1"
    );
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method not allowed.');
}

$applicationId = filter_input(
    INPUT_POST,
    'application_id',
    FILTER_VALIDATE_INT
);

$documentId = filter_input(
    INPUT_POST,
    'document_id',
    FILTER_VALIDATE_INT
);

$decision = $_POST['decision'] ?? '';
$adminNote = trim($_POST['admin_note'] ?? '');
$token = $_POST['document_csrf'] ?? '';

if (!$applicationId || !$documentId) {
    exit('Invalid application or document ID.');
}

if (
    empty($_SESSION['visa_document_csrf']) ||
    !hash_equals($_SESSION['visa_document_csrf'], $token)
) {
    returnToDetails($applicationId, 'review_error');
}

if (!in_array($decision, ['approve', 'reject'], true)) {
    returnToDetails($applicationId, 'review_error');
}

if ($decision === 'reject' && $adminNote === '') {
    returnToDetails($applicationId, 'review_error');
}

try {

    $pdo->beginTransaction();

    /*
     * 1. GET THE EXACT DOCUMENT SELECTED BY ADMIN
     */
    $stmt = $pdo->prepare("
        SELECT id, document_type, document_status
        FROM visa_documents
        WHERE id = :document_id
          AND visa_application_id = :application_id
        FOR UPDATE
    ");

    $stmt->execute([
        ':document_id' => $documentId,
        ':application_id' => $applicationId
    ]);

    $document = $stmt->fetch(PDO::FETCH_ASSOC);

    if (
        !$document ||
        $document['document_status'] !== 'pending'
    ) {
        $pdo->rollBack();
        returnToDetails($applicationId, 'review_error');
    }

    $newStatus = (
        $decision === 'approve'
    ) ? 'approved' : 'rejected';

    /*
     * 2. UPDATE THE EXACT UPLOADED DOCUMENT
     */
    $updateDocument = $pdo->prepare("
        UPDATE visa_documents
        SET
            document_status = :status,
            admin_id = :admin_id,
            admin_note = :admin_note,
            reviewed_at = NOW()
        WHERE id = :document_id
          AND visa_application_id = :application_id
          AND document_status = 'pending'
    ");

    $updateDocument->execute([
        ':status' => $newStatus,
        ':admin_id' => (int)$_SESSION['admin_id'],
        ':admin_note' => $adminNote !== '' ? $adminNote : null,
        ':document_id' => $documentId,
        ':application_id' => $applicationId
    ]);

    if ($updateDocument->rowCount() !== 1) {
        $pdo->rollBack();
        returnToDetails($applicationId, 'review_error');
    }

    /*
     * 3. UPDATE THE MATCHING DOCUMENT REQUEST
     * This keeps the request status synchronized
     * with the document reviewed by the administrator.
     */
    $updateRequest = $pdo->prepare("
        UPDATE visa_application_document_requests r
        INNER JOIN visa_document_types t
            ON t.id = r.document_type_id
        SET
            r.request_status = :request_status,
            r.admin_note = :request_note
        WHERE r.visa_application_id = :application_id
          AND t.document_name = :document_type
    ");

    $updateRequest->execute([
        ':request_status' => $newStatus,
        ':request_note' => $adminNote !== '' ? $adminNote : null,
        ':application_id' => $applicationId,
        ':document_type' => $document['document_type']
    ]);

    /*
     * 4. SAVE BOTH CHANGES
     */
    $pdo->commit();

    returnToDetails($applicationId, 'document_saved');

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "KIMO document review error: " . $e->getMessage()
    );

    returnToDetails($applicationId, 'review_error');
}
