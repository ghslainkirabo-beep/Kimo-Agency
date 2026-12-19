
<?php
session_start();

require_once "config/database.php";

// Employer security check
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    header("Location: login.php");
    exit;
}

$employerId = (int) $_SESSION['employer_id'];

$applicationId = filter_input(
    INPUT_GET,
    'application_id',
    FILTER_VALIDATE_INT
);

if (!$applicationId || $applicationId <= 0) {
    exit("Invalid application.");
}

// Get applicant details only if the application belongs
// to a job owned by this employer
$sql = "
    SELECT
        applications.id AS application_id,
        applications.status AS application_status,
        applications.applied_at,
        jobs.job_title,
        job_seekers.first_name,
        job_seekers.last_name,
        job_seekers.gender,
        job_seekers.date_of_birth,
        job_seekers.national_id,
        job_seekers.phone,
        job_seekers.email,
        job_seekers.location,
        job_seekers.education,
        job_seekers.field_of_study,
        job_seekers.skills,
        job_seekers.experience,
        job_seekers.about,
        job_seekers.cv_path
    FROM applications
    INNER JOIN jobs
        ON applications.job_id = jobs.id
    INNER JOIN job_seekers
        ON applications.job_seeker_id = job_seekers.id
    WHERE applications.id = ?
      AND jobs.employer_id = ?
    LIMIT 1
";

$stmt = $pdo->prepare($sql);
$stmt->execute([$applicationId, $employerId]);

$applicant = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$applicant) {
    http_response_code(404);
    exit("Applicant not found.");
}

function showValue($value) {
    return htmlspecialchars(
        (string) ($value ?? 'Not provided'),
        ENT_QUOTES,
        'UTF-8'
    );
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Applicant Details</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f3f6fb;
    color: #18304f;
    padding: 25px 15px;
}

.container {
    max-width: 950px;
    margin: auto;
}

.header {
    background: #073b78;
    color: white;
    padding: 28px;
    border-radius: 10px;
    margin-bottom: 22px;
}

.header h1 {
    margin-bottom: 8px;
}

.header p {
    color: #e0e9f5;
}

.profile-box {
    background: white;
    padding: 28px;
    border-radius: 10px;
    box-shadow: 0 3px 15px rgba(0,0,0,0.05);
    margin-bottom: 20px;
}

.profile-box h2 {
    color: #073b78;
    margin-bottom: 20px;
    padding-bottom: 12px;
    border-bottom: 2px solid #e5eaf1;
}

.details-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
}

.detail {
    padding: 12px;
    background: #f8faff;
    border-radius: 6px;
    overflow-wrap: anywhere;
}

.detail.full {
    grid-column: 1 / -1;
}

.detail label {
    display: block;
    color: #64748b;
    font-size: 12px;
    font-weight: bold;
    margin-bottom: 8px;
    text-transform: uppercase;
}

.detail p {
    line-height: 1.6;
    white-space: pre-wrap;
}

.status {
    display: inline-block;
    padding: 7px 12px;
    border-radius: 20px;
    background: #e8eff9;
    color: #073b78;
    font-weight: bold;
    text-transform: capitalize;
}

.download-btn {
    display: inline-block;
    background: #073b78;
    color: white;
    padding: 12px 18px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: bold;
}

.download-btn:hover {
    background: #d6a62e;
    color: #10294b;
}

.no-cv {
    color: #b91c1c;
    font-weight: bold;
}

.back {
    display: inline-block;
    margin-top: 10px;
    color: #073b78;
    text-decoration: none;
    font-weight: bold;
}

@media(max-width: 600px) {
    .details-grid {
        grid-template-columns: 1fr;
    }

    .detail.full {
        grid-column: auto;
    }

    .profile-box {
        padding: 18px;
    }
}
</style>
</head>

<body>

<div class="container">

    <div class="header">
        <h1>Applicant Profile</h1>
        <p>Complete information about the job applicant.</p>
    </div>

    <div class="profile-box">

        <h2>Personal Information</h2>

        <div class="details-grid">

            <div class="detail">
                <label>Full Name</label>
                <p><?= showValue($applicant['first_name'] . ' ' . $applicant['last_name']) ?></p>
            </div>

            <div class="detail">
                <label>Gender</label>
                <p><?= showValue($applicant['gender']) ?></p>
            </div>

            <div class="detail">
                <label>Date of Birth</label>
                <p><?= showValue($applicant['date_of_birth']) ?></p>
            </div>

            <div class="detail">
                <label>National ID</label>
                <p><?= showValue($applicant['national_id']) ?></p>
            </div>

            <div class="detail">
                <label>Phone Number</label>
                <p><?= showValue($applicant['phone']) ?></p>
            </div>

            <div class="detail">
                <label>Email Address</label>
                <p><?= showValue($applicant['email']) ?></p>
            </div>

            <div class="detail full">
                <label>Location</label>
                <p><?= showValue($applicant['location']) ?></p>
            </div>

        </div>
    </div>

    <div class="profile-box">

        <h2>Education and Professional Information</h2>

        <div class="details-grid">

            <div class="detail">
                <label>Education</label>
                <p><?= showValue($applicant['education']) ?></p>
            </div>

            <div class="detail">
                <label>Field of Study</label>
                <p><?= showValue($applicant['field_of_study']) ?></p>
            </div>

            <div class="detail full">
                <label>Skills</label>
                <p><?= showValue($applicant['skills']) ?></p>
            </div>

            <div class="detail full">
                <label>Work Experience</label>
                <p><?= showValue($applicant['experience']) ?></p>
            </div>

            <div class="detail full">
                <label>About the Applicant</label>
                <p><?= showValue($applicant['about']) ?></p>
            </div>

        </div>

    </div>

    <div class="profile-box">

        <h2>Application Information</h2>

        <div class="details-grid">

            <div class="detail">
                <label>Job Applied For</label>
                <p><?= showValue($applicant['job_title']) ?></p>
            </div>

            <div class="detail">
                <label>Date Applied</label>
                <p><?= showValue($applicant['applied_at']) ?></p>
            </div>

            <div class="detail">
                <label>Application Status</label>
                <p>
                    <span class="status">
                        <?= showValue($applicant['application_status']) ?>
                    </span>
                </p>
            </div>

            <div class="detail">
                <label>Applicant CV</label>

                <?php if (!empty($applicant['cv_path'])): ?>

                    <a
                        href="download_cv.php?application_id=<?= (int)$applicant['application_id'] ?>"
                        class="download-btn"
                    >
                        Download CV
                    </a>

                <?php else: ?>

                    <span class="no-cv">No CV Uploaded</span>

                <?php endif; ?>

            </div>

        </div>

    </div>

    <a href="employer_applications.php" class="back">
        ← Back to Applications
    </a>

</div>

</body>
</html>
