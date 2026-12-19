<?php
session_start();

require_once __DIR__ . '/config/database.php';

// Protect this page: Job Seeker only
if (
    !isset($_SESSION['jobseeker_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'jobseeker'
) {
    header("Location: login.php");
    exit;
}

// Get Job Seeker information
$stmt = $pdo->prepare(
    "SELECT first_name, last_name, email, phone, location, preferred_category
     FROM job_seekers
     WHERE id = :id
     LIMIT 1"
);

$stmt->execute(['id' => $_SESSION['jobseeker_id']]);
$jobseeker = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$jobseeker) {
    session_unset();
    session_destroy();
    header("Location: login.php");
    exit;
}

$fullName = $jobseeker['first_name'] . ' ' . $jobseeker['last_name'];
?>

<!DOCTYPE html>
<html lang="en">

<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Job Seeker Dashboard</title>

<style>

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f3f6fa;
    color: #26384f;
}

header {
    background: #082c55;
    color: white;
    padding: 18px 5%;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.logo {
    font-size: 28px;
    font-weight: bold;
}

.logo span {
    color: #d6a52a;
}

.header-right {
    display: flex;
    align-items: center;
    gap: 20px;
}

.logout {
    background: #d6a52a;
    color: #082c55;
    padding: 10px 18px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: bold;
}

.container {
    width: 90%;
    max-width: 1200px;
    margin: 35px auto;
}

.welcome {
    background: linear-gradient(120deg, #082c55, #1764a5);
    color: white;
    padding: 35px;
    border-radius: 12px;
    margin-bottom: 30px;
}

.welcome h1 {
    font-size: 30px;
    margin-bottom: 12px;
}

.welcome p {
    color: #e1eaf5;
    line-height: 1.6;
}

.section-title {
    margin-bottom: 20px;
    color: #082c55;
}

.cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 20px;
}

.card {
    background: white;
    padding: 25px;
    border-radius: 10px;
    box-shadow: 0 3px 12px rgba(0,0,0,0.06);
    border-bottom: 4px solid #d6a52a;
}

.card h3 {
    color: #082c55;
    margin-bottom: 12px;
}

.card p {
    color: #68778a;
    line-height: 1.6;
}

.card a {
    display: inline-block;
    margin-top: 15px;
    color: #1764a5;
    text-decoration: none;
    font-weight: bold;
}

.profile {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-top: 30px;
    box-shadow: 0 3px 12px rgba(0,0,0,0.06);
}

.profile p {
    margin-top: 12px;
    color: #526174;
}

footer {
    text-align: center;
    padding: 25px;
    color: #777;
    margin-top: 40px;
}

@media(max-width: 600px) {
    header {
        flex-direction: column;
        gap: 15px;
    }

    .header-right {
        flex-direction: column;
    }

    .welcome h1 {
        font-size: 24px;
    }
}

</style>
</head>

<body>

<header>

    <div class="logo">KIMO<span>.</span></div>

    <div class="header-right">
        <span>Job Seeker Portal</span>
        <a href="logout.php" class="logout">Logout</a>
    </div>

</header>

<div class="container">

    <section class="welcome">

        <h1>
            Welcome, <?php echo htmlspecialchars($jobseeker['first_name']); ?>!
        </h1>

        <p>
            Welcome to your KIMO Job Seeker Dashboard.
            Discover opportunities, connect with employers and build your future.
        </p>

    </section>

    <h2 class="section-title">Your Dashboard</h2>

    <div class="cards">

        <div class="card">
            <h3>Available Jobs</h3>
            <p>Explore job opportunities that match your skills and interests.</p>
            <a href="view_jobs.php">View Available Jobs</a>
        </div>

        <div class="card">
            <h3>My Applications</h3>
            <p>Track the status of the jobs you have applied for.</p>
            <a href="my_applications.php" class="dashboard-card"> My Applications →</a>
        </div>

        <div class="card">
            <h3>My Profile</h3>
            <p>Review your personal information and professional details.</p>
            <a href="#">View Profile →</a>
        </div>

        <div class="card">
            <h3>Career Opportunities</h3>
            <p>Find new opportunities and take the next step in your career.</p>
            <a href="#">Learn More →</a>
        </div>

    </div>

    <section class="profile">

        <h2 class="section-title">My Account Information</h2>

        <p><strong>Full Name:</strong>
            <?php echo htmlspecialchars($fullName); ?>
        </p>

        <p><strong>Email:</strong>
            <?php echo htmlspecialchars($jobseeker['email']); ?>
        </p>

        <p><strong>Phone:</strong>
            <?php echo htmlspecialchars($jobseeker['phone']); ?>
        </p>

        <p><strong>Location:</strong>
            <?php echo htmlspecialchars($jobseeker['location'] ?? 'Not provided'); ?>
        </p>

        <p><strong>Preferred Job Category:</strong>
            <?php echo htmlspecialchars($jobseeker['preferred_category'] ?? 'Not provided'); ?>
        </p>

    </section>

</div>

<footer>
    © <?php echo date('Y'); ?> KIMO Travel Agency. All Rights Reserved.
</footer>

</body>
</html>