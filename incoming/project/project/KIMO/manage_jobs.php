
<?php
session_start();

require_once "config/database.php";

// Check Employer Login
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    header("Location: login.php");
    exit;
}

$employerId = (int) $_SESSION['employer_id'];

$stmt = $pdo->prepare("
    SELECT *
    FROM jobs
    WHERE employer_id = ?
    ORDER BY created_at DESC
");
$stmt->execute([$employerId]);

$jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Manage Jobs</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fc;
    padding: 30px 15px;
    color: #172b4d;
}

.container {
    max-width: 1100px;
    margin: auto;
}

.header {
    background: #073b78;
    color: white;
    padding: 25px;
    border-radius: 10px;
    margin-bottom: 25px;
}

.header h1 {
    margin-bottom: 8px;
}

.header p {
    color: #e0e9f5;
}

.top-actions {
    margin-bottom: 20px;
}

.btn {
    display: inline-block;
    padding: 12px 18px;
    background: #d6a62e;
    color: #10294b;
    text-decoration: none;
    font-weight: bold;
    border-radius: 6px;
}

.table-box {
    background: white;
    padding: 20px;
    border-radius: 10px;
    overflow-x: auto;
    box-shadow: 0 5px 20px rgba(0,0,0,0.05);
}

table {
    width: 100%;
    border-collapse: collapse;
    min-width: 750px;
}

th, td {
    padding: 15px;
    border-bottom: 1px solid #e5e9f0;
    text-align: left;
}

th {
    background: #eef3fa;
    color: #073b78;
}

.status {
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
}

.pending {
    background: #fff3cd;
    color: #856404;
}

.published {
    background: #d4edda;
    color: #155724;
}

.closed {
    background: #e2e3e5;
    color: #383d41;
}

.rejected {
    background: #f8d7da;
    color: #721c24;
}

.empty {
    text-align: center;
    padding: 35px;
    color: #777;
}

.back {
    display: inline-block;
    margin-top: 20px;
    color: #073b78;
    text-decoration: none;
    font-weight: bold;
}
</style>
</head>

<body>

<div class="container">

    <div class="header">
        <h1>Manage Your Jobs</h1>
        <p>View and monitor your job vacancies on KIMO.</p>
    </div>

    <div class="top-actions">
        <a href="post_job.php" class="btn">
            + Post New Vacancy
        </a>
    </div>

    <div class="table-box">

        <h2 style="margin-bottom:20px;">My Job Vacancies</h2>

        <?php if (count($jobs) > 0): ?>

        <table>
            <thead>
                <tr>
                    <th>Job Title</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Employment Type</th>
                    <th>Status</th>
                    <th>Date Posted</th>
                    <th>Actions</th>
                </tr>
            </thead>

            <tbody>

            <?php foreach ($jobs as $job): ?>

                <tr>
                    <td>
                        <?= htmlspecialchars($job['job_title']) ?>
                    </td>

                    <td>
                        <?= htmlspecialchars($job['job_category']) ?>
                    </td>

                    <td>
                        <?= htmlspecialchars($job['location']) ?>
                    </td>

                    <td>
                        <?= htmlspecialchars($job['employment_type']) ?>
                    </td>

                    <td>
                        <span class="status <?= htmlspecialchars($job['status']) ?>">
                            <?= htmlspecialchars(ucfirst($job['status'])) ?>
                        </span>
                    </td>

                    <td>
                        <?= htmlspecialchars(date(
                            'd M Y',
                            strtotime($job['created_at'])
                        )) ?>
                       
<td>
    <a href="edit_job.php?id=<?= (int)$job['id'] ?>"
       style="background:#073b78;color:white;padding:8px 12px;
       text-decoration:none;border-radius:5px;font-size:12px;">
        Edit Job
    </a>

    <?php if (in_array($job['status'], ['published', 'pending'], true)): ?>
        <form method="POST" action="close_job.php"
              style="display:inline;"
              onsubmit="return confirm('Are you sure you want to close this job?');">

            <input type="hidden" name="job_id"
                   value="<?= (int)$job['id'] ?>">

            <input type="hidden" name="csrf_token"
                   value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">

            <button type="submit"
                    style="background:#c0392b;color:white;padding:8px 12px;
                    border:none;border-radius:5px;font-size:12px;
                    cursor:pointer;">
                Close Job
            </button>
        </form>
    <?php endif; ?>
</td>

                    </td>
                </tr>

            <?php endforeach; ?>

            </tbody>
        </table>

        <?php else: ?>

            <div class="empty">
                <h3>No Jobs Found</h3>
                <p>You have not posted any job vacancies yet.</p>
            </div>

        <?php endif; ?>

    </div>

    <a href="employer_dashboard.php" class="back">
        ← Back to Employer Dashboard
    </a>

</div>

</body>
</html>
