
<?php
session_start();

if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

require_once "../config/database.php";

// Generate CSRF token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$message = "";
$error = "";

// Get current search and page
$search = trim($_GET['search'] ?? $_POST['search'] ?? '');

$page = filter_var(
    $_GET['page'] ?? $_POST['page'] ?? 1,
    FILTER_VALIDATE_INT
);

if (!$page || $page < 1) {
    $page = 1;
}

$recordsPerPage = 3;

// Handle employer status changes
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $token = $_POST['csrf_token'] ?? '';

    if (
        !is_string($token) ||
        !hash_equals($_SESSION['csrf_token'], $token)
    ) {
        $error = "Invalid request. Please refresh the page and try again.";

    } else {

        $employerId = filter_input(
            INPUT_POST,
            'employer_id',
            FILTER_VALIDATE_INT
        );

        $newStatus = $_POST['new_status'] ?? '';

        $allowedStatuses = ['active', 'inactive', 'rejected'];

        if (
            !$employerId ||
            $employerId < 1 ||
            !in_array($newStatus, $allowedStatuses, true)
        ) {
            $error = "Invalid employer information.";

        } else {

            $check = $pdo->prepare(
                "SELECT id, status FROM employers WHERE id = ?"
            );

            $check->execute([$employerId]);
            $existingEmployer = $check->fetch(PDO::FETCH_ASSOC);

            if (!$existingEmployer) {

                $error = "Employer account was not found.";

            } else {

                $update = $pdo->prepare(
                    "UPDATE employers SET status = ? WHERE id = ?"
                );

                $update->execute([$newStatus, $employerId]);

                $message = "Employer status updated successfully.";
            }
        }
    }
}

// Build search condition
$whereSql = "";
$params = [];

if ($search !== '') {

    $whereSql = "
        WHERE company_name LIKE ?
           OR contact_person LIKE ?
           OR email LIKE ?
           OR phone LIKE ?
           OR country LIKE ?
    ";

    $searchValue = '%' . $search . '%';

    $params = [
        $searchValue,
        $searchValue,
        $searchValue,
        $searchValue,
        $searchValue
    ];
}

// Get total records and status counts
$countSql = "
    SELECT
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending_total,
        SUM(status = 'active') AS active_total,
        SUM(status = 'inactive') AS inactive_total,
        SUM(status = 'rejected') AS rejected_total
    FROM employers
    $whereSql
";

$countStmt = $pdo->prepare($countSql);
$countStmt->execute($params);

$statistics = $countStmt->fetch(PDO::FETCH_ASSOC);

$totalEmployers = (int)($statistics['total'] ?? 0);
$pendingCount = (int)($statistics['pending_total'] ?? 0);
$activeCount = (int)($statistics['active_total'] ?? 0);
$inactiveCount = (int)($statistics['inactive_total'] ?? 0);
$rejectedCount = (int)($statistics['rejected_total'] ?? 0);

// Calculate pagination
$totalPages = max(
    1,
    (int)ceil($totalEmployers / $recordsPerPage)
);

if ($page > $totalPages) {
    $page = $totalPages;
}

$offset = ($page - 1) * $recordsPerPage;

// Get employers for the current page only
$sql = "
    SELECT
        id,
        employer_type,
        company_name,
        contact_person,
        email,
        phone,
        country,
        status,
        created_at
    FROM employers
    $whereSql
    ORDER BY id DESC
    LIMIT $recordsPerPage OFFSET $offset
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$employers = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Records currently displayed
$firstRecord = $totalEmployers > 0
    ? $offset + 1
    : 0;

$lastRecord = min(
    $offset + $recordsPerPage,
    $totalEmployers
);

// Build pagination URL
function employerPageUrl($pageNumber, $searchValue)
{
    $params = [
        'page' => $pageNumber,
        'partial' => 1
    ];

    if ($searchValue !== '') {
        $params['search'] = $searchValue;
    }

    return 'employers.php?' . http_build_query($params);
}
?>

<style>
.employers-content {
    width: 100%;
    color: #263238;
}

.employers-content * {
    box-sizing: border-box;
}

.employers-header {
    margin-bottom: 22px;
}

.employers-header h1 {
    color: #102b50;
    font-size: 25px;
    margin-bottom: 7px;
}

.employers-header p,
.employers-count {
    color: #64748b;
}

.employer-stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 15px;
    margin-bottom: 22px;
}

.employer-stat-card {
    background: #fff;
    padding: 14px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    border-bottom: 3px solid #D4AF37;
}

.employer-stat-card h3 {
    color: #64748b;
    font-size: 13px;
    margin-bottom: 9px;
}

.employer-stat-card p {
    color: #102b50;
    font-size: 25px;
    font-weight: bold;
}

.employer-stat-card.pending-card {
    border-color: #e5a000;
}

.employer-stat-card.active-card {
    border-color: #15803d;
}

.employer-stat-card.inactive-card {
    border-color: #b42318;
}

.employers-card {
    background: #fff;
    padding: 22px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.employers-card h2 {
    color: #102b50;
    margin-bottom: 18px;
    font-size: 19px;
}

/* Messages */
.employer-message {
    background: #dcfce7;
    color: #166534;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.employer-error {
    background: #fee2e2;
    color: #991b1b;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

/* Search */
.employer-search-form {
    display: flex;
    gap: 10px;
    margin-bottom: 18px;
    max-width: 500px;
}

.employer-search-input {
    width: 100%;
    padding: 11px 14px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    outline: none;
    font-size: 14px;
}

.employer-search-input:focus {
    border-color: #0B3B70;
    box-shadow: 0 0 0 2px rgba(11,59,112,0.1);
}

/* Table */
.employers-count {
    margin-bottom: 15px;
    font-size: 13px;
}

.employers-table-wrapper {
    width: 100%;
    overflow-x: auto;
}

.employers-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 1050px;
}

.employers-table th,
.employers-table td {
    padding: 13px 11px;
    border-bottom: 1px solid #eee;
    text-align: left;
    font-size: 13px;
}

.employers-table th {
    background: #102b50;
    color: #fff;
}

.employers-table tr:hover {
    background: #f8fafc;
}

.employer-name-link {
    background: none;
    border: 0;
    padding: 0;
    font: inherit;
    color: #0B3B70;
    font-weight: 600;
    text-transform: uppercase;
    cursor: pointer;
}

.employer-name-link:hover {
    color: #D4AF37;
    text-decoration: underline;
}

/* Status labels */
.employer-status {
    display: inline-block;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
}

.employer-status.pending {
    background: #fff3cd;
    color: #856404;
}

.employer-status.active {
    background: #dcfce7;
    color: #166534;
}

.employer-status.inactive {
    background: #fee2e2;
    color: #991b1b;
}

.employer-status.rejected {
    background: #e2e8f0;
    color: #334155;
}

/* Action buttons */
.employer-action {
    display: inline-block;
    padding: 8px 10px;
    margin: 2px;
    border: none;
    border-radius: 5px;
    color: #fff;
    cursor: pointer;
    font-size: 12px;
    white-space: nowrap;
}

.employer-activate {
    background: #15803d;
}

.employer-deactivate {
    background: #b42318;
}

/* No data */
.employer-no-data {
    text-align: center !important;
    padding: 25px !important;
    color: #64748b;
}

/* Pagination */
.employer-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 22px;
}

.employer-pagination-info {
    color: #64748b;
    font-size: 13px;
}

.employer-pagination-links {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
}

.employer-page-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 36px;
    height: 36px;
    padding: 0 10px;
    border: 1px solid #dbe2ea;
    border-radius: 6px;
    background: #fff;
    color: #0B3B70;
    text-decoration: none;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
}

.employer-page-link:hover {
    background: #EAF2FA;
    border-color: #0B3B70;
}

.employer-page-link.active {
    background: #0B3B70;
    color: #fff;
    border-color: #0B3B70;
}

.employer-page-link.disabled {
    color: #a0aab7;
    background: #f1f5f9;
    cursor: not-allowed;
    pointer-events: none;
}

.employer-page-dots {
    padding: 0 5px;
    color: #64748b;
}

/* Employer profile modal */
#employerModal {
    display: none;
    position: fixed;
    z-index: 99999;
    inset: 0;
    background: rgba(5, 25, 50, 0.65);
    justify-content: center;
    align-items: center;
    padding: 20px;
}

#employerModal .modal-content {
    background: #fff;
    width: 100%;
    max-width: 700px;
    max-height: 85vh;
    overflow-y: auto;
    border-radius: 12px;
    padding: 25px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.2);
}

#employerModal .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid #e5eaf1;
    padding-bottom: 15px;
    margin-bottom: 18px;
}

#employerModal .modal-header h2 {
    color: #073b78;
    font-size: 20px;
    text-transform: uppercase;
}

#employerModal .modal-body {
    line-height: 1.7;
    color: #475569;
    max-height: 60vh;
    overflow-y: auto;
}

#employerModal .modal-x {
    background: none;
    border: none;
    font-size: 28px;
    color: #073b78;
    cursor: pointer;
}

#employerModal .modal-footer {
    display: flex;
    justify-content: flex-end;
    margin-top: 20px;
}

#employerModal .close-btn {
    background: #073b78;
    color: #fff;
    border: none;
    padding: 11px 25px;
    border-radius: 6px;
    cursor: pointer;
    font-weight: bold;
}

/* Responsive */
@media (max-width: 850px) {
    .employer-stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 600px) {
    .employers-card {
        padding: 12px;
    }

    .employer-stats {
        grid-template-columns: 1fr 1fr;
    }

    .employer-pagination {
        flex-direction: column;
        align-items: flex-start;
    }
}
</style>

<div class="employers-content">

    <div class="employers-header">
        <h1>Manage Employers</h1>
        <p>View, search and manage registered Employers.</p>
    </div>

    <!-- Summary cards -->
    <div class="employer-stats">

        <div class="employer-stat-card">
            <h3>Total Employers</h3>
            <p><?= $totalEmployers ?></p>
        </div>

        <div class="employer-stat-card pending-card">
            <h3>Pending</h3>
            <p><?= $pendingCount ?></p>
        </div>

        <div class="employer-stat-card active-card">
            <h3>Active</h3>
            <p><?= $activeCount ?></p>
        </div>

        <div class="employer-stat-card inactive-card">
            <h3>Inactive</h3>
            <p><?= $inactiveCount ?></p>
        </div>

    </div>

    <div class="employers-card">

        <h2>Registered Employers</h2>

        <?php if ($message !== ''): ?>
            <div class="employer-message">
                <?= htmlspecialchars($message) ?>
            </div>
        <?php endif; ?>

        <?php if ($error !== ''): ?>
            <div class="employer-error">
                <?= htmlspecialchars($error) ?>
            </div>
        <?php endif; ?>

        <!-- Search -->
        <form
            method="GET"
            action="employers.php"
            class="employer-search-form"
            id="employerSearchForm"
        >
            <input
                type="search"
                name="search"
                id="employerSearch"
                class="employer-search-input"
                placeholder="Search by company, contact, email, phone or country..."
                value="<?= htmlspecialchars($search) ?>"
                autocomplete="off"
            >
        </form>

        <p class="employers-count">
            Showing
            <strong><?= $firstRecord ?>–<?= $lastRecord ?></strong>
            of
            <strong><?= $totalEmployers ?></strong>
            Employers
        </p>

        <!-- Employers table -->
        <div class="employers-table-wrapper">

            <table class="employers-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Employer / Company</th>
                        <th>Contact Person</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Country</th>
                        <th>Status</th>
                        <th>Registration Date</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (!empty($employers)): ?>

                    <?php foreach ($employers as $employer): ?>

                        <tr>

                            <td>
                                <?= (int)$employer['id'] ?>
                            </td>

                            <td>
                                <button
                                    type="button"
                                    class="employer-name-link"
                                    onclick="openEmployerProfile(<?= (int)$employer['id'] ?>)"
                                >
                                    <?= htmlspecialchars(
                                        $employer['company_name']
                                        ?: $employer['contact_person']
                                    ) ?>
                                </button>
                            </td>

                            <td>
                                <?= htmlspecialchars($employer['contact_person'] ?? '') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($employer['email'] ?? '') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($employer['phone'] ?? '') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($employer['country'] ?? '') ?>
                            </td>

                            <td>
                                <span class="employer-status <?= htmlspecialchars($employer['status']) ?>">
                                    <?= htmlspecialchars(ucfirst($employer['status'])) ?>
                                </span>
                            </td>

                            <td>
                                <?= htmlspecialchars($employer['created_at'] ?? '') ?>
                            </td>

                            <td>

                                <form
                                    method="POST"
                                    action="employers.php"
                                    class="employer-status-form"
                                >

                                    <input
                                        type="hidden"
                                        name="csrf_token"
                                        value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="employer_id"
                                        value="<?= (int)$employer['id'] ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="search"
                                        value="<?= htmlspecialchars($search) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="page"
                                        value="<?= $page ?>"
                                    >

                                    <?php if ($employer['status'] === 'pending'): ?>

                                        <button
                                            type="submit"
                                            name="new_status"
                                            value="active"
                                            class="employer-action employer-activate"
                                            onclick="return confirm('Approve this Employer account?')"
                                        >
                                            Approve
                                        </button>

                                        <button
                                            type="submit"
                                            name="new_status"
                                            value="rejected"
                                            class="employer-action employer-deactivate"
                                            onclick="return confirm('Reject this Employer account?')"
                                        >
                                            Reject
                                        </button>

                                    <?php elseif ($employer['status'] === 'active'): ?>

                                        <button
                                            type="submit"
                                            name="new_status"
                                            value="inactive"
                                            class="employer-action employer-deactivate"
                                            onclick="return confirm('Deactivate this Employer account?')"
                                        >
                                            Deactivate
                                        </button>

                                    <?php elseif ($employer['status'] === 'inactive'): ?>

                                        <button
                                            type="submit"
                                            name="new_status"
                                            value="active"
                                            class="employer-action employer-activate"
                                            onclick="return confirm('Activate this Employer account?')"
                                        >
                                            Activate
                                        </button>

                                    <?php elseif ($employer['status'] === 'rejected'): ?>

                                        <span class="employer-action employer-deactivate">
                                            Rejected
                                        </span>

                                    <?php endif; ?>

                                </form>

                            </td>

                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="9" class="employer-no-data">
                            No Employers Found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

        <!-- Pagination -->
        <?php if ($totalEmployers > 0 && $totalPages > 1): ?>

            <div class="employer-pagination">

                <div class="employer-pagination-info">
                    Page <?= $page ?> of <?= $totalPages ?>
                </div>

                <div class="employer-pagination-links">

                    <!-- Previous -->
                    <?php if ($page > 1): ?>

                        <a
                            href="<?= htmlspecialchars(employerPageUrl($page - 1, $search)) ?>"
                            class="employer-page-link employer-pagination-link"
                        >
                            Previous
                        </a>

                    <?php else: ?>

                        <span class="employer-page-link disabled">
                            Previous
                        </span>

                    <?php endif; ?>

                    <!-- First page -->
                    <?php if ($page > 3): ?>

                        <a
                            href="<?= htmlspecialchars(employerPageUrl(1, $search)) ?>"
                            class="employer-page-link employer-pagination-link"
                        >
                            1
                        </a>

                        <?php if ($page > 4): ?>
                            <span class="employer-page-dots">...</span>
                        <?php endif; ?>

                    <?php endif; ?>

                    <!-- Nearby page numbers -->
                    <?php
                    $startPage = max(1, $page - 2);
                    $endPage = min($totalPages, $page + 2);

                    for ($i = $startPage; $i <= $endPage; $i++):
                    ?>

                        <?php if ($i === $page): ?>

                            <span class="employer-page-link active">
                                <?= $i ?>
                            </span>

                        <?php else: ?>

                            <a
                                href="<?= htmlspecialchars(employerPageUrl($i, $search)) ?>"
                                class="employer-page-link employer-pagination-link"
                            >
                                <?= $i ?>
                            </a>

                        <?php endif; ?>

                    <?php endfor; ?>

                    <!-- Last page -->
                    <?php if ($page < $totalPages - 2): ?>

                        <?php if ($page < $totalPages - 3): ?>
                            <span class="employer-page-dots">...</span>
                        <?php endif; ?>

                        <a
                            href="<?= htmlspecialchars(employerPageUrl($totalPages, $search)) ?>"
                            class="employer-page-link employer-pagination-link"
                        >
                            <?= $totalPages ?>
                        </a>

                    <?php endif; ?>

                    <!-- Next -->
                    <?php if ($page < $totalPages): ?>

                        <a
                            href="<?= htmlspecialchars(employerPageUrl($page + 1, $search)) ?>"
                            class="employer-page-link employer-pagination-link"
                        >
                            Next
                        </a>

                    <?php else: ?>

                        <span class="employer-page-link disabled">
                            Next
                        </span>

                    <?php endif; ?>

                </div>

            </div>

        <?php endif; ?>

    </div>

</div>

<!-- Employer profile modal -->
<div class="modal" id="employerModal">

    <div class="modal-content">

        <div class="modal-header">

            <h2 id="employerModalTitle">
                Employer Profile
            </h2>

            <button
                type="button"
                class="modal-x"
                onclick="closeEmployerProfile()"
                aria-label="Close"
            >
                &times;
            </button>

        </div>

        <div class="modal-body" id="employerModalBody">
            Loading Employer Information...
        </div>

        <div class="modal-footer">

            <button
                type="button"
                class="close-btn"
                onclick="closeEmployerProfile()"
            >
                Close
            </button>

        </div>

    </div>

</div>
