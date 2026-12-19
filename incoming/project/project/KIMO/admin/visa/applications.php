
<?php
session_start();

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    header("Location: ../admin_login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';

// Pagination
$recordsPerPage = 10;
$page = max(1, (int)($_GET['page'] ?? 1));
$offset = ($page - 1) * $recordsPerPage;

// Search and filters
$search = trim($_GET['search'] ?? '');
$statusFilter = trim($_GET['status'] ?? '');
$paymentFilter = trim($_GET['payment_status'] ?? '');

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

$allowedPaymentStatuses = [
    'awaiting_confirmation',
    'confirmed',
    'rejected'
];

if (!in_array($statusFilter, $allowedStatuses, true)) {
    $statusFilter = '';
}

if (!in_array($paymentFilter, $allowedPaymentStatuses, true)) {
    $paymentFilter = '';
}

// Build conditions
$where = [];
$params = [];

if ($search !== '') {
    $where[] = "(
        va.application_number LIKE :search
        OR va.applicant_name LIKE :search
        OR va.applicant_email LIKE :search
        OR va.applicant_phone LIKE :search
        OR c.country_name LIKE :search
    )";
    $params[':search'] = "%{$search}%";
}

if ($statusFilter !== '') {
    $where[] = "va.application_status = :status";
    $params[':status'] = $statusFilter;
}

if ($paymentFilter !== '') {
    $where[] = "(
        SELECT vp.payment_status
        FROM visa_payments vp
        WHERE vp.visa_application_id = va.id
        ORDER BY vp.id DESC
        LIMIT 1
    ) = :payment_status";

    $params[':payment_status'] = $paymentFilter;
}

$whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';

try {
    // Total records
    $countSQL = "
        SELECT COUNT(*)
        FROM visa_applications va
        LEFT JOIN countries c ON c.id = va.country_id
        $whereSQL
    ";

    $countStmt = $pdo->prepare($countSQL);

    foreach ($params as $key => $value) {
        $countStmt->bindValue($key, $value);
    }

    $countStmt->execute();
    $totalRecords = (int)$countStmt->fetchColumn();

    $totalPages = max(1, (int)ceil($totalRecords / $recordsPerPage));

    if ($page > $totalPages) {
        $page = $totalPages;
        $offset = ($page - 1) * $recordsPerPage;
    }

    // Fetch applications and latest payment status
    $sql = "
        SELECT
            va.id,
            va.application_number,
            va.applicant_name,
            va.applicant_email,
            va.applicant_phone,
            va.visa_type,
            va.application_status,
            va.created_at,
            c.country_name,

            (
                SELECT vp.payment_status
                FROM visa_payments vp
                WHERE vp.visa_application_id = va.id
                ORDER BY vp.id DESC
                LIMIT 1
            ) AS payment_status

        FROM visa_applications va
        LEFT JOIN countries c ON c.id = va.country_id

        $whereSQL

        ORDER BY va.created_at DESC, va.id DESC
        LIMIT :limit OFFSET :offset
    ";

    $stmt = $pdo->prepare($sql);

    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }

    $stmt->bindValue(':limit', $recordsPerPage, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);

    $stmt->execute();
    $applications = $stmt->fetchAll(PDO::FETCH_ASSOC);

} catch (PDOException $e) {
    error_log("Visa applications error: " . $e->getMessage());
    $applications = [];
    $totalRecords = 0;
    $totalPages = 1;
    $databaseError = true;
}

function h($value) {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

function visaStatusLabel($status) {
    return ucwords(str_replace('_', ' ', $status));
}

function visaStatusClass($status) {
    return match ($status) {
        'approved', 'completed' => 'success',
        'rejected', 'cancelled' => 'danger',
        'processing' => 'processing',
        'under_review', 'documents_required' => 'warning',
        default => 'pending'
    };
}

function paymentStatusLabel($status) {
    if (!$status) {
        return 'Not Submitted';
    }

    return ucwords(str_replace('_', ' ', $status));
}

function paymentStatusClass($status) {
    return match ($status) {
        'confirmed' => 'success',
        'rejected' => 'danger',
        'awaiting_confirmation' => 'warning',
        default => 'neutral'
    };
}

$queryParams = [
    'partial' => 1,
    'search' => $search,
    'status' => $statusFilter,
    'payment_status' => $paymentFilter
];

?>

<style>
.visa-admin-page {
    width: 100%;
    color: #243247;
}

.visa-admin-page * {
    box-sizing: border-box;
}

.visa-page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 15px;
    margin-bottom: 22px;
}

.visa-page-header h2 {
    color: #062647;
    margin: 0 0 6px;
    font-size: 24px;
}

.visa-page-header p {
    margin: 0;
    color: #718096;
    font-size: 14px;
}

.visa-stat-card {
    background: #fff;
    border: 1px solid #e5eaf0;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 20px;
}

.visa-stat-card small {
    color: #718096;
    display: block;
    margin-bottom: 8px;
}

.visa-stat-card strong {
    color: #0B3B70;
    font-size: 25px;
}

.visa-filter-box {
    background: #fff;
    padding: 18px;
    border: 1px solid #e5eaf0;
    border-radius: 12px;
    margin-bottom: 20px;
}

.visa-filter-form {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr auto auto;
    gap: 10px;
}

.visa-filter-form input,
.visa-filter-form select {
    width: 100%;
    min-width: 0;
    padding: 11px 12px;
    border: 1px solid #dce3eb;
    border-radius: 7px;
    background: #fff;
    color: #243247;
}

.visa-btn {
    display: inline-block;
    padding: 11px 16px;
    border: none;
    border-radius: 7px;
    cursor: pointer;
    text-decoration: none;
    font-weight: 600;
    text-align: center;
    font-size: 13px;
}

.visa-btn-primary {
    background: #0B3B70;
    color: #fff;
}

.visa-btn-light {
    background: #edf2f7;
    color: #243247;
}

.visa-table-wrapper {
    width: 100%;
    overflow-x: auto;
    background: #fff;
    border: 1px solid #e5eaf0;
    border-radius: 12px;
}

.visa-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 950px;
}

.visa-table th,
.visa-table td {
    padding: 14px 13px;
    text-align: left;
    border-bottom: 1px solid #edf0f4;
    font-size: 13px;
}

.visa-table th {
    background: #f5f8fc;
    color: #526174;
    font-weight: 700;
    white-space: nowrap;
}

.visa-table td {
    color: #344054;
}

.visa-table tr:last-child td {
    border-bottom: none;
}

.visa-app-number {
    color: #0B3B70;
    font-weight: 700;
}

.visa-badge {
    display: inline-block;
    padding: 6px 9px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
}

.visa-badge.success {
    background: #dcfce7;
    color: #166534;
}

.visa-badge.danger {
    background: #fee2e2;
    color: #991b1b;
}

.visa-badge.warning,
.visa-badge.pending {
    background: #fff4d6;
    color: #946200;
}

.visa-badge.processing {
    background: #dbeafe;
    color: #1e40af;
}

.visa-badge.neutral {
    background: #edf0f4;
    color: #475467;
}

.visa-empty {
    text-align: center !important;
    padding: 35px !important;
    color: #718096 !important;
}

.visa-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 18px 4px;
}

.visa-pagination-links {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
}

.visa-pagination-links a,
.visa-pagination-links span {
    padding: 8px 12px;
    border: 1px solid #dce3eb;
    border-radius: 6px;
    text-decoration: none;
    color: #0B3B70;
    font-size: 13px;
}

.visa-pagination-links .current {
    background: #0B3B70;
    color: #fff;
    border-color: #0B3B70;
}

@media(max-width: 850px) {
    .visa-filter-form {
        grid-template-columns: 1fr 1fr;
    }

    .visa-filter-form input {
        grid-column: 1 / -1;
    }
}

@media(max-width: 520px) {
    .visa-filter-form {
        grid-template-columns: 1fr;
    }

    .visa-filter-form input {
        grid-column: auto;
    }
}
</style>

<div class="visa-admin-page">

    <div class="visa-page-header">
        <div>
            <h2>Visa Applications</h2>
            <p>Manage and monitor KIMO Visa Assistance applications.</p>
        </div>
    </div>

    <div class="visa-stat-card">
        <small>Total Visa Applications</small>
        <strong><?= number_format($totalRecords) ?></strong>
    </div>

    <div class="visa-filter-box">
        <form method="GET" action="visa/applications.php"
              class="visa-filter-form">

            <input type="hidden" name="partial" value="1">

            <input
                type="text"
                name="search"
                placeholder="Search application number, name, email, phone or country..."
                value="<?= h($search) ?>"
            >

            <select name="status">
                <option value="">All Visa Statuses</option>
                <?php foreach ($allowedStatuses as $status): ?>
                    <option value="<?= h($status) ?>"
                        <?= $statusFilter === $status ? 'selected' : '' ?>>
                        <?= h(visaStatusLabel($status)) ?>
                    </option>
                <?php endforeach; ?>
            </select>

            <select name="payment_status">
                <option value="">All Payment Statuses</option>
                <?php foreach ($allowedPaymentStatuses as $payment): ?>
                    <option value="<?= h($payment) ?>"
                        <?= $paymentFilter === $payment ? 'selected' : '' ?>>
                        <?= h(paymentStatusLabel($payment)) ?>
                    </option>
                <?php endforeach; ?>
                <option value="not_submitted"
                    <?= $paymentFilter === 'not_submitted' ? 'selected' : '' ?>>
                    Not Submitted
                </option>
            </select>

            <button type="submit" class="visa-btn visa-btn-primary">
                Search
            </button>

            <a href="visa/applications.php?partial=1"
               class="visa-btn visa-btn-light">
                Reset
            </a>
        </form>
    </div>

    <?php if (!empty($databaseError)): ?>

        <div class="visa-stat-card">
            Unable to load visa applications. Please check the database connection.
        </div>

    <?php else: ?>

        <div class="visa-table-wrapper">
            <table class="visa-table">
                <thead>
                    <tr>
                        <th>Application Number</th>
                        <th>Applicant</th>
                        <th>Country</th>
                        <th>Visa Type</th>
                        <th>Date Submitted</th>
                        <th>Visa Status</th>
                        <th>Payment Status</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (empty($applications)): ?>

                    <tr>
                        <td colspan="8" class="visa-empty">
                            No visa applications found.
                        </td>
                    </tr>

                <?php else: ?>

                    <?php foreach ($applications as $application): ?>

                        <tr>
                            <td>
                                <span class="visa-app-number">
                                    <?= h($application['application_number']) ?>
                                </span>
                            </td>

                            <td>
                                <strong><?= h($application['applicant_name']) ?></strong>
                                <br>
                                <small><?= h($application['applicant_email']) ?></small>
                            </td>

                            <td><?= h($application['country_name'] ?? 'N/A') ?></td>

                            <td><?= h($application['visa_type']) ?></td>

                            <td>
                                <?= date('d M Y', strtotime($application['created_at'])) ?>
                            </td>

                            <td>
                                <span class="visa-badge <?= h(visaStatusClass($application['application_status'])) ?>">
                                    <?= h(visaStatusLabel($application['application_status'])) ?>
                                </span>
                            </td>

                            <td>
                                <span class="visa-badge <?= h(paymentStatusClass($application['payment_status'])) ?>">
                                    <?= h(paymentStatusLabel($application['payment_status'])) ?>
                                </span>
                            </td>

                            <td>
                                <a class="visa-btn visa-btn-primary"
                                   href="visa/application_details.php?id=<?= (int)$application['id'] ?>">
                                    View Details
                                </a>
                            </td>
                        </tr>

                    <?php endforeach; ?>

                <?php endif; ?>

                </tbody>
            </table>
        </div>

        <div class="visa-pagination">

            <div>
                Showing
                <?= $totalRecords > 0 ? $offset + 1 : 0 ?>
                -
                <?= min($offset + $recordsPerPage, $totalRecords) ?>
                of <?= number_format($totalRecords) ?> applications
            </div>

            <div class="visa-pagination-links">

                <?php if ($page > 1): ?>
                    <?php
                    $prevParams = $queryParams;
                    $prevParams['page'] = $page - 1;
                    ?>
                    <a href="visa/applications.php?<?= h(http_build_query($prevParams)) ?>">
                        Previous
                    </a>
                <?php endif; ?>

                <?php for ($i = 1; $i <= $totalPages; $i++): ?>
                    <?php
                    $pageParams = $queryParams;
                    $pageParams['page'] = $i;
                    ?>

                    <?php if ($i === $page): ?>
                        <span class="current"><?= $i ?></span>
                    <?php else: ?>
                        <a href="visa/applications.php?<?= h(http_build_query($pageParams)) ?>">
                            <?= $i ?>
                        </a>
                    <?php endif; ?>
                <?php endfor; ?>

                <?php if ($page < $totalPages): ?>
                    <?php
                    $nextParams = $queryParams;
                    $nextParams['page'] = $page + 1;
                    ?>
                    <a href="visa/applications.php?<?= h(http_build_query($nextParams)) ?>">
                        Next
                    </a>
                <?php endif; ?>

            </div>
        </div>

    <?php endif; ?>

</div>
