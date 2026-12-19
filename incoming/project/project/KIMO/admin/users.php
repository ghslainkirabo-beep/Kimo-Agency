
<?php
session_start();

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

require_once "../config/database.php";

// Detect Dashboard AJAX request
$isPartial = (
    ($_GET['partial'] ?? '') === '1' ||
    ($_POST['partial'] ?? '') === '1'
);

// CSRF Token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$message = "";
$error = "";

// Get Search and Page values
$search = trim($_GET['search'] ?? $_POST['search'] ?? '');

$page = filter_var(
    $_GET['page'] ?? $_POST['page'] ?? 1,
    FILTER_VALIDATE_INT
);

if (!$page || $page < 1) {
    $page = 1;
}

$recordsPerPage = 2;

// Update Job Seeker Status
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    if (
        !isset($_POST['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
    ) {
        $error = "Invalid request. Please try again.";

    } else {

        $userId = (int)($_POST['user_id'] ?? 0);
        $newStatus = $_POST['new_status'] ?? '';

        if (
            $userId > 0 &&
            in_array($newStatus, ['active', 'inactive'], true)
        ) {

            $update = $pdo->prepare(
                "UPDATE job_seekers SET status = ? WHERE id = ?"
            );

            $update->execute([$newStatus, $userId]);

            $message = "Job Seeker status updated successfully.";

        } else {
            $error = "Invalid Job Seeker information.";
        }
    }
}

// Search Conditions
$whereSql = "";
$params = [];

if ($search !== '') {

    $whereSql = "
        WHERE first_name LIKE ?
           OR last_name LIKE ?
           OR CONCAT(first_name, ' ', last_name) LIKE ?
           OR email LIKE ?
           OR phone LIKE ?
    ";

    $params = [
        $search . '%',
        $search . '%',
        $search . '%',
        '%' . $search . '%',
        '%' . $search . '%'
    ];
}

// Count Total Job Seekers
$countStmt = $pdo->prepare("
    SELECT COUNT(*)
    FROM job_seekers
    $whereSql
");

$countStmt->execute($params);

$totalJobSeekers = (int)$countStmt->fetchColumn();

// Calculate Pagination
$totalPages = (int)ceil($totalJobSeekers / $recordsPerPage);

if ($totalPages > 0 && $page > $totalPages) {
    $page = $totalPages;
}

$offset = ($page - 1) * $recordsPerPage;

// Fetch Job Seekers for Current Page
$stmt = $pdo->prepare("
    SELECT id, first_name, last_name, email, phone,
           location, education, status, created_at
    FROM job_seekers
    $whereSql
    ORDER BY id DESC
    LIMIT $recordsPerPage OFFSET $offset
");

$stmt->execute($params);

$jobSeekers = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Calculate Display Range
$firstRecord = $totalJobSeekers > 0
    ? $offset + 1
    : 0;

$lastRecord = min(
    $offset + $recordsPerPage,
    $totalJobSeekers
);

// Pagination URL
function jobSeekerPageUrl($pageNumber, $searchValue) {

    $parameters = [
        'page' => $pageNumber,
        'partial' => 1
    ];

    if ($searchValue !== '') {
        $parameters['search'] = $searchValue;
    }

    return 'users.php?' . http_build_query($parameters);
}
?>

<style>
.users-content {
    width: 100%;
    color: #263238;
}

.users-content * {
    box-sizing: border-box;
}

.users-header {
    margin-bottom: 22px;
}

.users-header h1 {
    color: #102b50;
    font-size: 25px;
    margin-bottom: 7px;
}

.users-header p {
    color: #64748b;
}

.users-card {
    background: white;
    padding: 22px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.users-search {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
}

.users-search input {
    flex: 1;
    min-width: 0;
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 6px;
}

.users-search button {
    background: #102b50;
    color: white;
    border: none;
    padding: 12px 22px;
    border-radius: 6px;
    cursor: pointer;
}

.users-count {
    margin-bottom: 18px;
    color: #64748b;
}

.users-table-wrapper {
    width: 100%;
    overflow-x: auto;
}

.users-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 1050px;
}

.users-table th,
.users-table td {
    padding: 13px 12px;
    border-bottom: 1px solid #eee;
    text-align: left;
    font-size: 13px;
}

.users-table th {
    background: #102b50;
    color: white;
}

.users-table tr:hover {
    background: #f8fafc;
}

.users-status {
    display: inline-block;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
}

.users-status.active {
    background: #dcfce7;
    color: #166534;
}

.users-status.inactive {
    background: #fee2e2;
    color: #991b1b;
}

.users-action {
    padding: 8px 12px;
    border: none;
    border-radius: 5px;
    color: white;
    cursor: pointer;
}

.users-activate {
    background: #15803d;
}

.users-deactivate {
    background: #b42318;
}

.users-message {
    background: #dcfce7;
    color: #166534;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.users-error {
    background: #fee2e2;
    color: #991b1b;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.jobseeker-name-link {
    color: #0B3B70;
    font-weight: 600;
    text-decoration: none;
}

.jobseeker-name-link:hover {
    color: #D4AF37;
    text-decoration: underline;
}

/* JOB SEEKER PAGINATION */

.users-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 22px;
}

.users-pagination-info {
    color: #64748b;
    font-size: 13px;
}

.users-pagination-links {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
}

.users-pagination-links a,
.users-pagination-links span {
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

.users-pagination-links a:hover {
    background: #eaf2fa;
    border-color: #0B3B70;
}

.users-pagination-links a.current {
    background: #0B3B70;
    color: white;
    border-color: #0B3B70;
}

.users-pagination-links a.disabled {
    pointer-events: none;
    opacity: 0.4;
}

.users-pagination-links span {
    border: none;
    background: transparent;
}

@media(max-width: 600px) {
    .users-card {
        padding: 12px;
    }

    .users-search {
        flex-direction: column;
    }

    .users-pagination {
        flex-direction: column;
        align-items: flex-start;
    }
}
</style>

<div class="users-content">

    <div class="users-header">
        <h1>Manage Job Seekers</h1>
        <p>View, search and manage registered Job Seekers.</p>
    </div>

    <div class="users-card">

        <?php if ($message): ?>
            <div class="users-message">
                <?= htmlspecialchars($message) ?>
            </div>
        <?php endif; ?>

        <?php if ($error): ?>
            <div class="users-error">
                <?= htmlspecialchars($error) ?>
            </div>
        <?php endif; ?>

        <form method="GET" action="users.php" class="users-search">

            <input
                type="text"
                id="jobSeekerSearch"
                name="search"
                placeholder="Start typing a name, email or phone..."
                value="<?= htmlspecialchars($search) ?>"
                autocomplete="off"
            >

            <button type="submit">Search</button>

        </form>

        <p class="users-count">
            Total Job Seekers Found:
            <strong><?= number_format($totalJobSeekers) ?></strong>
        </p>

        <div class="users-table-wrapper">

            <table class="users-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Location</th>
                        <th>Education</th>
                        <th>Status</th>
                        <th>Registered Date</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (count($jobSeekers) > 0): ?>

                    <?php foreach ($jobSeekers as $user): ?>

                        <tr>
                            <td><?= (int)$user['id'] ?></td>

                            <td>
                                <a
                                    href="jobseeker_details.php?id=<?= (int)$user['id'] ?>"
                                    class="jobseeker-name-link"
                                >
                                    <?= htmlspecialchars(
                                        $user['first_name'] . ' ' . $user['last_name']
                                    ) ?>
                                </a>
                            </td>

                            <td>
                                <?= htmlspecialchars($user['email']) ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($user['phone']) ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($user['location'] ?? 'N/A') ?>
                            </td>

                            <td>
                                <?= htmlspecialchars($user['education'] ?? 'N/A') ?>
                            </td>

                            <td>
                                <span class="users-status <?= htmlspecialchars($user['status']) ?>">
                                    <?= htmlspecialchars(ucfirst($user['status'])) ?>
                                </span>
                            </td>

                            <td>
                                <?= htmlspecialchars($user['created_at']) ?>
                            </td>

                            <td>

                                <form method="POST" action="users.php">

                                    <input
                                        type="hidden"
                                        name="csrf_token"
                                        value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="user_id"
                                        value="<?= (int)$user['id'] ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="search"
                                        value="<?= htmlspecialchars($search) ?>"
                                    >

                                    <input
                                        type="hidden"
                                        name="page"
                                        value="<?= (int)$page ?>"
                                    >

                                    <?php if ($user['status'] === 'active'): ?>

                                        <input
                                            type="hidden"
                                            name="new_status"
                                            value="inactive"
                                        >

                                        <button
                                            type="submit"
                                            class="users-action users-deactivate"
                                            onclick="return confirm('Are you sure you want to deactivate this Job Seeker?')"
                                        >
                                            Deactivate
                                        </button>

                                    <?php else: ?>

                                        <input
                                            type="hidden"
                                            name="new_status"
                                            value="active"
                                        >

                                        <button
                                            type="submit"
                                            class="users-action users-activate"
                                            onclick="return confirm('Do you want to activate this Job Seeker?')"
                                        >
                                            Activate
                                        </button>

                                    <?php endif; ?>

                                </form>

                            </td>
                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="9" style="text-align:center;">
                            No Job Seekers Found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>
            </table>

        </div>

        <?php if ($totalPages > 1): ?>

            <div class="users-pagination">

                <div class="users-pagination-info">
                    Showing
                    <strong><?= $firstRecord ?></strong>
                    -
                    <strong><?= $lastRecord ?></strong>
                    of
                    <strong><?= number_format($totalJobSeekers) ?></strong>
                    Job Seekers
                </div>

                <div class="users-pagination-links">

                    <?php if ($page > 1): ?>

                        <a
                            href="<?= htmlspecialchars(jobSeekerPageUrl($page - 1, $search)) ?>"
                            class="jobseeker-pagination-link"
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
                            href="<?= htmlspecialchars(jobSeekerPageUrl(1, $search)) ?>"
                            class="jobseeker-pagination-link"
                        >1</a>

                        <?php if ($startPage > 2): ?>
                            <span>...</span>
                        <?php endif; ?>

                    <?php endif; ?>

                    <?php for ($i = $startPage; $i <= $endPage; $i++): ?>

                        <a
                            href="<?= htmlspecialchars(jobSeekerPageUrl($i, $search)) ?>"
                            class="jobseeker-pagination-link <?= $i === $page ? 'current' : '' ?>"
                        >
                            <?= $i ?>
                        </a>

                    <?php endfor; ?>

                    <?php if ($endPage < $totalPages): ?>

                        <?php if ($endPage < $totalPages - 1): ?>
                            <span>...</span>
                        <?php endif; ?>

                        <a
                            href="<?= htmlspecialchars(jobSeekerPageUrl($totalPages, $search)) ?>"
                            class="jobseeker-pagination-link"
                        >
                            <?= $totalPages ?>
                        </a>

                    <?php endif; ?>

                    <?php if ($page < $totalPages): ?>

                        <a
                            href="<?= htmlspecialchars(jobSeekerPageUrl($page + 1, $search)) ?>"
                            class="jobseeker-pagination-link"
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
