
<?php
session_start();

require_once "config/database.php";

// Check Job Seeker Login
if (
    !isset($_SESSION['jobseeker_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'jobseeker'
) {
    header("Location: login.php");
    exit;
}

$search = trim($_GET['search'] ?? '');

$sql = "
    SELECT
        jobs.id,
        jobs.job_title,
        jobs.job_category,
        jobs.job_description,
        jobs.requirements,
        jobs.location,
        jobs.employment_type,
        jobs.salary,
        jobs.application_deadline,
        jobs.created_at,
        employers.company_name,
        employers.contact_person
    FROM jobs
    INNER JOIN employers
        ON jobs.employer_id = employers.id
    WHERE jobs.status = 'published'
";

$params = [];

if ($search !== '') {
    $sql .= "
        AND (
            jobs.job_title LIKE ?
            OR jobs.job_category LIKE ?
            OR jobs.location LIKE ?
        )
    ";

    $term = "%$search%";
    $params = [$term, $term, $term];
}

$sql .= " ORDER BY jobs.created_at DESC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

function e($value) {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Available Jobs</title>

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
    border-radius: 12px;
    margin-bottom: 25px;
}

.header h1 {
    margin-bottom: 10px;
}

.header p {
    color: #e0e9f5;
}

.search-box {
    background: white;
    padding: 20px;
    border-radius: 10px;
    margin-bottom: 25px;
    display: flex;
    gap: 10px;
}

.search-box input {
    flex: 1;
    min-width: 0;
    padding: 13px;
    border: 1px solid #d5dce8;
    border-radius: 6px;
    font-size: 15px;
}

.search-box button {
    padding: 13px 22px;
    background: #d6a62e;
    color: #10294b;
    border: none;
    border-radius: 6px;
    font-weight: bold;
    cursor: pointer;
}

.job-card {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-bottom: 18px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.05);
    border-left: 4px solid #d6a62e;
}

.job-card h2 {
    color: #073b78;
    margin-bottom: 10px;
}

.company {
    color: #555;
    margin-bottom: 15px;
}

.details {
    display: flex;
    flex-wrap: wrap;
    gap: 15px;
    margin: 15px 0;
    color: #46566e;
    font-size: 14px;
}

.description {
    line-height: 1.6;
    margin: 15px 0;
}

.salary {
    color: #073b78;
    font-weight: bold;
    margin-bottom: 10px;
}

.deadline {
    color: #777;
    font-size: 14px;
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

@media(max-width: 600px) {
    .search-box {
        flex-direction: column;
    }

    .search-box button {
        width: 100%;
    }
    
}
.apply-btn {
    display: inline-block;
    margin-top: 15px;
    padding: 12px 25px;
    background: #073b78;
    color: white;
    text-decoration: none;
    border-radius: 6px;
    font-weight: bold;
}

.apply-btn:hover {
    background: #d6a62e;
    color: #10294b;
}
</style>
</head>

<body>

<div class="container">

    <div class="header">
        <h1>Available Jobs</h1>
        <p>Discover opportunities and find your next career through KIMO.</p>
    </div>

    <form method="GET" class="search-box">
        <input
            type="text"
            name="search"
            placeholder="Search by job title, category or location..."
            value="<?= e($search) ?>"
        >

        <button type="submit">Search Jobs</button>
    </form>

    <h2 style="margin-bottom:20px;">
        Available Opportunities (<?= count($jobs) ?>)
    </h2>

    <?php if (count($jobs) > 0): ?>

        <?php foreach ($jobs as $job): ?>

            <div class="job-card">

                <h2><?= e($job['job_title']) ?></h2>

                <p class="company">
                    <?= e($job['company_name'] ?: $job['contact_person']) ?>
                </p>

                <div class="details">
                    <span>📍 <?= e($job['location']) ?></span>
                    <span>💼 <?= e($job['employment_type']) ?></span>
                    <span>📂 <?= e($job['job_category']) ?></span>
                </div>

                <p class="description">
                    <?= nl2br(e($job['job_description'])) ?>
                </p>

                <?php if (!empty($job['salary'])): ?>
                    <p class="salary">
                        Salary: <?= e($job['salary']) ?>
                    </p>
                <?php endif; ?>

                <?php if (!empty($job['application_deadline'])): ?>
                    <p class="deadline">
                        Application Deadline:
                        <?= e($job['application_deadline']) ?>
                    </p>
                <?php endif; ?>

                <a href="apply_job.php?job_id=<?= (int)$job['id'] ?>"
   class="apply-btn">
    Apply Now
</a>

            </div>


        <?php endforeach; ?>

    <?php else: ?>

        <div class="empty">
            <h2>No Available Jobs Yet</h2>
            <p>
                <?php if ($search !== ''): ?>
                    No jobs match your search. Try another keyword.
                <?php else: ?>
                    There are currently no published job vacancies.
                    Please check again later.
                <?php endif; ?>
            </p>
        </div>

    <?php endif; ?>

    <a href="jobseeker_dashboard.php" class="back">
        ← Back to Job Seeker Dashboard
    </a>

</div>

</body>
</html>
