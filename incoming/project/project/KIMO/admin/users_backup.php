
<?php
session_start();

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    header("Location: admin_login.php");
    exit;
}

require_once "../config/database.php";

// CSRF Token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$message = "";
$error = "";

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

        if ($userId > 0 && in_array($newStatus, ['active', 'inactive'], true)) {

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

// Search Job Seekers
$search = trim($_GET['search'] ?? '');

if ($search !== '') {

    $stmt = $pdo->prepare("
        SELECT id, first_name, last_name, email, phone,
               location, education, status, created_at
        FROM job_seekers
        WHERE first_name LIKE :search
           OR last_name LIKE :search
           OR email LIKE :search
           OR phone LIKE :search
        ORDER BY id DESC
    ");

    $stmt->execute([
        'search' => "%$search%"
    ]);

} else {

    $stmt = $pdo->query("
        SELECT id, first_name, last_name, email, phone,
               location, education, status, created_at
        FROM job_seekers
        ORDER BY id DESC
    ");
}

$jobSeekers = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Manage Job Seekers</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f6fa;
    color: #263238;
    padding: 30px;
}

.container {
    max-width: 1400px;
    margin: auto;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 25px;
    gap: 15px;
    flex-wrap: wrap;
}

.header h1 {
    color: #102b50;
}

.back-link {
    background: #102b50;
    color: white;
    padding: 11px 18px;
    text-decoration: none;
    border-radius: 6px;
}

.card {
    background: white;
    padding: 25px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.search-form {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
}

.search-form input {
    flex: 1;
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 6px;
}

.search-form button {
    background: #102b50;
    color: white;
    border: none;
    padding: 12px 22px;
    border-radius: 6px;
    cursor: pointer;
}

.table-wrapper {
    overflow-x: auto;
}

table {
    width: 100%;
    border-collapse: collapse;
    min-width: 1050px;
}

th, td {
    padding: 14px 12px;
    border-bottom: 1px solid #eee;
    text-align: left;
    font-size: 13px;
}

th {
    background: #102b50;
    color: white;
}

tr:hover {
    background: #f8fafc;
}

.status {
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
}

.active {
    background: #dcfce7;
    color: #166534;
}

.inactive {
    background: #fee2e2;
    color: #991b1b;
}

.pending {
    background: #fef3c7;
    color: #92400e;
}

.action-btn {
    padding: 8px 12px;
    border: none;
    border-radius: 5px;
    color: white;
    cursor: pointer;
}

.activate {
    background: #15803d;
}

.deactivate {
    background: #b42318;
}

.message {
    background: #dcfce7;
    color: #166534;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.error {
    background: #fee2e2;
    color: #991b1b;
    padding: 12px;
    margin-bottom: 15px;
    border-radius: 6px;
}

.count {
    margin-bottom: 18px;
    color: #64748b;
}

@media(max-width: 600px) {
    body {
        padding: 12px;
    }

    .search-form {
        flex-direction: column;
    }
}
</style>
</head>

<body>

<div class="container">

    <div class="header">
        <h1>Manage Job Seekers</h1>

        <a href="dashboard.php" class="back-link">
            ← Back to Dashboard
        </a>
    </div>

    <div class="card">

        <?php if ($message): ?>
            <div class="message">
                <?= htmlspecialchars($message) ?>
            </div>
        <?php endif; ?>

        <?php if ($error): ?>
            <div class="error">
                <?= htmlspecialchars($error) ?>
            </div>
        <?php endif; ?>

        <form method="GET" class="search-form">

            <input
                type="text"
                name="search"
                placeholder="Search by name, email or phone..."
                value="<?= htmlspecialchars($search) ?>"
            >

            <button type="submit">Search</button>

        </form>

        <p class="count">
            Total Job Seekers Found:
            <strong><?= count($jobSeekers) ?></strong>
        </p>

        <div class="table-wrapper">

            <table>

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

                            <td>
                                <?= (int)$user['id'] ?>
                            </td>

                            <td>
                                <?= htmlspecialchars(
                                    $user['first_name'] . ' ' .
                                    $user['last_name']
                                ) ?>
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
                                <span class="status <?= htmlspecialchars($user['status']) ?>">
                                    <?= htmlspecialchars(ucfirst($user['status'])) ?>
                                </span>
                            </td>

                            <td>
                                <?= htmlspecialchars($user['created_at']) ?>
                            </td>

                            <td>

                                <form method="POST">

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

                                    <?php if ($user['status'] === 'active'): ?>

                                        <input
                                            type="hidden"
                                            name="new_status"
                                            value="inactive"
                                        >

                                        <button
                                            type="submit"
                                            class="action-btn deactivate"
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
                                            class="action-btn activate"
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

    </div>

</div>

</body>
</html>
