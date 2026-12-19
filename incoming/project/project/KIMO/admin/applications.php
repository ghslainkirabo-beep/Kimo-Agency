
<?php
session_start();

require_once "../config/database.php";

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

// CSRF Token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$csrfToken = $_SESSION['csrf_token'];

// Pagination
$limit = 2;
$page = max(1, (int)($_GET['page'] ?? 1));
$offset = ($page - 1) * $limit;

// Search and status filter
$search = trim($_GET['search'] ?? '');
$status = trim($_GET['status'] ?? '');

$allowedStatuses = [
    'pending',
    'reviewed',
    'shortlisted',
    'rejected',
    'hired'
];

if (!in_array($status, $allowedStatuses, true)) {
    $status = '';
}

// Build WHERE conditions
$where = [];
$params = [];

if ($search !== '') {
    $where[] = "(
        job_seekers.first_name LIKE :search1
        OR job_seekers.last_name LIKE :search2
        OR job_seekers.email LIKE :search3
        OR job_seekers.phone LIKE :search4
        OR jobs.job_title LIKE :search5
        OR employers.company_name LIKE :search6
    )";

    $keyword = "%{$search}%";

    for ($i = 1; $i <= 6; $i++) {
        $params["search$i"] = $keyword;
    }
}

if ($status !== '') {
    $where[] = "applications.status = :status";
    $params['status'] = $status;
}

$whereSQL = $where
    ? "WHERE " . implode(" AND ", $where)
    : "";

// Total Applications
$countSQL = "
    SELECT COUNT(*)
    FROM applications
    INNER JOIN jobs
        ON applications.job_id = jobs.id
    INNER JOIN job_seekers
        ON applications.job_seeker_id = job_seekers.id
    LEFT JOIN employers
        ON jobs.employer_id = employers.id
    $whereSQL
";

$countStmt = $pdo->prepare($countSQL);
$countStmt->execute($params);

$totalApplications = (int)$countStmt->fetchColumn();

$totalPages = max(1, (int)ceil($totalApplications / $limit));

if ($page > $totalPages) {
    $page = $totalPages;
    $offset = ($page - 1) * $limit;
}

// Fetch Applications
$sql = "
    SELECT
        applications.id AS application_id,
        applications.cover_letter,
        applications.status AS application_status,
        applications.applied_at,

        jobs.job_title,

        employers.company_name,

        job_seekers.first_name,
        job_seekers.last_name,
        job_seekers.email,
        job_seekers.phone,
        job_seekers.education,
        job_seekers.cv_path

    FROM applications

    INNER JOIN jobs
        ON applications.job_id = jobs.id

    INNER JOIN job_seekers
        ON applications.job_seeker_id = job_seekers.id

    LEFT JOIN employers
        ON jobs.employer_id = employers.id

    $whereSQL

    ORDER BY applications.applied_at DESC

    LIMIT $limit OFFSET $offset
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$applications = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Summary counts
$summarySQL = "
    SELECT
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending,
        SUM(status = 'reviewed') AS reviewed,
        SUM(status = 'shortlisted') AS shortlisted,
        SUM(status = 'rejected') AS rejected,
        SUM(status = 'hired') AS hired
    FROM applications
";

$summary = $pdo->query($summarySQL)->fetch(PDO::FETCH_ASSOC);

// Pagination URL
function applicationPageUrl($page, $search, $status) {
    return 'applications.php?' . http_build_query([
        'partial' => 1,
        'page' => $page,
        'search' => $search,
        'status' => $status
    ]);
}
?>

<style>
.applications-page {
    color: #18304f;
    width: 100%;
}

.applications-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 22px;
}

.applications-header h2 {
    color: #0B3B70;
    font-size: 25px;
    margin-bottom: 5px;
}

.applications-header p {
    color: #64748b;
    font-size: 13px;
}

.application-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 12px;
    margin-bottom: 22px;
}

.application-stat {
    background: white;
    padding: 16px;
    border-radius: 9px;
    border: 1px solid #e5eaf1;
}

.application-stat h3 {
    font-size: 24px;
    color: #0B3B70;
    margin-bottom: 5px;
}

.application-stat p {
    color: #64748b;
    font-size: 12px;
}

.application-controls {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 17px;
}

.application-controls input,
.application-controls select {
    padding: 11px 13px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: white;
    outline: none;
    font-size: 13px;
}

.application-controls input {
    flex: 1;
    min-width: 220px;
}

.application-controls select {
    min-width: 170px;
}

.application-table-wrapper {
    background: white;
    border-radius: 9px;
    overflow-x: auto;
    border: 1px solid #e5eaf1;
}

.application-table {
    width: 100%;
    min-width: 1100px;
    border-collapse: collapse;
}

.application-table th {
    background: #0B3B70;
    color: white;
    padding: 14px 12px;
    text-align: left;
    font-size: 11px;
    text-transform: uppercase;
}

.application-table td {
    padding: 13px 12px;
    border-bottom: 1px solid #e8edf3;
    font-size: 12px;
    vertical-align: middle;
}

.application-table tbody tr:hover {
    background: #f8faff;
}

.applicant-name {
    color: #0B3B70;
    font-weight: bold;
    font-size: 13px;
}

.applicant-email {
    color: #64748b;
    font-size: 11px;
    margin-top: 4px;
}

.application-badge {
    display: inline-block;
    padding: 6px 9px;
    border-radius: 20px;
    font-size: 10px;
    font-weight: bold;
    text-transform: capitalize;
}

.application-pending {
    background: #fff2cc;
    color: #805b00;
}

.application-reviewed {
    background: #dbeafe;
    color: #1d4ed8;
}

.application-shortlisted {
    background: #ede9fe;
    color: #6d28d9;
}

.application-rejected {
    background: #fee2e2;
    color: #b91c1c;
}

.application-hired {
    background: #dcfce7;
    color: #15803d;
}

.application-action {
    display: inline-block;
    padding: 8px 10px;
    border-radius: 5px;
    text-decoration: none;
    font-size: 11px;
    font-weight: bold;
    margin: 2px;
    border: none;
    cursor: pointer;
}

.application-details-btn {
    background: #e8eff9;
    color: #0B3B70;
}

.application-cv-btn {
    background: #0B3B70;
    color: white;
}

.application-letter-btn {
    background: #f5e8b5;
    color: #624a00;
}

.application-empty {
    padding: 35px;
    text-align: center;
    color: #64748b;
    background: white;
}

.application-pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 20px;
}

.application-pagination a,
.application-pagination span {
    padding: 8px 12px;
    border-radius: 5px;
    border: 1px solid #dce3ed;
    color: #0B3B70;
    text-decoration: none;
    font-size: 12px;
}

.application-pagination a:hover,
.application-pagination .current {
    background: #0B3B70;
    color: white;
}

.application-modal {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: rgba(0,0,0,.6);
    justify-content: center;
    align-items: center;
    padding: 20px;
}

.application-modal-content {
    background: white;
    padding: 24px;
    width: 100%;
    max-width: 600px;
    border-radius: 10px;
}

.application-modal-content h3 {
    color: #0B3B70;
    margin-bottom: 15px;
}

.application-modal-body {
    max-height: 350px;
    overflow-y: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.7;
    color: #475569;
    margin-bottom: 20px;
}

.application-modal-content button {
    background: #0B3B70;
    color: white;
    border: none;
    padding: 10px 25px;
    border-radius: 5px;
    cursor: pointer;
}
.admin-application-status-form {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 115px;
}

.admin-status-select {
    width: 100%;
    padding: 7px;
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    font-size: 11px;
    background: white;
}

.admin-status-update-btn {
    background: #0B3B70;
    color: white;
    border: none;
    padding: 7px 10px;
    border-radius: 5px;
    cursor: pointer;
    font-size: 11px;
    font-weight: bold;
}

.admin-status-update-btn:hover {
    background: #062647;
}

@media(max-width:600px) {
    .application-stat {
        padding: 12px;
    }
}
</style>

<div class="applications-page">

    <div class="applications-header">
        <div>
            <h2>Applications Management</h2>
            <p>Review and manage all job applications submitted to KIMO.</p>
        </div>
    </div>

    <div class="application-stats">

        <div class="application-stat">
            <h3><?= (int)($summary['total'] ?? 0) ?></h3>
            <p>Total Applications</p>
        </div>

        <div class="application-stat">
            <h3><?= (int)($summary['pending'] ?? 0) ?></h3>
            <p>Pending</p>
        </div>

        <div class="application-stat">
            <h3><?= (int)($summary['reviewed'] ?? 0) ?></h3>
            <p>Reviewed</p>
        </div>

        <div class="application-stat">
            <h3><?= (int)($summary['shortlisted'] ?? 0) ?></h3>
            <p>Shortlisted</p>
        </div>

        <div class="application-stat">
            <h3><?= (int)($summary['rejected'] ?? 0) ?></h3>
            <p>Rejected</p>
        </div>

        <div class="application-stat">
            <h3><?= (int)($summary['hired'] ?? 0) ?></h3>
            <p>Hired</p>
        </div>

    </div>

    <form method="GET" action="applications.php"
          class="application-controls">

        <input type="hidden" name="partial" value="1">

        <input
            type="text"
            name="search"
            id="applicationSearch"
            value="<?= htmlspecialchars($search) ?>"
            placeholder="Search applicant, email, phone, job or company..."
        >

        <select name="status" id="applicationStatusFilter">
            <option value="">All Statuses</option>

            <?php foreach ($allowedStatuses as $item): ?>
                <option
                    value="<?= htmlspecialchars($item) ?>"
                    <?= $status === $item ? 'selected' : '' ?>
                >
                    <?= ucfirst($item) ?>
                </option>
            <?php endforeach; ?>
        </select>

    </form>

    <div class="application-table-wrapper">

        <?php if ($applications): ?>

            <table class="application-table">

                <thead>
                    <tr>
                        <th>Applicant</th>
                        <th>Phone</th>
                        <th>Job Title</th>
                        <th>Company</th>
                        <th>Date Applied</th>
                       <th>Status</th>
                      <th>Manage Status</th>
                      <th>Cover Letter</th>
                        <th>CV</th>
                        <th>Details</th>
                    </tr>
                </thead>

                <tbody>

                <?php foreach ($applications as $application): ?>

                    <?php
                    $appStatus = strtolower($application['application_status']);
                    $safeStatus = preg_replace('/[^a-z0-9_-]/', '', $appStatus);
                    ?>

                    <tr>

                        <td>
                            <div class="applicant-name">
                                <?= htmlspecialchars(
                                    $application['first_name'] . ' ' .
                                    $application['last_name']
                                ) ?>
                            </div>

                            <div class="applicant-email">
                                <?= htmlspecialchars($application['email']) ?>
                            </div>

                            <small>
                                #<?= (int)$application['application_id'] ?>
                            </small>
                        </td>

                        <td>
                            <?= htmlspecialchars($application['phone'] ?? '') ?>
                        </td>

                        <td>
                            <?= htmlspecialchars($application['job_title']) ?>
                        </td>

                        <td>
                            <?= htmlspecialchars(
                                $application['company_name'] ?? 'Not provided'
                            ) ?>
                        </td>

                        <td>
                            <?= htmlspecialchars($application['applied_at']) ?>
                        </td>

                      <td>
    <span class="application-badge application-<?= htmlspecialchars($safeStatus) ?>">
        <?= htmlspecialchars($appStatus) ?>
    </span>
</td>

<td>
    <form class="admin-application-status-form"
          action="update_application_status.php"
          method="POST">

        <input
            type="hidden"
            name="csrf_token"
            value="<?= htmlspecialchars($csrfToken) ?>"
        >

        <input
            type="hidden"
            name="application_id"
            value="<?= (int)$application['application_id'] ?>"
        >

        <select name="status" class="admin-status-select">
            <?php foreach ($allowedStatuses as $item): ?>
                <option
                    value="<?= htmlspecialchars($item) ?>"
                    <?= $appStatus === $item ? 'selected' : '' ?>
                >
                    <?= ucfirst($item) ?>
                </option>
            <?php endforeach; ?>
        </select>

        <button type="submit" class="admin-status-update-btn">
            Update
        </button>

    </form>
</td>

                        <td>
                            <button
                                type="button"
                                class="application-action application-letter-btn"
                                onclick='openApplicationLetter(
                                    <?= json_encode(
                                        $application['cover_letter'] ?: "No cover letter provided.",
                                        JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT
                                    ) ?>,
                                    <?= json_encode(
                                        $application['first_name'] . " " . $application['last_name'],
                                        JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT
                                    ) ?>
                                )'
                            >
                                View Letter
                            </button>
                        </td>

                        <td>
                            <?php if (!empty($application['cv_path'])): ?>
                                <a
                                    href="download_cv.php?application_id=<?= (int)$application['application_id'] ?>"
                                    class="application-action application-cv-btn"
                                >
                                    Download CV
                                </a>
                            <?php else: ?>
                                <span style="color:#b91c1c;">No CV</span>
                            <?php endif; ?>
                        </td>

                        <td>
                            <a
                                href="applicant_details.php?application_id=<?= (int)$application['application_id'] ?>"
                                class="application-action application-details-btn application-details-link"
                            >
                                View Details
                            </a>
                        </td>

                    </tr>

                <?php endforeach; ?>

                </tbody>

            </table>

        <?php else: ?>

            <div class="application-empty">
                <h3>No Applications Found</h3>
                <p>No applications match your search or selected status.</p>
            </div>

        <?php endif; ?>

    </div>

    <?php if ($totalPages > 1): ?>

        <div class="application-pagination">

            <?php if ($page > 1): ?>
                <a href="<?= htmlspecialchars(applicationPageUrl($page - 1, $search, $status)) ?>"
                   class="application-page-link">Previous</a>
            <?php endif; ?>

            <?php
            $startPage = max(1, $page - 2);
            $endPage = min($totalPages, $page + 2);

            for ($i = $startPage; $i <= $endPage; $i++):
            ?>

                <?php if ($i === $page): ?>
                    <span class="current"><?= $i ?></span>
                <?php else: ?>
                    <a
                        href="<?= htmlspecialchars(applicationPageUrl($i, $search, $status)) ?>"
                        class="application-page-link"
                    >
                        <?= $i ?>
                    </a>
                <?php endif; ?>

            <?php endfor; ?>

            <?php if ($page < $totalPages): ?>
                <a href="<?= htmlspecialchars(applicationPageUrl($page + 1, $search, $status)) ?>"
                   class="application-page-link">Next</a>
            <?php endif; ?>

        </div>

    <?php endif; ?>

    <p style="margin-top:15px;color:#64748b;font-size:12px;">
        Showing <?= $totalApplications > 0 ? $offset + 1 : 0 ?>
        -
        <?= min($offset + $limit, $totalApplications) ?>
        of <?= $totalApplications ?> applications.
    </p>

</div>

<div class="application-modal" id="applicationLetterModal">

    <div class="application-modal-content">

        <h3 id="applicationLetterTitle">Cover Letter</h3>

        <div class="application-modal-body"
             id="applicationLetterBody"></div>

        <button type="button" onclick="closeApplicationLetter()">
            Close
        </button>

    </div>

</div>
<!-- 
<script>
function openApplicationLetter(letter, applicant) {

    document.getElementById("applicationLetterTitle").textContent =
        "Cover Letter - " + applicant;

    document.getElementById("applicationLetterBody").textContent = letter;

    document.getElementById("applicationLetterModal").style.display = "flex";
}

function closeApplicationLetter() {
    document.getElementById("applicationLetterModal").style.display = "none";
}

document.getElementById("applicationLetterModal")
    .addEventListener("click", function(event) {
        if (event.target === this) {
            closeApplicationLetter();
        }
    });

// Pagination inside Admin Dashboard
document.querySelectorAll(".application-page-link").forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();
        loadJobSeekers(this.href);
    });
});

// Search and status filter
(function() {

    const searchInput = document.getElementById("applicationSearch");
    const statusFilter = document.getElementById("applicationStatusFilter");

    let timer;

    function loadApplications() {

        const params = new URLSearchParams();

        params.set("partial", "1");
        params.set("search", searchInput.value.trim());
        params.set("status", statusFilter.value);

        loadJobSeekers("applications.php?" + params.toString());
    }

    if (searchInput) {
        searchInput.addEventListener("input", function() {
            clearTimeout(timer);
            timer = setTimeout(loadApplications, 400);
        });
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", loadApplications);
    }

})();
</script> -->
