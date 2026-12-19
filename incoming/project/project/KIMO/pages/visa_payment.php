
<?php
session_start();

require_once __DIR__ . '/../config/database.php';

/* =====================================================
   KIMO VISA ASSISTANCE - CLIENT APPLICATION & PAYMENT
   ===================================================== */

function h($value) {
    return htmlspecialchars((string)($value ?? ''), ENT_QUOTES, 'UTF-8');
}

function money($amount, $currency = 'RWF') {
    return number_format((float)$amount, 2) . ' ' . h($currency);
}

function statusLabel($status) {
    return ucwords(str_replace('_', ' ', (string)$status));
}

function statusClass($status) {
    $classes = [
        'submitted' => 'info',
        'under_review' => 'warning',
        'processing' => 'primary',
        'documents_required' => 'warning',
        'approved' => 'success',
        'completed' => 'success',
        'rejected' => 'danger',
        'cancelled' => 'danger',
        'pending' => 'warning',
        'requested' => 'warning',
        'uploaded' => 'primary',
        'awaiting_confirmation' => 'warning',
        'confirmed' => 'success'
    ];

    return $classes[strtolower((string)$status)] ?? 'secondary';
}

/* CSRF TOKEN */
if (empty($_SESSION['visa_payment_csrf'])) {
    $_SESSION['visa_payment_csrf'] = bin2hex(random_bytes(32));
}

$csrfToken = $_SESSION['visa_payment_csrf'];

$errors = [];
$success = '';

$application = null;
$payments = [];
$documents = [];
$requestedDocuments = [];
$statusHistory = [];

$confirmedPaid = 0;
$pendingPaid = 0;
$outstandingBalance = 0;
$minimumPayment = 0;
$paymentEligible = false;

$applicationNumber = '';
$applicantEmail = '';

/* =====================================================
   FIND APPLICATION
   ===================================================== */

function findVisaApplication($pdo, $number, $email) {

    $sql = "
        SELECT va.*, c.country_name
        FROM visa_applications va
        LEFT JOIN countries c ON c.id = va.country_id
        WHERE va.application_number = :application_number
          AND LOWER(va.applicant_email) = LOWER(:email)
        LIMIT 1
    ";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ':application_number' => trim($number),
        ':email' => trim($email)
    ]);

    return $stmt->fetch(PDO::FETCH_ASSOC);
}

/* =====================================================
   HANDLE FORM SUBMISSION
   ===================================================== */

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $submittedToken = $_POST['csrf_token'] ?? '';

    if (!hash_equals($csrfToken, $submittedToken)) {

        $errors[] = "Your session has expired. Please refresh the page and try again.";

    } else {

        $action = $_POST['action'] ?? '';

        $applicationNumber = trim($_POST['application_number'] ?? '');
        $applicantEmail = trim($_POST['applicant_email'] ?? '');

        /* FIND APPLICATION */

        if ($action === 'lookup') {

            if ($applicationNumber === '' || $applicantEmail === '') {

                $errors[] = "Please enter your Application Number and Email Address.";

            } elseif (!filter_var($applicantEmail, FILTER_VALIDATE_EMAIL)) {

                $errors[] = "Please enter a valid email address.";

            } else {

                $application = findVisaApplication(
                    $pdo,
                    $applicationNumber,
                    $applicantEmail
                );

                if (!$application) {
                    $errors[] = "No application was found. Please check your Application Number and Email Address.";
                }
            }
        }

        /* =================================================
           SUBMIT PAYMENT PROOF
           ================================================= */

        if ($action === 'submit_payment') {

            $application = findVisaApplication(
                $pdo,
                $applicationNumber,
                $applicantEmail
            );

            if (!$application) {

                $errors[] = "Application not found. Please check your details.";

            } else {

                $paymentMethod = $_POST['payment_method'] ?? '';
                $amountPaid = (float)($_POST['amount_paid'] ?? 0);
                $receiptName = trim($_POST['receipt_name'] ?? '');
                $transactionReference = trim($_POST['transaction_reference'] ?? '');
                $paymentDate = $_POST['payment_date'] ?? '';

                $allowedMethods = [
                    'mtn_momo',
                    'airtel_money',
                    'bank',
                    'other'
                ];

                if (!in_array($paymentMethod, $allowedMethods, true)) {
                    $errors[] = "Please select a valid payment method.";
                }

                if ($amountPaid <= 0) {
                    $errors[] = "Please enter a valid payment amount.";
                }

                if ($receiptName === '') {
                    $errors[] = "Please enter the name used to make the payment.";
                }

                if ($transactionReference === '') {
                    $errors[] = "Please enter the transaction reference.";
                }

                if ($paymentDate === '' || strtotime($paymentDate) === false) {
                    $errors[] = "Please select a valid payment date.";
                }

                $paidStmt = $pdo->prepare("
                    SELECT COALESCE(SUM(amount_paid), 0)
                    FROM visa_payments
                    WHERE visa_application_id = :id
                      AND payment_status = 'confirmed'
                ");

                $paidStmt->execute([
                    ':id' => $application['id']
                ]);

                $alreadyPaid = (float)$paidStmt->fetchColumn();

                $serviceFee = (float)($application['service_fee'] ?? 0);
                $remainingBalance = max(0, $serviceFee - $alreadyPaid);

                if ($serviceFee <= 0) {

                    $errors[] = "Your service fee has not yet been set by KIMO. Please contact KIMO Support.";

                } elseif ($amountPaid > $remainingBalance) {

                    $errors[] = "The payment amount cannot exceed the outstanding balance of " .
                        money($remainingBalance, $application['currency']);
                }

                /* Validate PDF proof */

                if (
                    !isset($_FILES['payment_proof']) ||
                    $_FILES['payment_proof']['error'] !== UPLOAD_ERR_OK
                ) {

                    $errors[] = "Please upload your payment proof in PDF format.";

                } else {

                    $file = $_FILES['payment_proof'];

                    if ($file['size'] > 5 * 1024 * 1024) {
                        $errors[] = "Payment proof must not exceed 5MB.";
                    }

                    $extension = strtolower(
                        pathinfo($file['name'], PATHINFO_EXTENSION)
                    );

                    $finfo = new finfo(FILEINFO_MIME_TYPE);
                    $mimeType = $finfo->file($file['tmp_name']);

                    if (
                        $extension !== 'pdf' ||
                        $mimeType !== 'application/pdf'
                    ) {
                        $errors[] = "Only genuine PDF files are accepted.";
                    }
                }

                if (empty($errors)) {

                    $uploadDirectory = __DIR__ . '/../uploads/visa_payments/';

                    if (
                        !is_dir($uploadDirectory) &&
                        !mkdir($uploadDirectory, 0755, true)
                    ) {

                        $errors[] = "Unable to prepare the payment upload folder.";

                    } else {

                        $storedFileName = bin2hex(random_bytes(24)) . '.pdf';
                        $destination = $uploadDirectory . $storedFileName;
                        $relativePath = 'uploads/visa_payments/' . $storedFileName;

                        if (!move_uploaded_file(
                            $_FILES['payment_proof']['tmp_name'],
                            $destination
                        )) {

                            $errors[] = "Unable to upload your payment proof.";

                        } else {

                            try {

                                $pdo->beginTransaction();

                                $insertPayment = $pdo->prepare("
                                    INSERT INTO visa_payments (
                                        visa_application_id,
                                        amount_due,
                                        amount_paid,
                                        payment_method,
                                        receipt_name,
                                        transaction_reference,
                                        payment_date,
                                        proof_file,
                                        payment_status
                                    ) VALUES (
                                        :application_id,
                                        :amount_due,
                                        :amount_paid,
                                        :payment_method,
                                        :receipt_name,
                                        :transaction_reference,
                                        :payment_date,
                                        :proof_file,
                                        'awaiting_confirmation'
                                    )
                                ");

                                $insertPayment->execute([
                                    ':application_id' => $application['id'],
                                    ':amount_due' => $remainingBalance,
                                    ':amount_paid' => $amountPaid,
                                    ':payment_method' => $paymentMethod,
                                    ':receipt_name' => $receiptName,
                                    ':transaction_reference' => $transactionReference,
                                    ':payment_date' => $paymentDate,
                                    ':proof_file' => $relativePath
                                ]);

                                $pdo->commit();

                                $success = "Your payment proof has been submitted successfully. KIMO will verify your payment.";

                            } catch (Throwable $e) {

                                if ($pdo->inTransaction()) {
                                    $pdo->rollBack();
                                }

                                if (file_exists($destination)) {
                                    unlink($destination);
                                }

                                error_log($e->getMessage());

                                $errors[] = "Something went wrong while saving your payment. Please try again.";
                            }
                        }
                    }
                }
            }
        }

        /* =================================================
           UPLOAD OR REPLACE REQUESTED SUPPORTING DOCUMENT
           ================================================= */

        if ($action === 'upload_visa_document') {

            $application = findVisaApplication(
                $pdo,
                $applicationNumber,
                $applicantEmail
            );

            if (!$application) {

                $errors[] = "Application not found. Please check your details.";

            } else {

                $requestId = filter_var(
                    $_POST['request_id'] ?? '',
                    FILTER_VALIDATE_INT
                );

                if (!$requestId || $requestId < 1) {

                    $errors[] = "Invalid document request.";

                } else {

                    $requestStmt = $pdo->prepare("
                        SELECT
                            r.id,
                            r.request_status,
                            t.document_name
                        FROM visa_application_document_requests r
                        INNER JOIN visa_document_types t
                            ON t.id = r.document_type_id
                        WHERE r.id = :request_id
                          AND r.visa_application_id = :application_id
                        LIMIT 1
                    ");

                    $requestStmt->execute([
                        ':request_id' => $requestId,
                        ':application_id' => $application['id']
                    ]);

                    $documentRequest = $requestStmt->fetch(PDO::FETCH_ASSOC);

                    if (!$documentRequest) {

                        $errors[] = "This document was not requested for your application.";

                    } else {

                        /* Get the latest document record */

                        $latestStmt = $pdo->prepare("
                            SELECT document_status
                            FROM visa_documents
                            WHERE visa_application_id = :application_id
                              AND document_type = :document_type
                            ORDER BY id DESC
                            LIMIT 1
                        ");

                        $latestStmt->execute([
                            ':application_id' => $application['id'],
                            ':document_type' => $documentRequest['document_name']
                        ]);

                        $latestDocumentStatus = strtolower(trim(
                            (string)$latestStmt->fetchColumn()
                        ));

                        $requestStatus = strtolower(trim(
                            (string)$documentRequest['request_status']
                        ));

                        /*
                         * IMPORTANT:
                         * Rejected must take priority over an old pending
                         * request status, so the client can replace the file.
                         */

                        $isApproved = (
                            $latestDocumentStatus === 'approved' ||
                            $requestStatus === 'approved'
                        );

                        $isRejected = (
                            $latestDocumentStatus === 'rejected' ||
                            $requestStatus === 'rejected'
                        );

                        $isPending = (
                            !$isRejected &&
                            (
                                $latestDocumentStatus === 'pending' ||
                                $requestStatus === 'uploaded'
                            )
                        );

                        if ($isApproved) {

                            $errors[] = "This document has already been approved. No new upload is needed.";

                        } elseif ($isPending) {

                            $errors[] = "Your document is already submitted and is waiting for KIMO review.";

                        } else {

                            if (
                                !isset($_FILES['supporting_document']) ||
                                $_FILES['supporting_document']['error'] !== UPLOAD_ERR_OK
                            ) {

                                $errors[] = "Please select the document you want to upload.";

                            } else {

                                $file = $_FILES['supporting_document'];

                                if (
                                    $file['size'] <= 0 ||
                                    $file['size'] > 5 * 1024 * 1024
                                ) {

                                    $errors[] = "The document must not exceed 5MB.";

                                } else {

                                    $extension = strtolower(
                                        pathinfo($file['name'], PATHINFO_EXTENSION)
                                    );

                                    $allowedTypes = [
                                        'pdf' => ['application/pdf'],
                                        'jpg' => ['image/jpeg'],
                                        'jpeg' => ['image/jpeg'],
                                        'png' => ['image/png']
                                    ];

                                    $finfo = new finfo(FILEINFO_MIME_TYPE);
                                    $mimeType = $finfo->file($file['tmp_name']);

                                    if (
                                        !isset($allowedTypes[$extension]) ||
                                        !in_array($mimeType, $allowedTypes[$extension], true)
                                    ) {

                                        $errors[] = "Only PDF, JPG, JPEG and PNG files are accepted.";

                                    } else {

                                        $uploadDirectory = __DIR__ . '/../uploads/visa_documents/';

                                        if (
                                            !is_dir($uploadDirectory) &&
                                            !mkdir($uploadDirectory, 0755, true)
                                        ) {

                                            $errors[] = "Unable to prepare the document upload folder.";

                                        } else {

                                            $storedFileName = bin2hex(random_bytes(24)) . '.' . $extension;
                                            $destination = $uploadDirectory . $storedFileName;
                                            $relativePath = 'uploads/visa_documents/' . $storedFileName;

                                            if (!move_uploaded_file($file['tmp_name'], $destination)) {

                                                $errors[] = "Unable to upload your document.";

                                            } else {

                                                try {

                                                    $pdo->beginTransaction();

                                                    $insertDocument = $pdo->prepare("
                                                        INSERT INTO visa_documents (
                                                            visa_application_id,
                                                            document_type,
                                                            original_file_name,
                                                            stored_file_name,
                                                            file_path,
                                                            file_type,
                                                            file_size,
                                                            document_status
                                                        ) VALUES (
                                                            :application_id,
                                                            :document_type,
                                                            :original_file_name,
                                                            :stored_file_name,
                                                            :file_path,
                                                            :file_type,
                                                            :file_size,
                                                            'pending'
                                                        )
                                                    ");

                                                    $insertDocument->execute([
                                                        ':application_id' => $application['id'],
                                                        ':document_type' => $documentRequest['document_name'],
                                                        ':original_file_name' => basename($file['name']),
                                                        ':stored_file_name' => $storedFileName,
                                                        ':file_path' => $relativePath,
                                                        ':file_type' => $mimeType,
                                                        ':file_size' => (int)$file['size']
                                                    ]);

                                                    $updateRequest = $pdo->prepare("
                                                        UPDATE visa_application_document_requests
                                                        SET request_status = 'uploaded'
                                                        WHERE id = :id
                                                          AND visa_application_id = :application_id
                                                    ");

                                                    $updateRequest->execute([
                                                        ':id' => $requestId,
                                                        ':application_id' => $application['id']
                                                    ]);

                                                    $pdo->commit();

                                                    $success = "Your " . $documentRequest['document_name'] . " has been uploaded successfully. KIMO will review it.";

                                                } catch (Throwable $e) {

                                                    if ($pdo->inTransaction()) {
                                                        $pdo->rollBack();
                                                    }

                                                    if (file_exists($destination)) {
                                                        unlink($destination);
                                                    }

                                                    error_log($e->getMessage());

                                                    $errors[] = "Something went wrong while saving your document. Please try again.";
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/* =====================================================
   LOAD APPLICATION INFORMATION
   ===================================================== */

if (
    !$application &&
    $applicationNumber !== '' &&
    $applicantEmail !== '' &&
    empty($errors)
) {

    $application = findVisaApplication(
        $pdo,
        $applicationNumber,
        $applicantEmail
    );
}

if ($application) {

    /* LOAD PAYMENT HISTORY */

    $paymentsStmt = $pdo->prepare("
        SELECT
            id,
            amount_due,
            amount_paid,
            payment_method,
            receipt_name,
            transaction_reference,
            payment_date,
            payment_status,
            admin_note,
            verified_at,
            created_at
        FROM visa_payments
        WHERE visa_application_id = :id
        ORDER BY created_at DESC, id DESC
    ");

    $paymentsStmt->execute([
        ':id' => $application['id']
    ]);

    $payments = $paymentsStmt->fetchAll(PDO::FETCH_ASSOC);

    /* CALCULATE PAYMENT TOTALS */

    foreach ($payments as $payment) {

        if ($payment['payment_status'] === 'confirmed') {
            $confirmedPaid += (float)$payment['amount_paid'];
        }

        if ($payment['payment_status'] === 'awaiting_confirmation') {
            $pendingPaid += (float)$payment['amount_paid'];
        }
    }

    $serviceFee = (float)($application['service_fee'] ?? 0);

    $outstandingBalance = max(0, $serviceFee - $confirmedPaid);
    $minimumPayment = $serviceFee * 0.50;

    $paymentEligible = (
        $serviceFee > 0 &&
        $confirmedPaid >= $minimumPayment
    );

    /* LOAD SUBMITTED DOCUMENTS */

    $documentsStmt = $pdo->prepare("
        SELECT
            document_type,
            original_file_name,
            document_status,
            admin_note,
            uploaded_at
        FROM visa_documents
        WHERE visa_application_id = :id
        ORDER BY uploaded_at DESC, id DESC
    ");

    $documentsStmt->execute([
        ':id' => $application['id']
    ]);

    $documents = $documentsStmt->fetchAll(PDO::FETCH_ASSOC);

    /* LOAD DOCUMENTS REQUESTED BY ADMIN */

    $requestedStmt = $pdo->prepare("
        SELECT
            r.id,
            r.document_type_id,
            r.request_status,
            r.admin_note,
            r.requested_at,
            t.document_name,
            t.category,
            latest.document_status AS latest_document_status,
            latest.admin_note AS latest_document_note,
            latest.original_file_name AS latest_file_name
        FROM visa_application_document_requests r

        INNER JOIN visa_document_types t
            ON t.id = r.document_type_id

        LEFT JOIN (
            SELECT
                d1.visa_application_id,
                d1.document_type,
                d1.document_status,
                d1.admin_note,
                d1.original_file_name
            FROM visa_documents d1
            INNER JOIN (
                SELECT
                    visa_application_id,
                    document_type,
                    MAX(id) AS latest_id
                FROM visa_documents
                GROUP BY visa_application_id, document_type
            ) d2
                ON d1.id = d2.latest_id
        ) latest
            ON latest.visa_application_id = r.visa_application_id
           AND latest.document_type = t.document_name

        WHERE r.visa_application_id = :id

        ORDER BY t.category ASC, t.document_name ASC
    ");

    $requestedStmt->execute([
        ':id' => $application['id']
    ]);

    $requestedDocuments = $requestedStmt->fetchAll(PDO::FETCH_ASSOC);

    /* LOAD VISA STATUS HISTORY */

    $historyStmt = $pdo->prepare("
        SELECT
            old_status,
            new_status,
            status_note,
            changed_at
        FROM visa_status_history
        WHERE visa_application_id = :id
        ORDER BY changed_at DESC, id DESC
    ");

    $historyStmt->execute([
        ':id' => $application['id']
    ]);

    $statusHistory = $historyStmt->fetchAll(PDO::FETCH_ASSOC);
}

/* PAYMENT STATUS SUMMARY */

$paymentStatusLabel = 'Not Submitted';
$paymentStatusClass = 'secondary';

if ($confirmedPaid > 0 && $outstandingBalance <= 0) {

    $paymentStatusLabel = 'Fully Paid';
    $paymentStatusClass = 'success';

} elseif ($confirmedPaid > 0) {

    $paymentStatusLabel = 'Partially Paid';
    $paymentStatusClass = 'info';

} elseif ($pendingPaid > 0) {

    $paymentStatusLabel = 'Awaiting Confirmation';
    $paymentStatusClass = 'warning';

} elseif (!empty($payments)) {

    $paymentStatusLabel = 'Payment Submitted';
    $paymentStatusClass = 'warning';
}

?>

<!DOCTYPE html>
<html lang="en">

<head>

    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Find My Visa Application | KIMO</title>

    <link rel="stylesheet" href="../css/visa-assistance.css">

    <style>
        :root {
            --primary: #0B3B70;
            --dark-blue: #062647;
            --light-blue: #EAF2FA;
            --gold: #D4AF37;
            --success: #198754;
            --danger: #dc3545;
            --warning: #ffc107;
        }

        * {
            box-sizing: border-box;
        }

        body {
            background: #f4f7fb;
            color: #263445;
            font-family: Arial, sans-serif;
            margin: 0;
        }

        .page-header {
            background: linear-gradient(135deg, #062647, #0B3B70);
            color: white;
            padding: 35px 20px;
            text-align: center;
        }

        .page-header h1 {
            margin: 0 0 10px;
            font-size: 28px;
        }

        .page-header p {
            margin: 0;
            opacity: .9;
        }

        .container {
            width: 94%;
            max-width: 1150px;
            margin: 28px auto;
        }

        .card {
            background: white;
            border-radius: 12px;
            padding: 23px;
            margin-bottom: 20px;
            box-shadow: 0 4px 18px rgba(0,0,0,.05);
        }

        .card h2 {
            color: var(--primary);
            margin-top: 0;
            margin-bottom: 17px;
            font-size: 20px;
        }

        .form-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 15px;
        }

        .form-group {
            margin-bottom: 14px;
            min-width: 0;
        }

        .form-group.full {
            grid-column: 1 / -1;
        }

        label {
            display: block;
            font-weight: 600;
            margin-bottom: 7px;
            font-size: 13px;
        }

        input, select {
            width: 100%;
            padding: 11px;
            border: 1px solid #d6dce5;
            border-radius: 7px;
            font-size: 13px;
            font-family: inherit;
        }

        input:focus, select:focus {
            outline: none;
            border-color: var(--primary);
        }

        .btn {
            display: inline-block;
            border: none;
            border-radius: 7px;
            padding: 11px 17px;
            font-weight: 600;
            cursor: pointer;
            text-decoration: none;
            text-align: center;
            font-size: 13px;
        }

        .btn-primary {
            background: var(--primary);
            color: white;
        }

        .btn-gold {
            background: var(--gold);
            color: #17202a;
        }

        .btn-whatsapp {
            background: #25D366;
            color: white;
        }

        .btn:hover {
            opacity: .9;
        }

        .alert {
            padding: 13px 15px;
            border-radius: 8px;
            margin-bottom: 17px;
            font-size: 13px;
        }

        .alert-danger {
            background: #f8d7da;
            color: #842029;
        }

        .alert-success {
            background: #d1e7dd;
            color: #0f5132;
        }

        .alert-info {
            background: #cff4fc;
            color: #055160;
        }

        .support-card {
            background: #f0fff5;
            border: 1px solid #b8e8c8;
            border-radius: 10px;
            padding: 17px;
            margin-top: 18px;
        }

        .support-card h3 {
            margin-top: 0;
            color: #146c43;
            font-size: 16px;
        }

        .info-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 11px;
        }

        .info-item {
            padding: 12px;
            background: #f7f9fc;
            border: 1px solid #edf0f4;
            border-radius: 8px;
            min-width: 0;
        }

        .info-item small {
            display: block;
            color: #667085;
            margin-bottom: 6px;
            font-size: 11px;
        }

        .info-item strong {
            font-size: 13px;
            overflow-wrap: anywhere;
        }

        .status {
            display: inline-block;
            padding: 5px 9px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 700;
        }

        .status-success {
            background: #d1e7dd;
            color: #0f5132;
        }

        .status-danger {
            background: #f8d7da;
            color: #842029;
        }

        .status-warning {
            background: #fff3cd;
            color: #664d03;
        }

        .status-info {
            background: #cff4fc;
            color: #055160;
        }

        .status-primary {
            background: #cfe2ff;
            color: #084298;
        }

        .status-secondary {
            background: #e2e3e5;
            color: #41464b;
        }

        .summary-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
        }

        .summary-box {
            background: #f7f9fc;
            border-left: 4px solid var(--primary);
            padding: 14px;
            border-radius: 7px;
            min-width: 0;
        }

        .summary-box small {
            display: block;
            color: #667085;
            margin-bottom: 7px;
            font-size: 11px;
        }

        .summary-box strong {
            font-size: 16px;
            color: var(--dark-blue);
            overflow-wrap: anywhere;
        }

        .progress-track {
            background: #e9ecef;
            height: 10px;
            border-radius: 20px;
            overflow: hidden;
            margin: 11px 0;
        }

        .progress-fill {
            background: var(--success);
            height: 100%;
            border-radius: 20px;
        }

        .table-wrap {
            overflow-x: auto;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            min-width: 650px;
        }

        th, td {
            text-align: left;
            padding: 11px;
            border-bottom: 1px solid #e9ecef;
            font-size: 12px;
            vertical-align: top;
        }

        th {
            background: #f2f5f9;
            color: var(--dark-blue);
        }

        .note {
            margin-top: 8px;
            padding: 9px;
            background: #f7f9fc;
            border-left: 3px solid var(--gold);
            border-radius: 5px;
            font-size: 12px;
            overflow-wrap: anywhere;
        }

        .history-item {
            border-left: 3px solid var(--gold);
            padding: 5px 0 16px 17px;
            margin-left: 8px;
            position: relative;
        }

        .history-item::before {
            content: "";
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: var(--primary);
            position: absolute;
            left: -7px;
            top: 7px;
        }

        .history-item h4 {
            margin: 0 0 6px;
            color: var(--primary);
            font-size: 14px;
        }

        .muted {
            color: #6c757d;
            font-size: 12px;
            line-height: 1.5;
        }

        .empty-state {
            padding: 17px;
            background: #f7f9fc;
            border-radius: 8px;
            color: #667085;
            text-align: center;
            font-size: 13px;
        }

        .section-actions {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-top: 18px;
        }

        .footer {
            text-align: center;
            padding: 24px;
            color: #667085;
            font-size: 12px;
        }

        /* REQUESTED DOCUMENTS GRID */

        .requested-documents-grid {
            display: grid;
            grid-template-columns: repeat(6, minmax(0, 1fr));
            gap: 10px;
            margin-top: 16px;
        }

        .requested-document-card {
            background: #f8fafc;
            border: 1px solid #e1e8f0;
            border-radius: 9px;
            padding: 11px;
            min-width: 0;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            gap: 9px;
        }

        .requested-document-card h4 {
            color: #0B3B70;
            font-size: 12px;
            line-height: 1.4;
            margin: 0 0 5px;
            overflow-wrap: anywhere;
        }

        .requested-document-card .doc-category {
            color: #778397;
            font-size: 10px;
            margin-bottom: 7px;
        }

        .requested-document-card .doc-status {
            margin-bottom: 7px;
        }

        .requested-document-card .doc-admin-note {
            font-size: 10px;
            line-height: 1.4;
            color: #58677a;
            background: #fff;
            border-left: 2px solid var(--gold);
            padding: 6px;
            border-radius: 4px;
            overflow-wrap: anywhere;
        }

        .requested-document-card .doc-file-name {
            font-size: 10px;
            color: #64748b;
            overflow-wrap: anywhere;
            margin-top: 5px;
        }

        .requested-document-card .doc-upload-form {
            border-top: 1px solid #e5eaf0;
            padding-top: 9px;
            margin-top: auto;
        }

        .requested-document-card input[type="file"] {
            font-size: 10px;
            padding: 6px;
            background: #fff;
            margin-bottom: 7px;
        }

        .requested-document-card .btn {
            width: 100%;
            padding: 8px 5px;
            font-size: 10px;
        }

        .requested-document-card .doc-uploaded-message {
            font-size: 10px;
            color: #166534;
            font-weight: 700;
            background: #dcfce7;
            padding: 7px;
            border-radius: 5px;
            text-align: center;
        }

        .document-help {
            background: #edf5ff;
            border: 1px solid #d7e7fa;
            padding: 11px 13px;
            border-radius: 8px;
            font-size: 12px;
            color: #315477;
            line-height: 1.5;
            margin: 12px 0;
        }

        @media (max-width: 1100px) {
            .requested-documents-grid {
                grid-template-columns: repeat(4, minmax(0, 1fr));
            }
        }

        @media (max-width: 850px) {
            .requested-documents-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }

            .info-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }

        @media (max-width: 600px) {
            .form-grid,
            .info-grid,
            .summary-grid {
                grid-template-columns: 1fr;
            }

            .requested-documents-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 8px;
            }

            .requested-document-card {
                padding: 9px;
            }

            .card {
                padding: 16px;
            }

            .page-header h1 {
                font-size: 23px;
            }

            .btn {
                width: 100%;
                box-sizing: border-box;
            }

            .section-actions {
                flex-direction: column;
            }
        }

        @media print {
            body {
                background: white;
                color: black;
            }

            .page-header {
                background: white !important;
                color: black !important;
                padding: 10px;
            }

            .container {
                width: 100%;
                margin: 0;
            }

            .card {
                box-shadow: none;
                border: 1px solid #ddd;
                break-inside: avoid;
                margin-bottom: 12px;
            }

            .no-print,
            .footer,
            .support-card,
            .lookup-card,
            .payment-form-card,
            .section-actions,
            .doc-upload-form {
                display: none !important;
            }

            table {
                min-width: 0;
            }

            th, td {
                font-size: 10px;
                padding: 7px;
            }

            .status {
                border: 1px solid #aaa;
            }

            .requested-documents-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }
        }
    </style>

</head>

<body>

<header class="page-header">
    <h1>KIMO Visa Assistance</h1>
    <p>Find your application, check your progress and manage your payments.</p>
</header>

<main class="container">

    <!-- ALERTS -->

    <?php foreach ($errors as $error): ?>
        <div class="alert alert-danger">
            <?= h($error) ?>
        </div>
    <?php endforeach; ?>

    <?php if ($success): ?>
        <div class="alert alert-success">
            <?= h($success) ?>
        </div>
    <?php endif; ?>

    <!-- APPLICATION LOOKUP -->

    <section class="card lookup-card">

        <h2>Find Your Visa Application</h2>

        <p class="muted">
            Enter your Application Number and Email Address to view your application details,
            requested documents, visa status and payment information.
        </p>

        <form method="POST" action="visa_payment.php">

            <input type="hidden" name="csrf_token" value="<?= h($csrfToken) ?>">
            <input type="hidden" name="action" value="lookup">

            <div class="form-grid">

                <div class="form-group">
                    <label>Application Number</label>
                    <input
                        type="text"
                        name="application_number"
                        placeholder="e.g. KIMO-VISA-2026-XXXXXXXX"
                        value="<?= h($applicationNumber) ?>"
                        required
                    >
                </div>

                <div class="form-group">
                    <label>Applicant Email Address</label>
                    <input
                        type="email"
                        name="applicant_email"
                        placeholder="Enter the email used in your application"
                        value="<?= h($applicantEmail) ?>"
                        required
                    >
                </div>

            </div>

            <button type="submit" class="btn btn-primary">
                Find My Application
            </button>

        </form>

        <div class="support-card">

            <h3>Forgot Your Application Number or Email?</h3>

            <p>
                Contact KIMO Support for assistance in finding your visa application.
            </p>

            <a
                href="https://wa.me/250736151515?text=Hello%20KIMO%20Support%2C%20I%20need%20help%20finding%20my%20visa%20application."
                target="_blank"
                rel="noopener"
                class="btn btn-whatsapp"
            >
                Contact KIMO Support on WhatsApp
            </a>

            <p class="muted">WhatsApp: +250 736 151 515</p>

        </div>

    </section>

    <?php if ($application): ?>

        <!-- APPLICATION INFORMATION -->

        <section class="card">

            <h2>Application Information</h2>

            <div class="info-grid">

                <div class="info-item">
                    <small>Application Number</small>
                    <strong><?= h($application['application_number']) ?></strong>
                </div>

                <div class="info-item">
                    <small>Applicant Name</small>
                    <strong><?= h($application['applicant_name']) ?></strong>
                </div>

                <div class="info-item">
                    <small>Email Address</small>
                    <strong><?= h($application['applicant_email']) ?></strong>
                </div>

                <div class="info-item">
                    <small>Phone Number</small>
                    <strong><?= h($application['applicant_phone']) ?></strong>
                </div>

                <div class="info-item">
                    <small>Destination Country</small>
                    <strong><?= h($application['country_name'] ?? 'Not available') ?></strong>
                </div>

                <div class="info-item">
                    <small>Visa Type</small>
                    <strong><?= h($application['visa_type']) ?></strong>
                </div>

                <div class="info-item">
                    <small>Application Date</small>
                    <strong><?= h(date('d M Y', strtotime($application['created_at']))) ?></strong>
                </div>

                <div class="info-item">
                    <small>Visa Processing Status</small>
                    <span class="status status-<?= h(statusClass($application['application_status'])) ?>">
                        <?= h(statusLabel($application['application_status'])) ?>
                    </span>
                </div>

            </div>

            <?php if (!empty($application['travel_purpose'])): ?>
                <div class="note">
                    <strong>Travel Purpose:</strong><br>
                    <?= nl2br(h($application['travel_purpose'])) ?>
                </div>
            <?php endif; ?>

        </section>

        <!-- VISA PROCESSING STATUS -->

        <section class="card">

            <h2>Visa Processing Status</h2>

            <p>
                Your current application status is:

                <span class="status status-<?= h(statusClass($application['application_status'])) ?>">
                    <?= h(statusLabel($application['application_status'])) ?>
                </span>
            </p>

            <p class="muted">
                This status is updated by KIMO administrators as your application progresses.
                Payment status is displayed separately below.
            </p>

        </section>

        <!-- REQUESTED SUPPORTING DOCUMENTS -->

        <section class="card">

            <h2>Required Supporting Documents</h2>

            <p class="muted">
                These are the documents KIMO has requested for your visa application.
                Please upload each requested document below.
            </p>

            <div class="document-help">
                <strong>Important:</strong>
                Upload a clear and readable PDF, JPG or PNG file.
                Maximum file size is 5MB per document.
                Documents will be reviewed by KIMO after submission.
            </div>

            <?php if (!empty($requestedDocuments)): ?>

                <div class="requested-documents-grid">

                    <?php foreach ($requestedDocuments as $requested): ?>

                        <?php
                        /*
                         * STATUS PRIORITY:
                         * approved first;
                         * rejected before pending;
                         * pending only when not rejected.
                         */

                        $latestStatus = strtolower(trim(
                            (string)($requested['latest_document_status'] ?? '')
                        ));

                        $requestStatus = strtolower(trim(
                            (string)($requested['request_status'] ?? '')
                        ));

                        if (
                            $latestStatus === 'approved' ||
                            $requestStatus === 'approved'
                        ) {

                            $displayStatus = 'approved';

                        } elseif (
                            $latestStatus === 'rejected' ||
                            $requestStatus === 'rejected'
                        ) {

                            $displayStatus = 'rejected';

                        } elseif (
                            $latestStatus === 'pending' ||
                            $requestStatus === 'uploaded'
                        ) {

                            $displayStatus = 'pending';

                        } else {

                            $displayStatus = $requestStatus;
                        }

                        $alreadyApproved = ($displayStatus === 'approved');
                        $waitingReview = ($displayStatus === 'pending');

                        $canUpload = (
                            !$alreadyApproved &&
                            !$waitingReview
                        );
                        ?>

                        <div class="requested-document-card">

                            <div>

                                <h4>
                                    <?= h($requested['document_name']) ?>
                                </h4>

                                <div class="doc-category">
                                    <?= h($requested['category'] ?? 'General') ?>
                                </div>

                                <div class="doc-status">
                                    <span class="status status-<?= h(statusClass($displayStatus)) ?>">
                                        <?= h(statusLabel($displayStatus)) ?>
                                    </span>
                                </div>

                                <?php if (!empty($requested['latest_file_name'])): ?>
                                    <div class="doc-file-name">
                                        File: <?= h($requested['latest_file_name']) ?>
                                    </div>
                                <?php endif; ?>

                                <?php
                                $adminMessage = '';

                                if (!empty($requested['latest_document_note'])) {
                                    $adminMessage = $requested['latest_document_note'];
                                } elseif (!empty($requested['admin_note'])) {
                                    $adminMessage = $requested['admin_note'];
                                }
                                ?>

                                <?php if ($adminMessage !== ''): ?>
                                    <div class="doc-admin-note">
                                        <strong>Admin Message:</strong><br>
                                        <?= nl2br(h($adminMessage)) ?>
                                    </div>
                                <?php endif; ?>

                            </div>

                            <?php if ($alreadyApproved): ?>

                                <div class="doc-uploaded-message">
                                    &#10003; Document Approved
                                </div>

                            <?php elseif ($waitingReview): ?>

                                <div class="doc-uploaded-message">
                                    Submitted - Waiting for Review
                                </div>

                            <?php elseif ($canUpload): ?>

                                <form
                                    method="POST"
                                    action="visa_payment.php"
                                    enctype="multipart/form-data"
                                    class="doc-upload-form"
                                >

                                    <input
                                        type="hidden"
                                        name="csrf_token"
                                        value="<?= h($csrfToken) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="action"
                                        value="upload_visa_document"
                                    >

                                    <input
                                        type="hidden"
                                        name="application_number"
                                        value="<?= h($application['application_number']) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="applicant_email"
                                        value="<?= h($application['applicant_email']) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="request_id"
                                        value="<?= (int)$requested['id'] ?>"
                                    >

                                    <input
                                        type="file"
                                        name="supporting_document"
                                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                        required
                                    >

                                    <button type="submit" class="btn btn-primary">
                                        <?= $displayStatus === 'rejected'
                                            ? 'Replace / Re-upload Document'
                                            : 'Upload Document' ?>
                                    </button>

                                </form>

                            <?php endif; ?>

                        </div>

                    <?php endforeach; ?>

                </div>

            <?php else: ?>

                <div class="empty-state">
                    No supporting documents have been requested yet.
                    KIMO will display them here if additional documents are needed.
                </div>

            <?php endif; ?>

        </section>

        <!-- PAYMENT SUMMARY -->

        <section class="card">

            <h2>Payment Summary</h2>

            <div class="summary-grid">

                <div class="summary-box">
                    <small>Total Service Fee</small>
                    <strong><?= money($serviceFee, $application['currency']) ?></strong>
                </div>

                <div class="summary-box">
                    <small>Confirmed Amount Paid</small>
                    <strong><?= money($confirmedPaid, $application['currency']) ?></strong>
                </div>

                <div class="summary-box">
                    <small>Outstanding Balance</small>
                    <strong><?= money($outstandingBalance, $application['currency']) ?></strong>
                </div>

            </div>

            <div style="margin-top:18px;">

                <strong>Payment Status:</strong>

                <span class="status status-<?= h($paymentStatusClass) ?>">
                    <?= h($paymentStatusLabel) ?>
                </span>

            </div>

            <?php if ($serviceFee > 0): ?>

                <?php
                $progress = min(
                    100,
                    ($confirmedPaid / $serviceFee) * 100
                );
                ?>

                <p class="muted">
                    Confirmed payment progress:
                    <?= number_format($progress, 1) ?>%
                </p>

                <div class="progress-track">
                    <div
                        class="progress-fill"
                        style="width: <?= h($progress) ?>%;"
                    ></div>
                </div>

                <div class="alert alert-info">

                    <strong>Minimum Payment Requirement</strong><br>

                    At least 50% of your total service fee must be paid and confirmed by KIMO
                    before visa processing begins.

                    <br><br>

                    Minimum required:
                    <strong><?= money($minimumPayment, $application['currency']) ?></strong>

                    <br>

                    Confirmed so far:
                    <strong><?= money($confirmedPaid, $application['currency']) ?></strong>

                    <br><br>

                    <?php if ($paymentEligible): ?>

                        <strong>Your confirmed payments have reached the minimum 50% requirement.</strong>

                    <?php else: ?>

                        <strong>
                            You still need <?= money(
                                max(0, $minimumPayment - $confirmedPaid),
                                $application['currency']
                            ) ?> in confirmed payments to reach the minimum requirement.
                        </strong>

                    <?php endif; ?>

                </div>

            <?php else: ?>

                <div class="alert alert-info">
                    Your service fee has not yet been set by KIMO.
                    Please wait for KIMO to review your application and communicate the service fee.
                </div>

            <?php endif; ?>

            <?php if ($pendingPaid > 0): ?>

                <p class="muted">
                    Payment awaiting Admin confirmation:
                    <strong><?= money($pendingPaid, $application['currency']) ?></strong>
                </p>

            <?php endif; ?>

        </section>

        <!-- PAYMENT HISTORY -->

        <section class="card">

            <h2>Payment History</h2>

            <?php if (!empty($payments)): ?>

                <div class="table-wrap">

                    <table>

                        <thead>
                            <tr>
                                <th>Payment Date</th>
                                <th>Method</th>
                                <th>Transaction Reference</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Admin Message</th>
                            </tr>
                        </thead>

                        <tbody>

                            <?php foreach ($payments as $payment): ?>

                                <tr>

                                    <td>
                                        <?= h(date('d M Y', strtotime($payment['payment_date']))) ?>
                                    </td>

                                    <td>
                                        <?= h(statusLabel($payment['payment_method'])) ?>
                                    </td>

                                    <td>
                                        <?= h($payment['transaction_reference']) ?>
                                    </td>

                                    <td>
                                        <?= money($payment['amount_paid'], $application['currency']) ?>
                                    </td>

                                    <td>
                                        <span class="status status-<?= h(statusClass($payment['payment_status'])) ?>">
                                            <?= h(statusLabel($payment['payment_status'])) ?>
                                        </span>
                                    </td>

                                    <td>
                                        <?php if (!empty($payment['admin_note'])): ?>
                                            <?= nl2br(h($payment['admin_note'])) ?>
                                        <?php else: ?>
                                            <span class="muted">No message</span>
                                        <?php endif; ?>
                                    </td>

                                </tr>

                            <?php endforeach; ?>

                        </tbody>

                    </table>

                </div>

            <?php else: ?>

                <div class="empty-state">
                    No payment records found for this application.
                </div>

            <?php endif; ?>

        </section>

        <!-- SUBMITTED DOCUMENTS -->

        <section class="card">

            <h2>Submitted Documents</h2>

            <p class="muted">
                Here you can check the review status of documents submitted for your visa application.
            </p>

            <?php if (!empty($documents)): ?>

                <div class="table-wrap">

                    <table>

                        <thead>
                            <tr>
                                <th>Document Type</th>
                                <th>File Name</th>
                                <th>Review Status</th>
                                <th>Admin Message</th>
                                <th>Submitted Date</th>
                            </tr>
                        </thead>

                        <tbody>

                            <?php foreach ($documents as $document): ?>

                                <tr>

                                    <td><?= h($document['document_type']) ?></td>

                                    <td><?= h($document['original_file_name']) ?></td>

                                    <td>
                                        <span class="status status-<?= h(statusClass($document['document_status'])) ?>">
                                            <?= h(statusLabel($document['document_status'])) ?>
                                        </span>
                                    </td>

                                    <td>
                                        <?php if (!empty($document['admin_note'])): ?>
                                            <?= nl2br(h($document['admin_note'])) ?>
                                        <?php else: ?>
                                            <span class="muted">No message from Admin</span>
                                        <?php endif; ?>
                                    </td>

                                    <td>
                                        <?= h(date('d M Y', strtotime($document['uploaded_at']))) ?>
                                    </td>

                                </tr>

                            <?php endforeach; ?>

                        </tbody>

                    </table>

                </div>

            <?php else: ?>

                <div class="empty-state">
                    No documents have been submitted for this application yet.
                </div>

            <?php endif; ?>

        </section>

        <!-- VISA STATUS HISTORY -->

        <section class="card">

            <h2>Visa Application Status History</h2>

            <p class="muted">
                This section shows how your application status has changed over time
                and any messages added by KIMO administrators.
            </p>

            <?php if (!empty($statusHistory)): ?>

                <?php foreach ($statusHistory as $history): ?>

                    <div class="history-item">

                        <h4>
                            <?= h(statusLabel($history['new_status'])) ?>
                        </h4>

                        <?php if (!empty($history['old_status'])): ?>

                            <p class="muted">
                                Previous status:
                                <?= h(statusLabel($history['old_status'])) ?>
                            </p>

                        <?php else: ?>

                            <p class="muted">Initial application status</p>

                        <?php endif; ?>

                        <?php if (!empty($history['status_note'])): ?>

                            <div class="note">
                                <strong>Message from KIMO:</strong><br>
                                <?= nl2br(h($history['status_note'])) ?>
                            </div>

                        <?php endif; ?>

                        <small class="muted">
                            <?= h(date('d M Y, H:i', strtotime($history['changed_at']))) ?>
                        </small>

                    </div>

                <?php endforeach; ?>

            <?php else: ?>

                <div class="empty-state">
                    No additional status history is available yet.
                </div>

            <?php endif; ?>

        </section>

        <!-- SUBMIT PAYMENT PROOF -->

        <?php if ($serviceFee > 0 && $outstandingBalance > 0): ?>

            <section class="card payment-form-card">

                <h2>Submit Payment Proof</h2>

                <p class="muted">
                    You can pay the full amount or make a partial payment.
                    KIMO must confirm your payment before it is counted as paid.
                </p>

                <div class="alert alert-info">
                    Outstanding balance:
                    <strong><?= money($outstandingBalance, $application['currency']) ?></strong>
                </div>

                <form
                    method="POST"
                    action="visa_payment.php"
                    enctype="multipart/form-data"
                >

                    <input type="hidden" name="csrf_token" value="<?= h($csrfToken) ?>">
                    <input type="hidden" name="action" value="submit_payment">

                    <input
                        type="hidden"
                        name="application_number"
                        value="<?= h($application['application_number']) ?>"
                    >

                    <input
                        type="hidden"
                        name="applicant_email"
                        value="<?= h($application['applicant_email']) ?>"
                    >

                    <div class="form-grid">

                        <div class="form-group">

                            <label>Payment Method</label>

                            <select name="payment_method" required>
                                <option value="">Select payment method</option>
                                <option value="mtn_momo">MTN Mobile Money</option>
                                <option value="airtel_money">Airtel Money</option>
                                <option value="bank">Bank Transfer</option>
                                <option value="other">Other</option>
                            </select>

                        </div>

                        <div class="form-group">

                            <label>Amount Paid (<?= h($application['currency']) ?>)</label>

                            <input
                                type="number"
                                name="amount_paid"
                                min="1"
                                max="<?= h($outstandingBalance) ?>"
                                step="0.01"
                                placeholder="Enter amount paid"
                                required
                            >

                        </div>

                        <div class="form-group">

                            <label>Name Used to Make Payment</label>

                            <input
                                type="text"
                                name="receipt_name"
                                placeholder="Enter receipt name"
                                maxlength="150"
                                required
                            >

                        </div>

                        <div class="form-group">

                            <label>Transaction Reference</label>

                            <input
                                type="text"
                                name="transaction_reference"
                                placeholder="Enter transaction ID"
                                maxlength="150"
                                required
                            >

                        </div>

                        <div class="form-group">

                            <label>Payment Date</label>

                            <input
                                type="date"
                                name="payment_date"
                                max="<?= date('Y-m-d') ?>"
                                required
                            >

                        </div>

                        <div class="form-group">

                            <label>Payment Proof (PDF only, maximum 5MB)</label>

                            <input
                                type="file"
                                name="payment_proof"
                                accept=".pdf,application/pdf"
                                required
                            >

                        </div>

                    </div>
foreach
                    <button type="submit" class="btn btn-primary">
                        Submit Payment Proof
                    </button>

                </form>

            </section>

        <?php elseif ($serviceFee > 0 && $outstandingBalance <= 0): ?>

            <div class="alert alert-success">
                Your service fee has been fully paid according to confirmed payment records.
            </div>

        <?php endif; ?>

        <!-- ACTION BUTTONS -->

        <div class="section-actions no-print">

            <button
                type="button"
                class="btn btn-gold"
                onclick="window.print()"
            >
                Print Application Details
            </button>

            <a href="visa_assistance.php" class="btn btn-primary">
                Back to Visa Assistance
            </a>

        </div>

    <?php endif; ?>

</main>

<footer class="footer">
    <p>&copy; <?= date('Y') ?> KIMO Travel Agency. All Rights Reserved.</p>
</footer>

</body>
</html>
