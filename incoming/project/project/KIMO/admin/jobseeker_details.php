
<?php
session_start();

// Protect Admin Page
if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    exit("Unauthorized access.");
}

require_once "../config/database.php";

$userId = (int)($_GET['id'] ?? 0);

if ($userId <= 0) {
    exit("Invalid Job Seeker ID.");
}

$stmt = $pdo->prepare("
    SELECT *
    FROM job_seekers
    WHERE id = ?
    LIMIT 1
");

$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    exit("Job Seeker not found.");
}

function safeValue($value) {
    if ($value === null || trim((string)$value) === '') {
        return "Not provided";
    }

    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}
?>

<style>
.profile-content {
    width: 100%;
    color: #263238;
}

.profile-header {
    margin-bottom: 22px;
}

.profile-header h1 {
    color: #c2288c;
    font-size: 25px;
    margin-bottom: 7px;
}

.profile-header p {
    color: #87145f;
}

.profile-card {
    background: white;
    padding: 25px;
    border-radius: 12px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    margin-bottom: 20px;
}

.profile-section-title {
    color: #871111;
    font-size: 18px;
    padding-bottom: 12px;
    margin-bottom: 18px;
    border-bottom: 2px solid #eaf2fa;
}

.profile-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
}

.profile-item label {
    display: block;
    color: #64748b;
    font-size: 12px;
    font-weight: bold;
    margin-bottom: 6px;
    text-transform: uppercase;
}

.profile-item p {
    color: #263238;
    font-size: 14px;
    overflow-wrap: anywhere;
}

.profile-status {
    display: inline-block;
    padding: 6px 12px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
}

.profile-status.active {
    background: #dcfce7;
    color: #166534;
}

.profile-status.inactive {
    background: #fee2e2;
    color: #991b1b;
}

.profile-status.pending {
    background: #fef3c7;
    color: #92400e;
}

.profile-text {
    white-space: pre-wrap;
    line-height: 1.7;
    overflow-wrap: anywhere;
}

.profile-back {
    background: #102b50;
    color: white;
    border: none;
    padding: 11px 20px;
    border-radius: 6px;
    cursor: pointer;
    margin-bottom: 20px;
}

.profile-back:hover {
    background: #d6a52a;
}

@media(max-width: 650px) {
    .profile-grid {
        grid-template-columns: 1fr;
    }

    .profile-card {
        padding: 16px;
    }
}
</style>

<div class="profile-content">

    <button
        type="button"
        class="profile-back"
        id="backToJobSeekers"
    >
        ← Back to Job Seekers
    </button>

    <div class="profile-header">
        <h1>Job Seeker Profile</h1>
        <p>Complete information about this registered Job Seeker.</p>
    </div>

    <div class="profile-card">

        <h2 class="profile-section-title">
            Personal Information
        </h2>

        <div class="profile-grid">

            <div class="profile-item">
                <label>Full Name</label>
                <p>
                    <?= safeValue($user['first_name'] . ' ' . $user['last_name']) ?>
                </p>
            </div>

            <div class="profile-item">
                <label>Email Address</label>
                <p><?= safeValue($user['email']) ?></p>
            </div>

            <div class="profile-item">
                <label>Phone Number</label>
                <p><?= safeValue($user['phone']) ?></p>
            </div>

            <div class="profile-item">
                <label>Location</label>
                <p><?= safeValue($user['location']) ?></p>
            </div>

            <div class="profile-item">
                <label>Gender</label>
                <p><?= safeValue($user['gender']) ?></p>
            </div>

            <div class="profile-item">
                <label>Date of Birth</label>
                <p><?= safeValue($user['date_of_birth']) ?></p>
            </div>

            <div class="profile-item">
                <label>National ID</label>
                <p><?= safeValue($user['national_id']) ?></p>
            </div>

            <div class="profile-item">
                <label>Account Status</label>
                <p>
                    <span class="profile-status <?= safeValue($user['status']) ?>">
                        <?= safeValue(ucfirst($user['status'])) ?>
                    </span>
                </p>
            </div>

            <div class="profile-item">
                <label>Registration Source</label>
                <p><?= safeValue($user['registration_source']) ?></p>
            </div>

            <div class="profile-item">
                <label>Registration Date</label>
                <p><?= safeValue($user['created_at']) ?></p>
            </div>

        </div>

    </div>

    <div class="profile-card">

        <h2 class="profile-section-title">
            Education Information
        </h2>

        <div class="profile-grid">

            <div class="profile-item">
                <label>Education Level</label>
                <p><?= safeValue($user['education']) ?></p>
            </div>

            <div class="profile-item">
                <label>Field of Study</label>
                <p><?= safeValue($user['field_of_study']) ?></p>
            </div>

            <div class="profile-item">
                <label>Preferred Job Category</label>
                <p><?= safeValue($user['preferred_category']) ?></p>
            </div>

        </div>

    </div>

    <div class="profile-card">

        <h2 class="profile-section-title">
            Skills and Experience
        </h2>

        <div class="profile-item" style="margin-bottom:20px;">
            <label>Skills</label>
            <p class="profile-text">
                <?= safeValue($user['skills']) ?>
            </p>
        </div>

        <div class="profile-item">
            <label>Work Experience</label>
            <p class="profile-text">
                <?= safeValue($user['experience']) ?>
            </p>
        </div>

    </div>

    <div class="profile-card">

        <h2 class="profile-section-title">
            About the Job Seeker
        </h2>

        <p class="profile-text">
            <?= safeValue($user['about']) ?>
        </p>

    </div>

    <div class="profile-card">

        <h2 class="profile-section-title">
            Curriculum Vitae (CV)
        </h2>

        <?php if (!empty($user['cv_path'])): ?>

            <p>CV has been uploaded by this Job Seeker.</p>

        <?php else: ?>

            <p>No CV has been uploaded.</p>

        <?php endif; ?>

    </div>

</div>
