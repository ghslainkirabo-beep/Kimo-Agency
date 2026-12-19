
<?php
session_start();

require_once "config/database.php";

// Protect Job Seeker Page
if (
    !isset($_SESSION['jobseeker_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'jobseeker'
) {
    header("Location: login.php");
    exit;
}

$jobSeekerId = (int) $_SESSION['jobseeker_id'];

$stmt = $pdo->prepare("
    SELECT
        applications.id,
        applications.status AS application_status,
        applications.applied_at,
        jobs.job_title,
        jobs.job_category,
        jobs.location,
        jobs.employment_type,
        employers.company_name,
        employers.contact_person
    FROM applications
    INNER JOIN jobs
        ON applications.job_id = jobs.id
    INNER JOIN employers
        ON jobs.employer_id = employers.id
    WHERE applications.job_seeker_id = ?
    ORDER BY applications.applied_at DESC
");

$stmt->execute([$jobSeekerId]);
$applications = $stmt->fetchAll(PDO::FETCH_ASSOC);

function e($value) {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | My Applications</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f7fc;
    color: #172b4d;
    padding: 30px 15px;
}

.container {
    max-width: 1100px;
    margin: auto;
}

.header {
    background: #073b78;
    color: white;
    padding: 30px;
    border-radius: 10px;
    margin-bottom: 25px;
}

.header h1 {
    margin-bottom: 10px;
}

.header p {
    color: #e0e9f5;
}

.application-card {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-bottom: 18px;
    border-left: 4px solid #d6a62e;
    box-shadow: 0 4px 15px rgba(0,0,0,0.05);
}

.application-card h2 {
    color: #073b78;
    margin-bottom: 10px;
}

.details {
    color: #555;
    line-height: 1.9;
    margin: 15px 0;
}

.status {
    display: inline-block;
    padding: 8px 13px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: bold;
}

.pending {
    background: #fff3cd;
    color: #856404;
}

.reviewed {
    background: #cfe2ff;
    color: #084298;
}

.shortlisted {
    background: #d1ecf1;
    color: #0c5460;
}

.rejected {
    background: #f8d7da;
    color: #721c24;
}

.hired {
    background: #d4edda;
    color: #155724;
}

.empty {
    background: white;
    padding: 40px;
    text-align: center;
    border-radius: 10px;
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
        <h1>My Applications</h1>
        <p>Track the progress of your job applications on KIMO.</p>
    </div>

    <h2 style="margin-bottom:20px;">
        Applications Submitted (<?= count($applications) ?>)
    </h2>

    <?php if (count($applications) > 0): ?>

        <?php foreach ($applications as $application): ?>

            <div class="application-card">

                <h2><?= e($application['job_title']) ?></h2>

                <div class="details">

                    <strong>Company:</strong>
                    <?= e($application['company_name'] ?: $application['contact_person']) ?>
                    <br>

                    <strong>Category:</strong>
                    <?= e($application['job_category']) ?>
                    <br>

                    <strong>Location:</strong>
                    <?= e($application['location']) ?>
                    <br>

                    <strong>Employment Type:</strong>
                    <?= e($application['employment_type']) ?>
                    <br>

                    <strong>Applied On:</strong>
                    <?= e(date(
                        'd M Y, H:i',
                        strtotime($application['applied_at'])
                    )) ?>

                </div>

                <p>
                    <strong>Application Status:</strong>

                    <span class="status <?= e($application['application_status']) ?>">
                        <?= e(ucfirst($application['application_status'])) ?>
                    </span>
                </p>

            </div>

        <?php endforeach; ?>

    <?php else: ?>

        <div class="empty">
            <h2>No Applications Yet</h2>
            <p>You have not applied for any jobs yet.</p>
            <p style="margin-top:10px;">
                Explore available jobs and submit your first application.
            </p>
        </div>

    <?php endif; ?>

    <a href="jobseeker_dashboard.php" class="back">
        ← Back to Job Seeker Dashboard
    </a>

</div>

</body>
</html>
