
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    header("Location: ../admin_login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';

function h($value) {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

function statusLabel($status) {
    return ucwords(str_replace('_', ' ', (string)$status));
}

function statusClass($status) {
    return match ($status) {
        'confirmed', 'approved', 'completed' => 'success',
        'rejected', 'cancelled' => 'danger',
        'processing' => 'processing',
        'under_review', 'documents_required',
        'awaiting_confirmation', 'pending', 'requested' => 'warning',
        'uploaded' => 'processing',
        default => 'neutral'
    };
}

function money($amount, $currency = 'RWF') {
    if ($amount === null || $amount === '') {
        return 'Not set';
    }

    return number_format((float)$amount, 0) . ' ' . h($currency);
}

$applicationId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$applicationId || $applicationId < 1) {
    exit('Invalid application ID.');
}

/* CSRF TOKENS */
foreach ([
    'visa_fee_csrf',
    'payment_verify_csrf',
    'visa_status_csrf',
    'visa_document_csrf',
    'visa_request_documents_csrf'
] as $key) {
    if (empty($_SESSION[$key])) {
        $_SESSION[$key] = bin2hex(random_bytes(32));
    }
}

$notice = '';
$noticeType = 'success';

/* LOAD APPLICATION */
$stmt = $pdo->prepare("
    SELECT va.*, c.country_name, c.country_code, c.flag
    FROM visa_applications va
    LEFT JOIN countries c ON c.id = va.country_id
    WHERE va.id = :id
    LIMIT 1
");

$stmt->execute([':id' => $applicationId]);
$application = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$application) {
    exit('Visa application not found.');
}

/* HANDLE FORM SUBMISSIONS */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    try {

        /* SAVE SERVICE FEE */
        if (isset($_POST['save_service_fee'])) {

            $token = $_POST['visa_fee_csrf'] ?? '';

            if (!hash_equals($_SESSION['visa_fee_csrf'], $token)) {
                throw new RuntimeException('Security validation failed.');
            }

            $newFee = filter_var(
                $_POST['service_fee'] ?? '',
                FILTER_VALIDATE_FLOAT
            );

            if ($newFee === false || $newFee <= 0) {
                throw new RuntimeException('Enter a valid service fee.');
            }

            $stmt = $pdo->prepare("
                UPDATE visa_applications
                SET service_fee = :fee
                WHERE id = :id
            ");

            $stmt->execute([
                ':fee' => $newFee,
                ':id' => $applicationId
            ]);

            header("Location: application_details.php?id={$applicationId}&fee_saved=1");
            exit;
        }

        /* REQUEST SUPPORTING DOCUMENTS */
        if (isset($_POST['request_supporting_documents'])) {

            $token = $_POST['visa_request_documents_csrf'] ?? '';

            if (!hash_equals($_SESSION['visa_request_documents_csrf'], $token)) {
                throw new RuntimeException('Security validation failed.');
            }

            $selectedDocuments = $_POST['document_types'] ?? [];

            if (!is_array($selectedDocuments) || empty($selectedDocuments)) {
                throw new RuntimeException('Please select at least one document.');
            }

            $selectedDocuments = array_unique(
                array_filter(
                    array_map('intval', $selectedDocuments),
                    fn($id) => $id > 0
                )
            );

            if (empty($selectedDocuments)) {
                throw new RuntimeException('Invalid document selection.');
            }

            $pdo->beginTransaction();

            try {

                $checkDocument = $pdo->prepare("
                    SELECT id
                    FROM visa_document_types
                    WHERE id = :id
                    AND status = 'active'
                    LIMIT 1
                ");

                $insertRequest = $pdo->prepare("
                    INSERT IGNORE INTO visa_application_document_requests
                    (
                        visa_application_id,
                        document_type_id,
                        request_status,
                        requested_by
                    )
                    VALUES
                    (
                        :application_id,
                        :document_type_id,
                        'requested',
                        :admin_id
                    )
                ");

                foreach ($selectedDocuments as $documentTypeId) {

                    $checkDocument->execute([
                        ':id' => $documentTypeId
                    ]);

                    if (!$checkDocument->fetchColumn()) {
                        throw new RuntimeException(
                            'One selected document is unavailable.'
                        );
                    }

                    $insertRequest->execute([
                        ':application_id' => $applicationId,
                        ':document_type_id' => $documentTypeId,
                        ':admin_id' => $_SESSION['admin_id']
                    ]);
                }

                $pdo->commit();

            } catch (Throwable $e) {

                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }

                throw $e;
            }

            header("Location: application_details.php?id={$applicationId}&documents_requested=1");
            exit;
        }

    } catch (RuntimeException $e) {

        $notice = $e->getMessage();
        $noticeType = 'danger';

    } catch (PDOException $e) {

        error_log("KIMO visa details error: " . $e->getMessage());

        $notice = 'A database error occurred. Please try again.';
        $noticeType = 'danger';
    }
}

/* LOAD PAYMENT RECORDS */
$stmt = $pdo->prepare("
    SELECT *
    FROM visa_payments
    WHERE visa_application_id = :id
    ORDER BY created_at DESC, id DESC
");

$stmt->execute([':id' => $applicationId]);
$payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* LOAD UPLOADED DOCUMENTS */
$stmt = $pdo->prepare("
    SELECT *
    FROM visa_documents
    WHERE visa_application_id = :id
    ORDER BY uploaded_at DESC, id DESC
");

$stmt->execute([':id' => $applicationId]);
$documents = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* LOAD ACTIVE DOCUMENT CATALOGUE */
$stmt = $pdo->query("
    SELECT id, document_name, category, description
    FROM visa_document_types
    WHERE status = 'active'
    ORDER BY category ASC, document_name ASC
");

$documentTypes = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* LOAD REQUESTED DOCUMENTS */
$stmt = $pdo->prepare("
    SELECT
        r.id,
        r.document_type_id,
        r.request_status,
        r.admin_note,
        r.requested_at,
        t.document_name,
        t.category
    FROM visa_application_document_requests r
    INNER JOIN visa_document_types t
        ON t.id = r.document_type_id
    WHERE r.visa_application_id = :id
    ORDER BY t.category ASC, t.document_name ASC
");

$stmt->execute([':id' => $applicationId]);
$requestedDocuments = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* LOAD VISA STATUS HISTORY */
$stmt = $pdo->prepare("
    SELECT *
    FROM visa_status_history
    WHERE visa_application_id = :id
    ORDER BY changed_at DESC, id DESC
");

$stmt->execute([':id' => $applicationId]);
$history = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* FINANCIAL CALCULATIONS */
$totalPaid = 0;
$confirmedPaid = 0;
$pendingPaid = 0;

foreach ($payments as $payment) {

    $totalPaid += (float)$payment['amount_paid'];

    if ($payment['payment_status'] === 'confirmed') {
        $confirmedPaid += (float)$payment['amount_paid'];
    } elseif ($payment['payment_status'] === 'awaiting_confirmation') {
        $pendingPaid += (float)$payment['amount_paid'];
    }
}

$serviceFee = $application['service_fee'];

$minimumPayment = $serviceFee !== null
    ? (float)$serviceFee * 0.50
    : null;

$balance = $serviceFee !== null
    ? max(0, (float)$serviceFee - $confirmedPaid)
    : null;

$paymentRequirementMet = (
    $minimumPayment !== null &&
    $confirmedPaid >= $minimumPayment
);

/* NOTIFICATIONS */
if (isset($_GET['fee_saved'])) {
    $notice = 'Service fee saved successfully.';
} elseif (isset($_GET['payment_saved'])) {
    $notice = 'Payment decision saved successfully.';
} elseif (isset($_GET['payment_already_processed'])) {
    $notice = 'This payment has already been reviewed.';
    $noticeType = 'warning';
} elseif (isset($_GET['payment_note_required'])) {
    $notice = 'A reason is required when rejecting payment.';
    $noticeType = 'danger';
} elseif (isset($_GET['payment_error'])) {
    $notice = 'Unable to process payment.';
    $noticeType = 'danger';
} elseif (isset($_GET['document_saved'])) {
    $notice = 'Document review saved successfully.';
} elseif (isset($_GET['documents_requested'])) {
    $notice = 'Supporting documents requested successfully.';
} elseif (isset($_GET['status_saved'])) {
    $notice = 'Visa status updated successfully.';
} elseif (isset($_GET['review_error'])) {
    $notice = 'Unable to save the requested change. Please try again.';
    $noticeType = 'danger';
}
?>

<style>
.visa-admin-page,
.visa-admin-page * {
    box-sizing: border-box;
}

.visa-admin-page {
    width: 100%;
    color: #344054;
    font-family: Arial, sans-serif;
}

.visa-admin-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 15px;
    margin-bottom: 22px;
}

.visa-admin-brand {
    color: #0B3B70;
    font-size: 25px;
    font-weight: 800;
    letter-spacing: 1px;
}

.visa-admin-brand span {
    color: #D4AF37;
}

.visa-admin-top h2 {
    color: #062647;
    font-size: 21px;
    margin: 5px 0;
}

.visa-admin-top p {
    color: #718096;
    font-size: 13px;
    margin: 0;
}

.visa-admin-actions {
    display: flex;
    gap: 9px;
    flex-wrap: wrap;
}

.va-btn {
    display: inline-block;
    padding: 10px 15px;
    border: 0;
    border-radius: 7px;
    text-decoration: none;
    cursor: pointer;
    font-size: 13px;
    font-weight: 700;
    text-align: center;
}

.va-primary { background: #0B3B70; color: #fff; }
.va-gold { background: #D4AF37; color: #062647; }
.va-light { background: #edf2f7; color: #243247; }
.va-success { background: #15803d; color: #fff; }
.va-danger { background: #b91c1c; color: #fff; }

.va-notice {
    padding: 13px 15px;
    border-radius: 8px;
    margin-bottom: 18px;
    font-size: 13px;
}

.va-notice.success { background: #dcfce7; color: #166534; }
.va-notice.warning { background: #fff4d6; color: #946200; }
.va-notice.danger { background: #fee2e2; color: #991b1b; }

.va-section {
    background: #fff;
    border: 1px solid #e5eaf0;
    border-radius: 11px;
    padding: 20px;
    margin-bottom: 18px;
    box-shadow: 0 3px 12px rgba(6,38,71,.035);
}

.va-section h3 {
    color: #062647;
    font-size: 16px;
    margin: 0 0 17px;
    padding-bottom: 12px;
    border-bottom: 1px solid #edf0f4;
}

.va-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0,1fr));
    gap: 19px;
}

.va-item small {
    display: block;
    color: #718096;
    font-size: 12px;
    margin-bottom: 6px;
}

.va-item strong {
    display: block;
    color: #243247;
    font-size: 14px;
    overflow-wrap: anywhere;
}

.va-badge {
    display: inline-block;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 700;
}

.va-badge.success { background:#dcfce7; color:#166534; }
.va-badge.danger { background:#fee2e2; color:#991b1b; }
.va-badge.warning { background:#fff4d6; color:#946200; }
.va-badge.processing { background:#dbeafe; color:#1e40af; }
.va-badge.neutral { background:#edf0f4; color:#475467; }

.va-summary {
    display: grid;
    grid-template-columns: repeat(4,minmax(0,1fr));
    gap: 12px;
}

.va-summary-card {
    background: #f5f8fc;
    border: 1px solid #e6edf5;
    border-radius: 9px;
    padding: 15px;
}

.va-summary-card small {
    display: block;
    color: #718096;
    font-size: 12px;
    margin-bottom: 8px;
}

.va-summary-card strong {
    color: #0B3B70;
    font-size: 16px;
    overflow-wrap: anywhere;
}

.va-fee-form {
    background: #f5f8fc;
    border: 1px solid #dce5ef;
    border-radius: 9px;
    padding: 17px;
}

.va-fee-form label,
.va-modal label {
    display: block;
    font-size: 13px;
    font-weight: 700;
    margin: 10px 0 7px;
}

.va-fee-form input,
.va-modal input,
.va-modal textarea,
.va-modal select {
    width: 100%;
    padding: 11px;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    font-family: inherit;
}

.va-table-wrap {
    width: 100%;
    overflow-x: auto;
}

.va-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;
}

.va-table th,
.va-table td {
    padding: 12px;
    border-bottom: 1px solid #edf0f4;
    text-align: left;
    font-size: 13px;
    vertical-align: middle;
}

.va-table th {
    background: #f5f8fc;
    color: #526174;
}

.va-empty {
    text-align: center !important;
    color: #718096;
    padding: 25px !important;
}

.va-note {
    color: #718096;
    font-size: 12px;
    margin-top: 7px;
    overflow-wrap: anywhere;
}

.va-document-option {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    padding: 13px;
    background: #f5f8fc;
    border: 1px solid #e3eaf2;
    border-radius: 8px;
    margin-bottom: 10px;
    cursor: pointer;
}

.va-document-option input {
    margin-top: 4px;
    width: 17px;
    height: 17px;
    flex-shrink: 0;
}

.va-document-option strong {
    color: #0B3B70;
    font-size: 13px;
}

.va-document-option small {
    display: block;
    color: #718096;
    margin-top: 5px;
    font-size: 12px;
}

.va-request-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
}

.va-modal {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: rgba(4,27,50,.78);
    align-items: center;
    justify-content: center;
    padding: 15px;
}

.va-modal:target {
    display: flex;
}

.va-modal-card {
    width: 100%;
    max-width: 560px;
    max-height: 90vh;
    overflow-y: auto;
    background: #fff;
    border-radius: 13px;
    padding: 23px;
    box-shadow: 0 15px 50px rgba(0,0,0,.25);
}

.va-modal-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #edf0f4;
    padding-bottom: 13px;
    margin-bottom: 15px;
}

.va-modal-head h3 {
    color: #062647;
    margin: 0;
}

.va-close {
    text-decoration: none;
    color: #64748b;
    font-size: 27px;
}

.va-modal-info {
    background: #f5f8fc;
    border-radius: 8px;
    padding: 13px;
    margin-bottom: 14px;
}

.va-modal-info p {
    margin: 8px 0;
    font-size: 13px;
    overflow-wrap: anywhere;
}

.va-modal textarea {
    min-height: 85px;
    resize: vertical;
}

.va-modal-actions {
    display: flex;
    gap: 9px;
    flex-wrap: wrap;
    margin-top: 14px;
}

.va-history {
    border-left: 3px solid #D4AF37;
    padding: 3px 0 17px 15px;
    margin-left: 5px;
}

.va-history strong {
    color: #0B3B70;
    font-size: 13px;
}

.va-history p {
    margin: 5px 0;
    font-size: 13px;
}

.va-history small {
    color: #718096;
}

@media(max-width:850px) {
    .va-summary {
        grid-template-columns: repeat(2,minmax(0,1fr));
    }
}

@media(max-width:600px) {
    .va-grid,
    .va-summary,
    .va-request-grid {
        grid-template-columns: 1fr;
    }

    .va-section {
        padding: 15px;
    }

    .va-modal-card {
        padding: 16px;
    }

    .va-modal-actions .va-btn {
        width: 100%;
    }
}

@media print {
    @page { size: A4 portrait; margin: 12mm; }

    body * {
        visibility: hidden !important;
    }

    .visa-admin-page,
    .visa-admin-page * {
        visibility: visible !important;
    }

    .visa-admin-page {
        position: absolute !important;
        top: 0;
        left: 0;
        width: 100%;
        color: #222 !important;
        background: #fff !important;
    }

    .visa-admin-actions,
    .va-modal,
    .va-no-print,
    .va-request-form {
        display: none !important;
    }

    .va-section {
        box-shadow: none !important;
        break-inside: avoid;
    }

    .va-table {
        min-width: 0 !important;
    }

    .va-table-wrap {
        overflow: visible !important;
    }
}
</style>

<div class="visa-admin-page">

    <div class="visa-admin-top">
        <div>
            <div class="visa-admin-brand">KIMO<span>.</span></div>
            <h2>Visa Application Review</h2>
            <p>Application: <strong><?= h($application['application_number']) ?></strong></p>
        </div>

        <div class="visa-admin-actions">
            <button type="button" class="va-btn va-primary" onclick="window.print()">
                Print / Download PDF
            </button>

            <a href="../dashboard.php" class="va-btn va-light">
                Back to Dashboard
            </a>
        </div>
    </div>

    <?php if ($notice): ?>
        <div class="va-notice <?= h($noticeType) ?>">
            <?= h($notice) ?>
        </div>
    <?php endif; ?>

    <!-- APPLICANT INFORMATION -->
    <div class="va-section">
        <h3>Applicant Information</h3>

        <div class="va-grid">

            <div class="va-item">
                <small>Full Name</small>
                <strong><?= h($application['applicant_name']) ?></strong>
            </div>

            <div class="va-item">
                <small>Email Address</small>
                <strong><?= h($application['applicant_email']) ?></strong>
            </div>

            <div class="va-item">
                <small>Phone Number</small>
                <strong><?= h($application['applicant_phone']) ?></strong>
            </div>

            <div class="va-item">
                <small>Destination Country</small>
                <strong><?= h($application['country_name'] ?? 'N/A') ?></strong>
            </div>

            <div class="va-item">
                <small>Visa Type</small>
                <strong><?= h($application['visa_type']) ?></strong>
            </div>

            <div class="va-item">
                <small>Travel Purpose</small>
                <strong><?= nl2br(h($application['travel_purpose'] ?? 'Not provided')) ?></strong>
            </div>

            <div class="va-item">
                <small>Application Date</small>
                <strong><?= h(date('d M Y, H:i', strtotime($application['created_at']))) ?></strong>
            </div>

            <div class="va-item">
                <small>Visa Processing Status</small>
                <strong>
                    <span class="va-badge <?= h(statusClass($application['application_status'])) ?>">
                        <?= h(statusLabel($application['application_status'])) ?>
                    </span>
                </strong>
            </div>

        </div>
    </div>

    <!-- VISA STATUS -->
    <div class="va-section">
        <h3>Manage Visa Processing Status</h3>

        <form method="POST" action="update_visa_status.php">

            <input type="hidden" name="application_id" value="<?= (int)$applicationId ?>">

            <input type="hidden" name="visa_status_csrf"
                   value="<?= h($_SESSION['visa_status_csrf']) ?>">

            <div class="va-grid">
                <div>
                    <label for="application_status">New Visa Status</label>

                    <select name="application_status" id="application_status" required>
                        <?php
                        $statuses = [
                            'submitted',
                            'under_review',
                            'processing',
                            'documents_required',
                            'approved',
                            'rejected',
                            'completed',
                            'cancelled'
                        ];

                        foreach ($statuses as $status):
                        ?>
                            <option value="<?= h($status) ?>"
                                <?= $application['application_status'] === $status ? 'selected' : '' ?>>
                                <?= h(statusLabel($status)) ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div>
                    <label for="status_note">Admin Note</label>
                    <input type="text" name="status_note" id="status_note"
                           placeholder="Optional status update note">
                </div>
            </div>

            <br>

            <button type="submit" class="va-btn va-gold"
                    onclick="return confirm('Update visa processing status?')">
                Update Visa Status
            </button>
        </form>

        <p class="va-note">
            Visa processing status is separate from payment status.
            The status change will be recorded in history.
        </p>
    </div>

    <!-- SERVICE FEE -->
    <div class="va-section">
        <h3>Manage Visa Service Fee</h3>

        <div class="va-fee-form">

            <p>
                <strong>Current Agreed Service Fee:</strong>
                <?= money($serviceFee, $application['currency']) ?>
            </p>

            <form method="POST" action="application_details.php?id=<?= (int)$applicationId ?>">

                <input type="hidden" name="visa_fee_csrf"
                       value="<?= h($_SESSION['visa_fee_csrf']) ?>">

                <label for="service_fee">
                    Agreed Service Fee (<?= h($application['currency']) ?>)
                </label>

                <input type="number" name="service_fee" id="service_fee"
                       min="1" step="0.01" required
                       value="<?= $serviceFee !== null ? h($serviceFee) : '' ?>"
                       placeholder="Enter agreed service fee">

                <br><br>

                <button type="submit" name="save_service_fee"
                        class="va-btn va-gold">
                    Save / Update Service Fee
                </button>

            </form>

            <p class="va-note">
                At least 50% of the agreed service fee must be confirmed
                before visa processing begins.
            </p>

        </div>
    </div>

    <!-- FINANCIAL OVERVIEW -->
    <div class="va-section">
        <h3>Financial Overview</h3>

        <div class="va-summary">

            <div class="va-summary-card">
                <small>Agreed Service Fee</small>
                <strong><?= money($serviceFee, $application['currency']) ?></strong>
            </div>

            <div class="va-summary-card">
                <small>Confirmed Payments</small>
                <strong><?= money($confirmedPaid, $application['currency']) ?></strong>
            </div>

            <div class="va-summary-card">
                <small>Remaining Balance</small>
                <strong>
                    <?= $balance !== null ? money($balance, $application['currency']) : 'Not set' ?>
                </strong>
            </div>

            <div class="va-summary-card">
                <small>Minimum Required (50%)</small>
                <strong>
                    <?= $minimumPayment !== null ? money($minimumPayment, $application['currency']) : 'Not set' ?>
                </strong>
            </div>

        </div>

        <br>

        <p>
            <strong>Payment Requirement:</strong>

            <?php if ($serviceFee === null): ?>
                <span class="va-badge neutral">Service fee not set</span>
            <?php elseif ($paymentRequirementMet): ?>
                <span class="va-badge success">Minimum payment confirmed</span>
            <?php else: ?>
                <span class="va-badge warning">Minimum payment not yet confirmed</span>
            <?php endif; ?>
        </p>

        <p class="va-note">
            Pending payments: <?= money($pendingPaid, $application['currency']) ?>.
            Only confirmed payments count toward the 50% requirement.
        </p>
    </div>

    <!-- PAYMENT RECORDS -->
    <div class="va-section">
        <h3>Payment Records</h3>

        <div class="va-table-wrap">
            <table class="va-table">

                <thead>
                    <tr>
                        <th>Amount Paid</th>
                        <th>Method</th>
                        <th>Reference</th>
                        <th>Payment Date</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (empty($payments)): ?>
                    <tr>
                        <td colspan="6" class="va-empty">
                            No payment records submitted yet.
                        </td>
                    </tr>
                <?php else: ?>

                    <?php foreach ($payments as $payment): ?>
                        <tr>

                            <td>
                                <?= money($payment['amount_paid'], $application['currency']) ?>
                            </td>

                            <td>
                                <?= h(statusLabel($payment['payment_method'])) ?>
                            </td>

                            <td>
                                <?= h($payment['transaction_reference']) ?>
                            </td>

                            <td>
                                <?= h($payment['payment_date']) ?>
                            </td>

                            <td>
                                <span class="va-badge <?= h(statusClass($payment['payment_status'])) ?>">
                                    <?= h(statusLabel($payment['payment_status'])) ?>
                                </span>
                            </td>

                            <td>
                                <?php if ($payment['payment_status'] === 'awaiting_confirmation'): ?>
                                    <a href="#payment-<?= (int)$payment['id'] ?>"
                                       class="va-btn va-primary">
                                        Review Payment
                                    </a>
                                <?php else: ?>
                                    <span class="va-note">Reviewed</span>
                                <?php endif; ?>
                            </td>

                        </tr>
                    <?php endforeach; ?>

                <?php endif; ?>

                </tbody>
            </table>
        </div>
    </div>

    <!-- REQUEST SUPPORTING DOCUMENTS -->
    <div class="va-section">

        <h3>Request Supporting Documents</h3>

        <p class="va-note">
            Select the documents this applicant must provide.
            Documents already requested will not be duplicated.
        </p>

        <?php if (empty($documentTypes)): ?>

            <p class="va-empty">
                No active supporting documents are available.
                Please add documents in Supporting Documents Management.
            </p>

        <?php else: ?>

            <form method="POST"
                  action="application_details.php?id=<?= (int)$applicationId ?>"
                  class="va-request-form">

                <input type="hidden" name="visa_request_documents_csrf"
                       value="<?= h($_SESSION['visa_request_documents_csrf']) ?>">

                <div class="va-request-grid">

                    <?php foreach ($documentTypes as $type): ?>

                        <label class="va-document-option">

                            <input type="checkbox"
                                   name="document_types[]"
                                   value="<?= (int)$type['id'] ?>">

                            <span>

                                <strong>
                                    <?= h($type['document_name']) ?>
                                </strong>

                                <small>
                                    <?= h($type['category'] ?? 'General') ?>
                                </small>

                                <?php if (!empty($type['description'])): ?>
                                    <small>
                                        <?= h($type['description']) ?>
                                    </small>
                                <?php endif; ?>

                            </span>

                        </label>

                    <?php endforeach; ?>

                </div>

                <br>

                <button type="submit"
                        name="request_supporting_documents"
                        value="1"
                        class="va-btn va-gold"
                        onclick="return confirm('Request the selected documents from this applicant?')">

                    Request Selected Documents

                </button>

            </form>

        <?php endif; ?>

        <br>

        <h3>Documents Already Requested</h3>

        <div class="va-table-wrap">

            <table class="va-table">

                <thead>
                    <tr>
                        <th>Document Name</th>
                        <th>Category</th>
                        <th>Request Status</th>
                        <th>Requested At</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (empty($requestedDocuments)): ?>

                    <tr>
                        <td colspan="4" class="va-empty">
                            No supporting documents requested yet.
                        </td>
                    </tr>

                <?php else: ?>

                    <?php foreach ($requestedDocuments as $requested): ?>

                        <tr>

                            <td><?= h($requested['document_name']) ?></td>

                            <td><?= h($requested['category'] ?? 'General') ?></td>

                            <td>
                                <span class="va-badge <?= h(statusClass($requested['request_status'])) ?>">
                                    <?= h(statusLabel($requested['request_status'])) ?>
                                </span>
                            </td>

                            <td><?= h($requested['requested_at']) ?></td>

                        </tr>

                    <?php endforeach; ?>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

    </div>

    <!-- SUBMITTED DOCUMENTS -->
    <div class="va-section">
        <h3>Submitted Documents</h3>

        <div class="va-table-wrap">

            <table class="va-table">

                <thead>
                    <tr>
                        <th>Document Type</th>
                        <th>File Name</th>
                        <th>File Size</th>
                        <th>Uploaded At</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (empty($documents)): ?>

                    <tr>
                        <td colspan="6" class="va-empty">
                            No documents uploaded yet.
                        </td>
                    </tr>

                <?php else: ?>

                    <?php foreach ($documents as $document): ?>

                        <tr>

                            <td><?= h($document['document_type']) ?></td>

                            <td><?= h($document['original_file_name']) ?></td>

                            <td>
                                <?= number_format((int)$document['file_size'] / 1024, 1) ?> KB
                            </td>

                            <td><?= h($document['uploaded_at']) ?></td>

                            <td>

                                <span class="va-badge <?= h(statusClass($document['document_status'])) ?>">
                                    <?= h(statusLabel($document['document_status'])) ?>
                                </span>

                                <?php if (!empty($document['admin_note'])): ?>
                                    <div class="va-note">
                                        <?= h($document['admin_note']) ?>
                                    </div>
                                <?php endif; ?>

                            </td>

                            <td>

                                <a class="va-btn va-primary"
                                   href="view_visa_document.php?id=<?= (int)$document['id'] ?>"
                                   target="_blank" rel="noopener">
                                    View File
                                </a>

                                <?php if ($document['document_status'] === 'pending'): ?>

                                    <a class="va-btn va-gold"
                                       href="#document-<?= (int)$document['id'] ?>">
                                        Review
                                    </a>

                                <?php endif; ?>

                            </td>

                        </tr>

                    <?php endforeach; ?>

                <?php endif; ?>

                </tbody>

            </table>

        </div>
    </div>

    <!-- VISA STATUS HISTORY -->
    <div class="va-section">

        <h3>Visa Status History</h3>

        <?php if (empty($history)): ?>

            <p class="va-note">No status history available.</p>

        <?php else: ?>

            <?php foreach ($history as $record): ?>

                <div class="va-history">

                    <strong>
                        <?= h($record['old_status']
                            ? statusLabel($record['old_status']) . ' → '
                            : 'Initial status → ') ?>

                        <?= h(statusLabel($record['new_status'])) ?>
                    </strong>

                    <?php if (!empty($record['status_note'])): ?>
                        <p><?= nl2br(h($record['status_note'])) ?></p>
                    <?php endif; ?>

                    <small>
                        <?= h($record['changed_at']) ?>
                        | <?= h(ucfirst($record['changed_by_role'])) ?>
                    </small>

                </div>

            <?php endforeach; ?>

        <?php endif; ?>

    </div>

</div>

<!-- PAYMENT REVIEW POPUPS -->
<?php foreach ($payments as $payment): ?>

    <?php if ($payment['payment_status'] === 'awaiting_confirmation'): ?>

        <div id="payment-<?= (int)$payment['id'] ?>" class="va-modal">

            <div class="va-modal-card">

                <div class="va-modal-head">
                    <h3>Payment Verification</h3>
                    <a href="#" class="va-close">&times;</a>
                </div>

                <div class="va-modal-info">

                    <p><strong>Applicant:</strong> <?= h($application['applicant_name']) ?></p>

                    <p><strong>Application:</strong> <?= h($application['application_number']) ?></p>

                    <p><strong>Amount Paid:</strong>
                        <?= money($payment['amount_paid'], $application['currency']) ?>
                    </p>

                    <p><strong>Payment Method:</strong>
                        <?= h(statusLabel($payment['payment_method'])) ?>
                    </p>

                    <p><strong>Receipt Name:</strong> <?= h($payment['receipt_name']) ?></p>

                    <p><strong>Transaction Reference:</strong>
                        <?= h($payment['transaction_reference']) ?>
                    </p>

                    <p><strong>Payment Date:</strong> <?= h($payment['payment_date']) ?></p>

                </div>

                <a class="va-btn va-primary"
                   href="view_payment_proof.php?id=<?= (int)$payment['id'] ?>"
                   target="_blank" rel="noopener">
                    View Payment Proof (PDF)
                </a>

                <form method="POST" action="verify_payment.php">

                    <input type="hidden" name="application_id"
                           value="<?= (int)$applicationId ?>">

                    <input type="hidden" name="payment_id"
                           value="<?= (int)$payment['id'] ?>">

                    <input type="hidden" name="payment_csrf"
                           value="<?= h($_SESSION['payment_verify_csrf']) ?>">

                    <label>Admin Note / Rejection Reason</label>

                    <textarea name="admin_note"
                              placeholder="A reason is required when rejecting payment."></textarea>

                    <div class="va-modal-actions">

                        <button type="submit" name="decision" value="confirm"
                                class="va-btn va-success"
                                onclick="return confirm('Confirm this payment?')">
                            Confirm Payment
                        </button>

                        <button type="submit" name="decision" value="reject"
                                class="va-btn va-danger"
                                onclick="return confirm('Reject this payment?')">
                            Reject Payment
                        </button>

                        <a href="#" class="va-btn va-light">Close</a>

                    </div>

                </form>

            </div>
        </div>

    <?php endif; ?>

<?php endforeach; ?>

<!-- DOCUMENT REVIEW POPUPS -->
<?php foreach ($documents as $document): ?>

    <?php if ($document['document_status'] === 'pending'): ?>

        <div id="document-<?= (int)$document['id'] ?>" class="va-modal">

            <div class="va-modal-card">

                <div class="va-modal-head">
                    <h3>Document Review</h3>
                    <a href="#" class="va-close">&times;</a>
                </div>

                <div class="va-modal-info">

                    <p><strong>Applicant:</strong> <?= h($application['applicant_name']) ?></p>

                    <p><strong>Document:</strong> <?= h($document['document_type']) ?></p>

                    <p><strong>File Name:</strong> <?= h($document['original_file_name']) ?></p>

                    <p><strong>Uploaded:</strong> <?= h($document['uploaded_at']) ?></p>

                </div>

                <a class="va-btn va-primary"
                   href="view_visa_document.php?id=<?= (int)$document['id'] ?>"
                   target="_blank" rel="noopener">
                    Open Document
                </a>

                <form method="POST" action="verify_document.php">

                    <input type="hidden" name="application_id"
                           value="<?= (int)$applicationId ?>">

                    <input type="hidden" name="document_id"
                           value="<?= (int)$document['id'] ?>">

                    <input type="hidden" name="document_csrf"
                           value="<?= h($_SESSION['visa_document_csrf']) ?>">

                    <label>Admin Note / Rejection Reason</label>

                    <textarea name="admin_note"
                              placeholder="Explain why the document is rejected, if applicable."></textarea>

                    <div class="va-modal-actions">

                        <button type="submit" name="decision" value="approve"
                                class="va-btn va-success"
                                onclick="return confirm('Approve this document?')">
                            Approve Document
                        </button>

                        <button type="submit" name="decision" value="reject"
                                class="va-btn va-danger"
                                onclick="return confirm('Reject this document?')">
                            Reject Document
                        </button>

                        <a href="#" class="va-btn va-light">Close</a>

                    </div>

                </form>

            </div>
        </div>

    <?php endif; ?>

<?php endforeach; ?>
