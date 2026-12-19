
<?php
session_start();

if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

require_once "../config/database.php";

$search = trim($_GET['search'] ?? '');
$status = $_GET['status'] ?? 'all';

$allowedStatuses = ['all', 'pending', 'active', 'inactive', 'rejected'];

if (!in_array($status, $allowedStatuses, true)) {
    $status = 'all';
}

$page = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT);

if (!$page || $page < 1) {
    $page = 1;
}

$limit = 3;

// Build search and filter conditions
$conditions = [];
$params = [];

if ($search !== '') {
    $conditions[] = "(
        company_name LIKE ?
        OR contact_person LIKE ?
        OR email LIKE ?
        OR phone LIKE ?
        OR country LIKE ?
    )";

    $value = "%$search%";

    $params = array_merge($params, [
        $value,
        $value,
        $value,
        $value,
        $value
    ]);
}

if ($status !== 'all') {
    $conditions[] = "status = ?";
    $params[] = $status;
}

$whereSql = '';

if (!empty($conditions)) {
    $whereSql = "WHERE " . implode(" AND ", $conditions);
}

// Get statistics
$statsSql = "
    SELECT
        COUNT(*) AS total,
        COALESCE(SUM(status = 'pending'), 0) AS pending,
        COALESCE(SUM(status = 'active'), 0) AS active,
        COALESCE(SUM(status = 'inactive'), 0) AS inactive,
        COALESCE(SUM(status = 'rejected'), 0) AS rejected
    FROM employers
";

$statsStmt = $pdo->query($statsSql);
$stats = $statsStmt->fetch(PDO::FETCH_ASSOC);

// Get filtered total
$countSql = "
    SELECT COUNT(*)
    FROM employers
    $whereSql
";

$countStmt = $pdo->prepare($countSql);
$countStmt->execute($params);

$totalRecords = (int)$countStmt->fetchColumn();

$totalPages = max(1, (int)ceil($totalRecords / $limit));

if ($page > $totalPages) {
    $page = $totalPages;
}

$offset = ($page - 1) * $limit;

// Get companies
$sql = "
    SELECT
        id,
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
    LIMIT $limit OFFSET $offset
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$companies = $stmt->fetchAll(PDO::FETCH_ASSOC);

$firstRecord = $totalRecords > 0 ? $offset + 1 : 0;
$lastRecord = min($offset + $limit, $totalRecords);

function companyPageUrl($pageNumber, $searchValue, $statusValue)
{
    return 'companies.php?' . http_build_query([
        'page' => $pageNumber,
        'search' => $searchValue,
        'status' => $statusValue,
        'partial' => 1
    ]);
}
?>

<style>
.companies-content {
    width: 100%;
    color: #263238;
}

.companies-content * {
    box-sizing: border-box;
}

.companies-header {
    margin-bottom: 22px;
}

.companies-header h1 {
    color: #102b50;
    font-size: 25px;
    margin-bottom: 7px;
}

.companies-header p {
    color: #64748b;
}

.company-stats {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 22px;
}

.company-stat {
    background: #fff;
    padding: 15px;
    border-radius: 8px;
    border-bottom: 3px solid #D4AF37;
    box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

.company-stat h3 {
    color: #64748b;
    font-size: 12px;
    margin-bottom: 9px;
}

.company-stat p {
    color: #102b50;
    font-size: 24px;
    font-weight: bold;
}

.company-stat.pending {
    border-color: #e5a000;
}

.company-stat.active {
    border-color: #15803d;
}

.company-stat.inactive {
    border-color: #b42318;
}

.company-stat.rejected {
    border-color: #64748b;
}

.companies-card {
    background: #fff;
    padding: 22px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.companies-card h2 {
    color: #102b50;
    font-size: 19px;
    margin-bottom: 18px;
}

.company-controls {
    display: flex;
    gap: 12px;
    margin-bottom: 18px;
    flex-wrap: wrap;
}

.company-search {
    flex: 1;
    min-width: 220px;
    max-width: 450px;
    padding: 11px 14px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-size: 14px;
    outline: none;
}

.company-filter {
    min-width: 170px;
    padding: 11px 14px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #fff;
    color: #263238;
    font-size: 14px;
    cursor: pointer;
}

.company-search:focus,
.company-filter:focus {
    border-color: #0B3B70;
}

.company-count {
    color: #64748b;
    font-size: 13px;
    margin-bottom: 14px;
}

.company-table-wrapper {
    width: 100%;
    overflow-x: auto;
}

.company-table {
    width: 100%;
    min-width: 950px;
    border-collapse: collapse;
}

.company-table th,
.company-table td {
    padding: 13px 11px;
    border-bottom: 1px solid #eee;
    text-align: left;
    font-size: 13px;
}

.company-table th {
    background: #102b50;
    color: #fff;
}

.company-table tr:hover {
    background: #f8fafc;
}

.company-name {
    color: #0B3B70;
    font-weight: 700;
}

.company-status {
    display: inline-block;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: bold;
}

.company-status.pending {
    background: #fff3cd;
    color: #856404;
}

.company-status.active {
    background: #dcfce7;
    color: #166534;
}

.company-status.inactive {
    background: #fee2e2;
    color: #991b1b;
}

.company-status.rejected {
    background: #e2e8f0;
    color: #334155;
}

.company-no-data {
    text-align: center !important;
    padding: 25px !important;
    color: #64748b;
}

.company-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 22px;
}

.company-page-links {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
}

.company-page-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 36px;
    height: 36px;
    padding: 0 10px;
    border: 1px solid #dbe2ea;
    border-radius: 6px;
    color: #0B3B70;
    text-decoration: none;
    font-size: 13px;
}

.company-page-link.active {
    background: #0B3B70;
    color: #fff;
}

.company-page-link.disabled {
    color: #aaa;
    pointer-events: none;
    background: #f1f5f9;
}

@media(max-width: 1000px) {
    .company-stats {
        grid-template-columns: repeat(3, 1fr);
    }
}

@media(max-width: 600px) {
    .company-stats {
        grid-template-columns: repeat(2, 1fr);
    }

    .companies-card {
        padding: 12px;
    }

    .company-pagination {
        align-items: flex-start;
        flex-direction: column;
    }
}
</style>

<div class="companies-content">

    <div class="companies-header">
        <h1>Companies Management</h1>
        <p>View and manage all registered companies and organizations.</p>
    </div>

    <div class="company-stats">

        <div class="company-stat">
            <h3>Total Companies</h3>
            <p><?= (int)$stats['total'] ?></p>
        </div>

        <div class="company-stat pending">
            <h3>Pending</h3>
            <p><?= (int)$stats['pending'] ?></p>
        </div>

        <div class="company-stat active">
            <h3>Active</h3>
            <p><?= (int)$stats['active'] ?></p>
        </div>

        <div class="company-stat inactive">
            <h3>Inactive</h3>
            <p><?= (int)$stats['inactive'] ?></p>
        </div>

        <div class="company-stat rejected">
            <h3>Rejected</h3>
            <p><?= (int)$stats['rejected'] ?></p>
        </div>

    </div>

    <div class="companies-card">

        <h2>Registered Companies</h2>

        <div class="company-controls">

            <input
                type="search"
                id="companySearch"
                class="company-search"
                placeholder="Search company, contact, email or phone..."
                value="<?= htmlspecialchars($search) ?>"
                autocomplete="off"
            >

            <select id="companyStatusFilter" class="company-filter">

                <option value="all" <?= $status === 'all' ? 'selected' : '' ?>>
                    All Companies
                </option>

                <option value="pending" <?= $status === 'pending' ? 'selected' : '' ?>>
                    Pending
                </option>

                <option value="active" <?= $status === 'active' ? 'selected' : '' ?>>
                    Active
                </option>

                <option value="inactive" <?= $status === 'inactive' ? 'selected' : '' ?>>
                    Inactive
                </option>

                <option value="rejected" <?= $status === 'rejected' ? 'selected' : '' ?>>
                    Rejected
                </option>

            </select>

        </div>

        <p class="company-count">
            Showing <strong><?= $firstRecord ?>–<?= $lastRecord ?></strong>
            of <strong><?= $totalRecords ?></strong> Companies
        </p>

        <div class="company-table-wrapper">

            <table class="company-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Company Name</th>
                        <th>Contact Person</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Country</th>
                        <th>Status</th>
                        <th>Registration Date</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (!empty($companies)): ?>

                    <?php foreach ($companies as $company): ?>

                        <tr>

                            <td><?= (int)$company['id'] ?></td>

                            <td class="company-name">
                                <?= htmlspecialchars(
                                    $company['company_name'] ?: 'Not Provided'
                                ) ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($company['contact_person'] ?? '') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($company['email'] ?? '') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($company['phone'] ?? '') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($company['country'] ?? '') ?>
                            </td>

                            <td>
                                <span class="company-status <?= htmlspecialchars($company['status']) ?>">
                                    <?= htmlspecialchars(ucfirst($company['status'])) ?>
                                </span>
                            </td>

                            <td>
                                <?= htmlspecialchars($company['created_at'] ?? '') ?>
                            </td>

                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="8" class="company-no-data">
                            No Companies Found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

        <?php if ($totalPages > 1): ?>

            <div class="company-pagination">

                <div>
                    Page <?= $page ?> of <?= $totalPages ?>
                </div>

                <div class="company-page-links">

                    <?php if ($page > 1): ?>

                        <a class="company-page-link"
                           href="<?= htmlspecialchars(companyPageUrl($page - 1, $search, $status)) ?>"
                           data-company-page>
                            Previous
                        </a>

                    <?php else: ?>

                        <span class="company-page-link disabled">Previous</span>

                    <?php endif; ?>

                    <?php for ($i = 1; $i <= $totalPages; $i++): ?>

                        <?php if ($i === $page): ?>

                            <span class="company-page-link active">
                                <?= $i ?>
                            </span>

                        <?php else: ?>

                            <a class="company-page-link"
                               href="<?= htmlspecialchars(companyPageUrl($i, $search, $status)) ?>"
                               data-company-page>
                                <?= $i ?>
                            </a>

                        <?php endif; ?>

                    <?php endfor; ?>

                    <?php if ($page < $totalPages): ?>

                        <a class="company-page-link"
                           href="<?= htmlspecialchars(companyPageUrl($page + 1, $search, $status)) ?>"
                           data-company-page>
                            Next
                        </a>

                    <?php else: ?>

                        <span class="company-page-link disabled">Next</span>

                    <?php endif; ?>

                </div>

            </div>

        <?php endif; ?>

    </div>

</div>
