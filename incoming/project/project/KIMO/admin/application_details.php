
<?php
session_start();

require_once "../config/database.php";

// Admin security check
if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

// Get Application ID
$applicationId = filter_input(
    INPUT_GET,
    'application_id',
    FILTER_VALIDATE_INT
);

if (!$applicationId || $applicationId <= 0) {
    http_response_code(400);
    exit("Invalid application.");
}

// Get applicant details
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

    LEFT JOIN employers
        ON jobs.employer_id = employers.id

    WHERE applications.id = :application_id

    LIMIT 1
";

$stmt = $pdo->prepare($sql);

$stmt->execute([
    'application_id' => $applicationId
]);

$applicant = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$applicant) {
    http_response_code(404);
    exit("Applicant not found.");
}

// Secure output
function showAdminValue($value) {

    if ($value === null || trim((string)$value) === '') {
        return 'Not provided';
    }

    return htmlspecialchars(
        (string)$value,
        ENT_QUOTES,
        'UTF-8'
    );
}

$applicantName = trim(
    $applicant['first_name'] . ' ' . $applicant['last_name']
);

$status = strtolower($applicant['application_status']);

$safeStatus = preg_replace(
    '/[^a-z0-9_-]/',
    '',
    $status
);
?>

<style>
.admin-applicant-details {
    width: 100%;
    color: #18304f;
    padding-bottom: 25px;
}

.admin-applicant-details * {
    box-sizing: border-box;
}

.admin-applicant-details .details-header {
    background: #073b78;
    color: white;
    padding: 25px;
    border-radius: 9px;
    margin-bottom: 20px;
}

.admin-applicant-details .details-header h2 {
    margin-bottom: 8px;
    font-size: 24px;
}

.admin-applicant-details .details-header p {
    color: #e0e9f5;
    font-size: 13px;
}

.admin-applicant-details .profile-box {
    background: white;
    padding: 25px;
    border-radius: 9px;
    border: 1px solid #e5eaf1;
    margin-bottom: 18px;
}

.admin-applicant-details .profile-box h3 {
    color: #073b78;
    margin-bottom: 18px;
    padding-bottom: 12px;
    border-bottom: 2px solid #e5eaf1;
    font-size: 17px;
}

.admin-applicant-details .details-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 15px;
}

.admin-applicant-details .detail {
    background: #f8faff;
    padding: 13px;
    border-radius: 6px;
    overflow-wrap: anywhere;
}

.admin-applicant-details .detail.full {
    grid-column: 1 / -1;
}

.admin-applicant-details .detail label {
    display: block;
    color: #64748b;
    font-size: 11px;
    font-weight: bold;
    margin-bottom: 8px;
    text-transform: uppercase;
}

.admin-applicant-details .detail p {
    font-size: 13px;
    line-height: 1.7;
    white-space: pre-wrap;
}

.admin-applicant-details .status {
    display: inline-block;
    padding: 7px 12px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: bold;
    text-transform: capitalize;
}

.admin-applicant-details .application-pending {
    background: #fff2cc;
    color: #805b00;
}

.admin-applicant-details .application-reviewed {
    background: #dbeafe;
    color: #1d4ed8;
}

.admin-applicant-details .application-shortlisted {
    background: #ede9fe;
    color: #6d28d9;
}

.admin-applicant-details .application-rejected {
    background: #fee2e2;
    color: #b91c1c;
}

.admin-applicant-details .application-hired {
    background: #dcfce7;
    color: #15803d;
}

.admin-applicant-details .back-applications {
    display: inline-block;
    margin-top: 5px;
    padding: 11px 17px;
    background: #0B3B70;
    color: white;
    border-radius: 6px;
    text-decoration: none;
    font-size: 13px;
    font-weight: bold;
}

.admin-applicant-details .back-applications:hover {
    background: #D4AF37;
    color: #062647;
}

.admin-applicant-details .cv-uploaded {
    color: #15803d;
    font-weight: bold;
}

.admin-applicant-details .cv-missing {
    color: #b91c1c;
    font-weight: bold;
}

@media(max-width: 650px) {

    .admin-applicant-details .details-grid {
        grid-template-columns: 1fr;
    }

    .admin-applicant-details .detail.full {
        grid-column: auto;
    }

    .admin-applicant-details .profile-box {
        padding: 17px;
    }
}
</style>


<div class="admin-applicant-details">

    <div class="details-header">

        <h2>Applicant Profile</h2>

        <p>
            Complete applicant information and application details.
        </p>

    </div>


    <!-- PERSONAL INFORMATION -->

    <div class="profile-box">

        <h3>Personal Information</h3>

        <div class="details-grid">

            <div class="detail">
                <label>Full Name</label>
                <p><?= showAdminValue($applicantName) ?></p>
            </div>

            <div class="detail">
                <label>Gender</label>
                <p><?= showAdminValue($applicant['gender']) ?></p>
            </div>

            <div class="detail">
                <label>Date of Birth</label>
                <p><?= showAdminValue($applicant['date_of_birth']) ?></p>
            </div>

            <div class="detail">
                <label>National ID</label>
                <p><?= showAdminValue($applicant['national_id']) ?></p>
            </div>

            <div class="detail">
                <label>Phone Number</label>
                <p><?= showAdminValue($applicant['phone']) ?></p>
            </div>

            <div class="detail">
                <label>Email Address</label>
                <p><?= showAdminValue($applicant['email']) ?></p>
            </div>

            <div class="detail full">
                <label>Location</label>
                <p><?= showAdminValue($applicant['location']) ?></p>
            </div>

        </div>

    </div>


    <!-- EDUCATION AND PROFESSIONAL INFORMATION -->

    <div class="profile-box">

        <h3>Education and Professional Information</h3>

        <div class="details-grid">

            <div class="detail">
                <label>Education</label>
                <p><?= showAdminValue($applicant['education']) ?></p>
            </div>

            <div class="detail">
                <label>Field of Study</label>
                <p><?= showAdminValue($applicant['field_of_study']) ?></p>
            </div>

            <div class="detail full">
                <label>Skills</label>
                <p><?= showAdminValue($applicant['skills']) ?></p>
            </div>

            <div class="detail full">
                <label>Work Experience</label>
                <p><?= showAdminValue($applicant['experience']) ?></p>
            </div>

            <div class="detail full">
                <label>About the Applicant</label>
                <p><?= showAdminValue($applicant['about']) ?></p>
            </div>

        </div>

    </div>


    <!-- APPLICATION INFORMATION -->

    <div class="profile-box">

        <h3>Application Information</h3>

        <div class="details-grid">

            <div class="detail">
                <label>Job Applied For</label>
                <p><?= showAdminValue($applicant['job_title']) ?></p>
            </div>

            <div class="detail">
                <label>Company</label>
                <p><?= showAdminValue($applicant['company_name']) ?></p>
            </div>

            <div class="detail">
                <label>Date Applied</label>
                <p><?= showAdminValue($applicant['applied_at']) ?></p>
            </div>

            <div class="detail">
                <label>Application Status</label>

                <p>
                    <span class="status application-<?= htmlspecialchars($safeStatus) ?>">
                        <?= showAdminValue($status) ?>
                    </span>
                </p>
            </div>

           <div class="detail">
    <label>CV</label>

    <?php if (!empty($applicant['cv_path'])): ?>

        <a
            href="download_cv.php?application_id=<?= (int)$applicant['application_id'] ?>"
            class="back-applications"
            style="margin-top:0;"
        >
            Download Applicant CV
        </a>

    <?php else: ?>

        <p class="cv-missing">No CV Uploaded</p>

    <?php endif; ?>

</div>

                <?php if (!empty($applicant['cv_path'])): ?>

                    <p class="cv-uploaded">
                        CV Uploaded
                    </p>

                <?php else: ?>

                    <p class="cv-missing">
                        No CV Uploaded
                    </p>

                <?php endif; ?>

            </div>

            <div class="detail">
                <label>Application ID</label>
                <p>#<?= (int)$applicant['application_id'] ?></p>
            </div>

        </div>

    </div>


    <!-- COVER LETTER -->

    <div class="profile-box">

        <h3>Cover Letter</h3>

        <div class="detail">

            <p><?= showAdminValue($applicant['cover_letter']) ?></p>

        </div>

    </div>


    <a
        href="applications.php?partial=1"
        class="back-applications"
        id="backToApplications"
    >
        &larr; Back to Applications
    </a>

</div>
