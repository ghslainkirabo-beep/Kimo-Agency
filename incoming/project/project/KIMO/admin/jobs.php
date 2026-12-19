
<?php
session_start();

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

require_once "../config/database.php";

// CSRF Token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Detect Dashboard AJAX request
$isPartial = (
    ($_GET['partial'] ?? '') === '1' ||
    ($_POST['partial'] ?? '') === '1'
);

$message = "";
$error = "";

// Get Search, Status and Page
$search = trim($_GET['search'] ?? $_POST['search'] ?? '');

$allowedFilters = [
    'all',
    'pending',
    'published',
    'rejected',
    'closed'
];

$statusFilter = $_GET['status'] ?? $_POST['status'] ?? 'all';

if (!in_array($statusFilter, $allowedFilters, true)) {
    $statusFilter = 'all';
}

$page = filter_var(
    $_GET['page'] ?? $_POST['page'] ?? 1,
    FILTER_VALIDATE_INT
);

if (!$page || $page < 1) {
    $page = 1;
}

$recordsPerPage = 2;

// Update Job Status
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    if (
        !isset($_POST['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
    ) {

        $error = "Invalid request. Please try again.";

    } else {

        $jobId = (int)($_POST['job_id'] ?? 0);
        $newStatus = $_POST['new_status'] ?? '';

        $allowedStatuses = [
            'pending',
            'published',
            'rejected',
            'closed'
        ];

        if (
            $jobId > 0 &&
            in_array($newStatus, $allowedStatuses, true)
        ) {

            $update = $pdo->prepare("
                UPDATE jobs
                SET status = ?
                WHERE id = ?
            ");

            $update->execute([$newStatus, $jobId]);

            if ($update->rowCount() > 0) {
                $message = "Job status updated successfully.";
            } else {
                $check = $pdo->prepare("
                    SELECT id FROM jobs WHERE id = ?
                ");
                $check->execute([$jobId]);

                if ($check->fetch()) {
                    $message = "Job status remains unchanged.";
                } else {
                    $error = "Job vacancy not found.";
                }
            }

        } else {
            $error = "Invalid Job Vacancy information.";
        }
    }
}

// Build Search Conditions
$where = [];
$params = [];

if ($search !== '') {

    $where[] = "(
        j.job_title LIKE ?
        OR j.job_category LIKE ?
        OR j.location LIKE ?
        OR e.company_name LIKE ?
        OR e.contact_person LIKE ?
        OR e.email LIKE ?
    )";

    $searchValue = '%' . $search . '%';

    $params = [
        $searchValue,
        $searchValue,
        $searchValue,
        $searchValue,
        $searchValue,
        $searchValue
    ];
}

// Status Filter
if ($statusFilter !== 'all') {

    $where[] = "j.status = ?";

    $params[] = $statusFilter;
}

$whereSql = '';

if (!empty($where)) {
    $whereSql = 'WHERE ' . implode(' AND ', $where);
}

// Count Total Matching Jobs
$countStmt = $pdo->prepare("
    SELECT COUNT(*)
    FROM jobs j
    LEFT JOIN employers e
        ON j.employer_id = e.id
    $whereSql
");

$countStmt->execute($params);

$totalJobs = (int)$countStmt->fetchColumn();

// Calculate Pagination
$totalPages = (int)ceil($totalJobs / $recordsPerPage);

if ($totalPages > 0 && $page > $totalPages) {
    $page = $totalPages;
}

$offset = ($page - 1) * $recordsPerPage;

// Fetch Jobs
$stmt = $pdo->prepare("
    SELECT
        j.id,
        j.employer_id,
        j.job_title,
        j.job_category,
        j.job_description,
        j.requirements,
        j.location,
        j.employment_type,
        j.salary,
        j.application_deadline,
        j.status,
        j.created_at,

        e.employer_type,
        e.company_name,
        e.contact_person,
        e.email,
        e.phone,
        e.status AS employer_status,

        COALESCE(
            NULLIF(e.company_name, ''),
            e.contact_person,
            'Unknown Employer'
        ) AS employer_name

    FROM jobs j

    LEFT JOIN employers e
        ON j.employer_id = e.id

    $whereSql

    ORDER BY j.created_at DESC

    LIMIT $recordsPerPage OFFSET $offset
");

$stmt->execute($params);

$jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Display Range
$firstRecord = $totalJobs > 0
    ? $offset + 1
    : 0;

$lastRecord = min(
    $offset + $recordsPerPage,
    $totalJobs
);

// Pagination URL
function jobPageUrl($pageNumber, $searchValue, $statusValue) {

    $parameters = [
        'page' => $pageNumber,
        'partial' => 1
    ];

    if ($searchValue !== '') {
        $parameters['search'] = $searchValue;
    }

    if ($statusValue !== 'all') {
        $parameters['status'] = $statusValue;
    }

    return 'jobs.php?' . http_build_query($parameters);
}

// HTML Escape Helper
function jobEscape($value) {
    return htmlspecialchars(
        (string)($value ?? ''),
        ENT_QUOTES,
        'UTF-8'
    );
}
?>

<style>
.jobs-content {
    width: 100%;
    color: #263238;
}

.jobs-content * {
    box-sizing: border-box;
}

.jobs-header {
    margin-bottom: 22px;
}

.jobs-header h1 {
    color: #102b50;
    font-size: 25px;
    margin-bottom: 7px;
}

.jobs-header p {
    color: #64748b;
    line-height: 1.5;
}

.jobs-card {
    background: white;
    padding: 22px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.jobs-message {
    background: #dcfce7;
    color: #166534;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.jobs-error {
    background: #fee2e2;
    color: #991b1b;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.jobs-filters {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
    flex-wrap: wrap;
}

.jobs-filters input {
    flex: 1;
    min-width: 180px;
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 6px;
}

.jobs-filters select {
    min-width: 160px;
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: white;
}

.jobs-filters button {
    background: #102b50;
    color: white;
    border: none;
    padding: 12px 20px;
    border-radius: 6px;
    cursor: pointer;
}

.jobs-count {
    margin-bottom: 18px;
    color: #64748b;
    font-size: 14px;
}

.jobs-table-wrapper {
    width: 100%;
    overflow-x: auto;
}

.jobs-table {
    width: 100%;
    min-width: 1150px;
    border-collapse: collapse;
}

.jobs-table th,
.jobs-table td {
    padding: 13px 12px;
    border-bottom: 1px solid #eee;
    text-align: left;
    font-size: 13px;
    vertical-align: middle;
}

.jobs-table th {
    background: #102b50;
    color: white;
}

.jobs-table tr:hover {
    background: #f8fafc;
}

.job-status {
    display: inline-block;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
    white-space: nowrap;
}

.job-status.pending {
    background: #fff3cd;
    color: #856404;
}

.job-status.published {
    background: #dcfce7;
    color: #166534;
}

.job-status.rejected {
    background: #fee2e2;
    color: #991b1b;
}

.job-status.closed {
    background: #e2e3e5;
    color: #383d41;
}

.job-action-form {
    display: inline-block;
    margin: 2px;
}

.job-action {
    border: none;
    padding: 8px 11px;
    border-radius: 5px;
    color: white;
    font-size: 12px;
    cursor: pointer;
}

.job-approve {
    background: #15803d;
}

.job-reject {
    background: #b42318;
}

.job-close {
    background: #64748b;
}

.job-details {
    margin-top: 8px;
    min-width: 230px;
}

.job-details summary {
    color: #0B3B70;
    font-weight: bold;
    cursor: pointer;
    font-size: 12px;
}

.job-details-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 12px;
    margin-top: 8px;
    white-space: normal;
    line-height: 1.6;
    max-width: 350px;
    overflow-wrap: anywhere;
}

.job-details-box p {
    margin-bottom: 8px;
}

.job-details-box strong {
    color: #102b50;
}

.jobs-empty {
    text-align: center;
    padding: 35px;
    color: #64748b;
}

.jobs-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 22px;
}

.jobs-pagination-info {
    color: #64748b;
    font-size: 13px;
}

.jobs-pagination-links {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
}

.jobs-pagination-links a,
.jobs-pagination-links span {
    min-width: 36px;
    height: 36px;
    padding: 0 10px;
    display: inline-flex;
    justify-content: center;
    align-items: center;
    border: 1px solid #dbe2ea;
    border-radius: 5px;
    text-decoration: none;
    color: #102b50;
    font-size: 13px;
    background: white;
}

.jobs-pagination-links a:hover {
    background: #eaf2fa;
    border-color: #0B3B70;
}

.jobs-pagination-links a.current {
    background: #0B3B70;
    color: white;
    border-color: #0B3B70;
}

.jobs-pagination-links a.disabled {
    pointer-events: none;
    opacity: 0.4;
}

.jobs-pagination-links span {
    border: none;
    background: transparent;
}

@media(max-width: 650px) {
    .jobs-card {
        padding: 12px;
    }

    .jobs-filters {
        flex-direction: column;
    }

    .jobs-filters input,
    .jobs-filters select,
    .jobs-filters button {
        width: 100%;
    }

    .jobs-pagination {
        flex-direction: column;
        align-items: flex-start;
    }
}
</style>

<div class="jobs-content">

    <div class="jobs-header">
        <h1>Manage Job Vacancies</h1>
        <p>Review, approve and manage job vacancies submitted by Employers.</p>
    </div>

    <div class="jobs-card">

        <?php if ($message): ?>
            <div class="jobs-message">
                <?= jobEscape($message) ?>
            </div>
        <?php endif; ?>

        <?php if ($error): ?>
            <div class="jobs-error">
                <?= jobEscape($error) ?>
            </div>
        <?php endif; ?>

        <form method="GET" action="jobs.php" class="jobs-filters">

            <input
                type="text"
                id="jobSearch"
                name="search"
                placeholder="Search job title, company, category or location..."
                value="<?= jobEscape($search) ?>"
                autocomplete="off"
            >

            <select name="status" id="jobStatusFilter">

                <option value="all"
                    <?= $statusFilter === 'all' ? 'selected' : '' ?>>
                    All Jobs
                </option>

                <option value="pending"
                    <?= $statusFilter === 'pending' ? 'selected' : '' ?>>
                    Pending
                </option>

                <option value="published"
                    <?= $statusFilter === 'published' ? 'selected' : '' ?>>
                    Published
                </option>

                <option value="rejected"
                    <?= $statusFilter === 'rejected' ? 'selected' : '' ?>>
                    Rejected
                </option>

                <option value="closed"
                    <?= $statusFilter === 'closed' ? 'selected' : '' ?>>
                    Closed
                </option>

            </select>

            <button type="submit">Search</button>

        </form>

        <p class="jobs-count">
            Total Job Vacancies Found:
            <strong><?= number_format($totalJobs) ?></strong>
        </p>

        <div class="jobs-table-wrapper">

            <table class="jobs-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Job Title</th>
                        <th>Company / Employer</th>
                        <th>Category</th>
                        <th>Location</th>
                        <th>Employment Type</th>
                        <th>Salary</th>
                        <th>Status</th>
                        <th>Date Posted</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (count($jobs) > 0): ?>

                    <?php foreach ($jobs as $job): ?>

                        <?php
                        $currentStatus = $job['status'] ?? 'pending';
                        ?>

                        <tr>

                            <td>
                                <?= (int)$job['id'] ?>
                            </td>

                            <td>
                                <strong>
                                    <?= jobEscape($job['job_title']) ?>
                                </strong>

                                <details class="job-details">

                                    <summary>View Job Details</summary>

                                    <div class="job-details-box">

                                        <p>
                                            <strong>Description:</strong><br>
                                            <?= nl2br(jobEscape($job['job_description'])) ?>
                                        </p>

                                        <p>
                                            <strong>Requirements:</strong><br>
                                            <?= nl2br(jobEscape($job['requirements'] ?: 'Not provided')) ?>
                                        </p>

                                        <p>
                                            <strong>Application Deadline:</strong><br>
                                            <?= jobEscape($job['application_deadline'] ?: 'Not specified') ?>
                                        </p>

                                        <p>
                                            <strong>Employer Email:</strong><br>
                                            <?= jobEscape($job['email'] ?: 'Not available') ?>
                                        </p>

                                        <p>
                                            <strong>Employer Phone:</strong><br>
                                            <?= jobEscape($job['phone'] ?: 'Not available') ?>
                                        </p>

                                        <p>
                                            <strong>Employer Account Status:</strong><br>
                                            <?= jobEscape(ucfirst($job['employer_status'] ?? 'Unknown')) ?>
                                        </p>

                                    </div>

                                </details>
                            </td>

                            <td>
                                <?= jobEscape($job['employer_name']) ?>
                            </td>

                            <td>
                                <?= jobEscape($job['job_category']) ?>
                            </td>

                            <td>
                                <?= jobEscape($job['location']) ?>
                            </td>

                            <td>
                                <?= jobEscape($job['employment_type']) ?>
                            </td>

                            <td>
                                <?= jobEscape($job['salary'] ?: 'Not specified') ?>
                            </td>

                            <td>
                                <span class="job-status <?= jobEscape($currentStatus) ?>">
                                    <?= jobEscape(ucfirst($currentStatus)) ?>
                                </span>
                            </td>

                            <td>
                                <?= jobEscape(date(
                                    'd M Y',
                                    strtotime($job['created_at'])
                                )) ?>
                            </td>

                            <td>

                                <?php if ($currentStatus !== 'published'): ?>

                                    <form
                                        method="POST"
                                        action="jobs.php"
                                        class="job-action-form"
                                        onsubmit="return confirm('Are you sure you want to approve this job?');"
                                    >

                                        <input type="hidden"
                                            name="csrf_token"
                                            value="<?= jobEscape($_SESSION['csrf_token']) ?>">

                                        <input type="hidden"
                                            name="job_id"
                                            value="<?= (int)$job['id'] ?>">

                                        <input type="hidden"
                                            name="new_status"
                                            value="published">

                                        <input type="hidden"
                                            name="search"
                                            value="<?= jobEscape($search) ?>">

                                        <input type="hidden"
                                            name="status"
                                            value="<?= jobEscape($statusFilter) ?>">

                                        <input type="hidden"
                                            name="page"
                                            value="<?= (int)$page ?>">

                                        <button type="submit"
                                            class="job-action job-approve">
                                            Approve
                                        </button>

                                    </form>

                                <?php endif; ?>

                                <?php if ($currentStatus !== 'rejected'): ?>

                                    <form
                                        method="POST"
                                        action="jobs.php"
                                        class="job-action-form"
                                        onsubmit="return confirm('Are you sure you want to reject this job?');"
                                    >

                                        <input type="hidden"
                                            name="csrf_token"
                                            value="<?= jobEscape($_SESSION['csrf_token']) ?>">

                                        <input type="hidden"
                                            name="job_id"
                                            value="<?= (int)$job['id'] ?>">

                                        <input type="hidden"
                                            name="new_status"
                                            value="rejected">

                                        <input type="hidden"
                                            name="search"
                                            value="<?= jobEscape($search) ?>">

                                        <input type="hidden"
                                            name="status"
                                            value="<?= jobEscape($statusFilter) ?>">

                                        <input type="hidden"
                                            name="page"
                                            value="<?= (int)$page ?>">

                                        <button type="submit"
                                            class="job-action job-reject">
                                            Reject
                                        </button>

                                    </form>

                                <?php endif; ?>

                                <?php if ($currentStatus === 'published'): ?>

                                    <form
                                        method="POST"
                                        action="jobs.php"
                                        class="job-action-form"
                                        onsubmit="return confirm('Are you sure you want to close this job?');"
                                    >

                                        <input type="hidden"
                                            name="csrf_token"
                                            value="<?= jobEscape($_SESSION['csrf_token']) ?>">

                                        <input type="hidden"
                                            name="job_id"
                                            value="<?= (int)$job['id'] ?>">

                                        <input type="hidden"
                                            name="new_status"
                                            value="closed">

                                        <input type="hidden"
                                            name="search"
                                            value="<?= jobEscape($search) ?>">

                                        <input type="hidden"
                                            name="status"
                                            value="<?= jobEscape($statusFilter) ?>">

                                        <input type="hidden"
                                            name="page"
                                            value="<?= (int)$page ?>">

                                        <button type="submit"
                                            class="job-action job-close">
                                            Close
                                        </button>

                                    </form>

                                <?php endif; ?>

                            </td>

                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="10" class="jobs-empty">
                            No Job Vacancies Found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

        <?php if ($totalPages > 1): ?>

            <div class="jobs-pagination">

                <div class="jobs-pagination-info">

                    Showing
                    <strong><?= $firstRecord ?></strong>
                    -
                    <strong><?= $lastRecord ?></strong>
                    of
                    <strong><?= number_format($totalJobs) ?></strong>
                    Job Vacancies

                </div>

                <div class="jobs-pagination-links">

                    <?php if ($page > 1): ?>

                        <a
                            href="<?= jobEscape(jobPageUrl($page - 1, $search, $statusFilter)) ?>"
                            class="job-pagination-link"
                        >
                            Previous
                        </a>

                    <?php else: ?>

                        <a class="disabled">Previous</a>

                    <?php endif; ?>

                    <?php
                    $startPage = max(1, $page - 2);
                    $endPage = min($totalPages, $page + 2);
                    ?>

                    <?php if ($startPage > 1): ?>

                        <a
                            href="<?= jobEscape(jobPageUrl(1, $search, $statusFilter)) ?>"
                            class="job-pagination-link"
                        >1</a>

                        <?php if ($startPage > 2): ?>
                            <span>...</span>
                        <?php endif; ?>

                    <?php endif; ?>

                    <?php for ($i = $startPage; $i <= $endPage; $i++): ?>

                        <a
                            href="<?= jobEscape(jobPageUrl($i, $search, $statusFilter)) ?>"
                            class="job-pagination-link <?= $i === $page ? 'current' : '' ?>"
                        >
                            <?= $i ?>
                        </a>

                    <?php endfor; ?>

                    <?php if ($endPage < $totalPages): ?>

                        <?php if ($endPage < $totalPages - 1): ?>
                            <span>...</span>
                        <?php endif; ?>

                        <a
                            href="<?= jobEscape(jobPageUrl($totalPages, $search, $statusFilter)) ?>"
                            class="job-pagination-link"
                        >
                            <?= $totalPages ?>
                        </a>

                    <?php endif; ?>

                    <?php if ($page < $totalPages): ?>

                        <a
                            href="<?= jobEscape(jobPageUrl($page + 1, $search, $statusFilter)) ?>"
                            class="job-pagination-link"
                        >
                            Next
                        </a>

                    <?php else: ?>

                        <a class="disabled">Next</a>

                    <?php endif; ?>

                </div>

            </div>

        <?php endif; ?>

    </div>

</div>
