<?php
session_start();

require_once __DIR__ . '/config/database.php';

// Protect Employer Dashboard
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    header("Location: login.php");
    exit;
}

// Get Employer information
$stmt = $pdo->prepare(
    "SELECT * FROM employers WHERE id = :id LIMIT 1"
);

$stmt->execute(['id' => $_SESSION['employer_id']]);
$employer = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$employer) {
    session_unset();
    session_destroy();
    header("Location: login.php");
    exit;
}

// CSRF token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Secure Logout
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['logout'])) {

    if (
        !isset($_POST['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
    ) {
        exit("Invalid request. Please go back and try again.");
    }

    session_unset();
    session_destroy();

    header("Location: login.php");
    exit;
}

$companyName = !empty($employer['company_name'])
    ? $employer['company_name']
    : $employer['contact_person'];

$status = $employer['status'];

?>

<!DOCTYPE html>
<html lang="en">

<head>

<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Employer Dashboard</title>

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

/* HEADER */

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

.logout-btn {
    background: #d6a52a;
    color: #082c55;
    padding: 10px 18px;
    border: none;
    border-radius: 6px;
    font-weight: bold;
    cursor: pointer;
}

/* MAIN CONTAINER */

.container {
    width: 90%;
    max-width: 1200px;
    margin: 35px auto;
}

/* WELCOME SECTION */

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

/* STATUS */

.status {
    display: inline-block;
    margin-top: 18px;
    padding: 9px 16px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: bold;
}

.active {
    background: #d4edda;
    color: #155724;
}

.pending {
    background: #fff3cd;
    color: #856404;
}

.inactive {
    background: #f8d7da;
    color: #721c24;
}

/* SECTION TITLE */

.section-title {
    margin-bottom: 20px;
    color: #082c55;
}

/* DASHBOARD CARDS */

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

.card a:hover {
    color: #d6a52a;
}

/* PROFILE */

.profile {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-top: 30px;
    box-shadow: 0 3px 12px rgba(0,0,0,0.06);
}

.profile p {
    margin-top: 14px;
    color: #526174;
    line-height: 1.5;
}

.profile strong {
    color: #082c55;
}

/* VERIFICATION MESSAGE */

.notice {
    background: #fff3cd;
    color: #856404;
    padding: 20px;
    border-radius: 8px;
    margin-bottom: 25px;
    line-height: 1.6;
}

/* FOOTER */

footer {
    text-align: center;
    padding: 25px;
    color: #777;
    margin-top: 40px;
}

/* MOBILE */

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

        <span>Employer Portal</span>

        <form method="POST" action="">
            <input
                type="hidden"
                name="csrf_token"
                value="<?php echo htmlspecialchars($_SESSION['csrf_token']); ?>"
            >

            <button type="submit" name="logout" class="logout-btn">
                Logout
            </button>
        </form>

    </div>

</header>

<div class="container">

    <section class="welcome">

        <h1>
            Welcome,
            <?php echo htmlspecialchars($companyName); ?>!
        </h1>

        <p>
            Welcome to your KIMO Employer Dashboard.
            Find talented people, publish job opportunities
            and connect with the right candidates.
        </p>

        <span class="status <?php echo htmlspecialchars($status); ?>">
            Account Status:
            <?php echo htmlspecialchars(ucfirst($status)); ?>
        </span>

    </section>

    <?php if ($status !== 'active'): ?>

        <div class="notice">

            <h3>Account Verification Required</h3>

            <p>
                Your Employer account is not currently active.
                KIMO Administration must verify your account
                before you can publish job vacancies.
            </p>

        </div>

    <?php else: ?>

        <h2 class="section-title">Employer Dashboard</h2>

        <div class="cards">

            <div class="card">

                <h3>Post a Job</h3>

                <p>
                    Publish a new job vacancy and reach qualified
                    job seekers across Rwanda.
                </p>

               <a href="post_job.php">Post a Vacancy</a>

            </div>

            <div class="card">

                <h3>Manage Jobs</h3>

                <p>
                    View, update and manage the job vacancies
                    published by your organization.
                </p>

                <a href="manage_jobs.php">Manage Jobs</a>

            </div>

            <div class="card">

                <h3>Applications</h3>

                <p>
                    Review applications and discover candidates
                    interested in your vacancies.
                </p>
<a href="employer_applications.php" class="dashboard-card">
    <h3>Applications</h3>
</a>

            </div>

            <div class="card">

                <h3>Company Profile</h3>

                <p>
                    Review your organization information and
                    professional profile.
                </p>

                <a href="company_profile.php">Company Profile</a>

            </div>

        </div>

    <?php endif; ?>

    <section class="profile" id="profile">

        <h2 class="section-title">Employer Account Information</h2>

        <p>
            <strong>Employer Type:</strong>
            <?php echo htmlspecialchars($employer['employer_type']); ?>
        </p>

        <p>
            <strong>Company / Organization:</strong>
            <?php echo htmlspecialchars($companyName); ?>
        </p>

        <p>
            <strong>Contact Person:</strong>
            <?php echo htmlspecialchars($employer['contact_person']); ?>
        </p>

        <p>
            <strong>Email:</strong>
            <?php echo htmlspecialchars($employer['email']); ?>
        </p>

        <p>
            <strong>Phone:</strong>
            <?php echo htmlspecialchars($employer['phone']); ?>
        </p>

        <p>
            <strong>Country:</strong>
            <?php echo htmlspecialchars($employer['country']); ?>
        </p>

        <p>
            <strong>Business Address:</strong>
            <?php echo htmlspecialchars($employer['business_address'] ?? 'Not provided'); ?>
        </p>

        <p>
            <strong>Industry:</strong>
            <?php echo htmlspecialchars($employer['industry'] ?? 'Not provided'); ?>
        </p>

        <p>
            <strong>Website:</strong>
            <?php echo htmlspecialchars($employer['website'] ?? 'Not provided'); ?>
        </p>

    </section>

</div>

<footer>
    © <?php echo date('Y'); ?> KIMO Travel Agency. All Rights Reserved.
</footer>

</body>
</html>