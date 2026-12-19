
<?php
session_start();

require_once "config/database.php";

// Protect the page
if (
    !isset($_SESSION['employer_id']) ||
    ($_SESSION['user_role'] ?? '') !== 'employer'
) {
    header("Location: login.php");
    exit;
}

$employerId = (int) $_SESSION['employer_id'];

// Create CSRF security token
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Get applications belonging to this employer
$sql = "SELECT
            applications.id AS application_id,
            applications.cover_letter,
            applications.status AS application_status,
            applications.applied_at,
            jobs.job_title,
            job_seekers.first_name,
            job_seekers.last_name,
            job_seekers.email,
            job_seekers.phone,
            job_seekers.education,
            job_seekers.cv_path
        FROM applications
        INNER JOIN jobs
            ON applications.job_id = jobs.id
        INNER JOIN job_seekers
            ON applications.job_seeker_id = job_seekers.id
        WHERE jobs.employer_id = :employer_id
        ORDER BY applications.applied_at DESC";

$stmt = $pdo->prepare($sql);
$stmt->execute(['employer_id' => $employerId]);

$applications = $stmt->fetchAll(PDO::FETCH_ASSOC);

$totalApplications = count($applications);
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>Applicant Management | KIMO</title>

<style>
* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    font-family: Arial, sans-serif;
}

body {
    background: #f3f6fb;
    color: #18304f;
    padding: 25px;
}

.container {
    max-width: 1450px;
    margin: auto;
}

/* Header */
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 15px;
    margin-bottom: 25px;
}

.header h1 {
    color: #073b78;
    font-size: 28px;
    margin-bottom: 8px;
}

.intro {
    color: #64748b;
    font-size: 14px;
}

.back {
    text-decoration: none;
    background: #073b78;
    color: white;
    padding: 11px 18px;
    border-radius: 6px;
    font-weight: bold;
}

.back:hover {
    background: #d6a62e;
    color: #10294b;
}

/* Summary */
.summary {
    background: white;
    padding: 22px;
    border-radius: 10px;
    border-left: 5px solid #d6a62e;
    box-shadow: 0 3px 12px rgba(0,0,0,0.05);
    margin-bottom: 22px;
    max-width: 260px;
}

.summary h2 {
    color: #073b78;
    font-size: 28px;
    margin-bottom: 5px;
}

.summary p {
    color: #64748b;
    font-size: 14px;
}

/* Search */
.search-box {
    margin-bottom: 18px;
}

.search-box input {
    width: 100%;
    max-width: 450px;
    padding: 13px 15px;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    font-size: 14px;
    outline: none;
}

.search-box input:focus {
    border-color: #073b78;
}

/* Table */
.table-container {
    background: white;
    border-radius: 10px;
    overflow-x: auto;
    box-shadow: 0 3px 15px rgba(0,0,0,0.06);
}

table {
    width: 100%;
    min-width: 1150px;
    border-collapse: collapse;
}

thead {
    background: #073b78;
    color: white;
}

th, td {
    padding: 16px 13px;
    text-align: left;
    border-bottom: 1px solid #e5eaf1;
    font-size: 13px;
    vertical-align: middle;
}

th {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
}

tbody tr:hover {
    background: #f8faff;
}

.applicant-name {
    color: #073b78;
    font-weight: bold;
    font-size: 14px;
    margin-bottom: 5px;
}

.contact {
    color: #64748b;
    line-height: 1.8;
}

/* Status badges */
.status {
    display: inline-block;
    padding: 6px 10px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: bold;
    text-transform: capitalize;
}

.status-pending {
    background: #fff2cc;
    color: #805b00;
}

.status-reviewed {
    background: #dbeafe;
    color: #1d4ed8;
}

.status-shortlisted {
    background: #ede9fe;
    color: #6d28d9;
}

.status-rejected {
    background: #fee2e2;
    color: #b91c1c;
}

.status-hired {
    background: #dcfce7;
    color: #15803d;
}

/* Update status form */
.status-form {
    min-width: 150px;
}

.status-form select {
    width: 100%;
    padding: 9px;
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    margin-bottom: 7px;
    background: white;
}

.status-form button {
    width: 100%;
    padding: 9px;
    background: #073b78;
    color: white;
    border: none;
    border-radius: 5px;
    font-weight: bold;
    cursor: pointer;
}

.status-form button:hover {
    background: #d6a62e;
    color: #10294b;
}

/* Applicant details */
details {
    min-width: 130px;
}

details summary {
    color: #073b78;
    font-weight: bold;
    cursor: pointer;
    margin-bottom: 8px;
}

.letter {
    max-width: 250px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: #f3f6fb;
    padding: 12px;
    border-radius: 6px;
    line-height: 1.6;
    color: #475569;
}

.cv-yes {
    color: #15803d;
    font-weight: bold;
}

.cv-no {
    color: #b91c1c;
    font-weight: bold;
}

/* Empty result */
.empty {
    background: white;
    padding: 40px 20px;
    border-radius: 10px;
    text-align: center;
    color: #64748b;
}

.empty h2 {
    color: #073b78;
    margin-bottom: 10px;
}

.no-results {
    display: none;
    padding: 25px;
    text-align: center;
    color: #64748b;
}

@media (max-width: 600px) {
    body {
        padding: 12px;
    }

    .header h1 {
        font-size: 23px;
    }

    .back {
        width: 100%;
        text-align: center;
    }
}
/* Cover Letter Popup */
.modal {
    display: none;
    position: fixed;
    z-index: 1000;
    inset: 0;
    background: rgba(5, 25, 50, 0.65);
    justify-content: center;
    align-items: center;
    padding: 20px;
}

.modal-content {
    background: white;
    width: 100%;
    max-width: 600px;
    border-radius: 12px;
    padding: 25px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.2);
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid #e5eaf1;
    padding-bottom: 15px;
    margin-bottom: 18px;
}

.modal-header h2 {
    color: #073b78;
    font-size: 20px;
}

.modal-body {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.7;
    color: #475569;
    max-height: 350px;
    overflow-y: auto;
    margin-bottom: 20px;
}

.close-btn {
    background: #073b78;
    color: white;
    border: none;
    padding: 11px 25px;
    border-radius: 6px;
    cursor: pointer;
    font-weight: bold;
}

.close-btn:hover {
    background: #d6a62e;
    color: #10294b;
}

.view-letter-btn {
    background: #e8eff9;
    color: #073b78;
    border: none;
    padding: 9px 12px;
    border-radius: 5px;
    cursor: pointer;
    font-weight: bold;
}
.download-cv-btn {
    display: inline-block;
    background: #073b78;
    color: white;
    padding: 9px 12px;
    text-decoration: none;
    border-radius: 5px;
    font-size: 12px;
    font-weight: bold;
    white-space: nowrap;
}

.download-cv-btn:hover {
    background: #d6a62e;
    color: #10294b;
}
.applicant-link {
    color: #073b78;
    font-weight: bold;
    text-decoration: none;
}

.applicant-link:hover {
    color: #d6a62e;
    text-decoration: underline;
}
</style>
</head>

<body>

<div class="container">

    <div class="header">
        <div>
            <h1>Applicant Management</h1>
            <p class="intro">
                Review, manage and track people applying for your vacancies.
            </p>
        </div>

        <a href="employer_dashboard.php" class="back">
            ← Back to Dashboard
        </a>
    </div>

    <div class="summary">
        <h2><?= $totalApplications ?></h2>
        <p>Total Applications Received</p>
    </div>

    <?php if ($totalApplications > 0): ?>

        <div class="search-box">
            <input
                type="text"
                id="applicantSearch"
                placeholder="Search applicant, email, phone or job title..."
            >
        </div>

        <div class="table-container">

            <table id="applicationsTable">

                <thead>
                    <tr>
                        <th>Applicant</th>
                        <th>Contact Information</th>
                        <th>Education</th>
                        <th>Job Applied</th>
                        <th>Date Applied</th>
                        <th>Status</th>
                        <th>Cover Letter</th>
                        <th>CV</th>
                        <th>Manage Status</th>
                    </tr>
                </thead>

                <tbody>

                <?php foreach ($applications as $application): ?>

                    <?php
                    $status = strtolower($application['application_status']);
                    ?>

                    <tr class="application-row">

                        <td>
                            <div class="applicant-name">
<a
    href="applicant_details.php?application_id=<?= (int)$application['application_id'] ?>"
    class="applicant-link"
>
    <?= htmlspecialchars(
        $application['first_name'] . ' ' .
        $application['last_name']
    ) ?>
</a>
                            </div>
                            <small>
                                Applicant #<?= (int)$application['application_id'] ?>
                            </small>
                        </td>

                        <td class="contact">
                            <?= htmlspecialchars($application['email']) ?>
                            <br>
                            <?= htmlspecialchars($application['phone']) ?>
                        </td>

                        <td>
                            <?= htmlspecialchars(
                                $application['education'] ?: 'Not provided'
                            ) ?>
                        </td>

                        <td>
                            <strong>
                                <?= htmlspecialchars($application['job_title']) ?>
                            </strong>
                        </td>

                        <td>
                            <?= htmlspecialchars($application['applied_at']) ?>
                        </td>

                        <td>
                            <span class="status status-<?= htmlspecialchars($status) ?>">
                                <?= htmlspecialchars($status) ?>
                            </span>
                        </td>

                        <td>
<button
    type="button"
    class="view-letter-btn"
    onclick="openLetter(
        <?= htmlspecialchars(
            json_encode($application['cover_letter'] ?: 'No cover letter provided.'),
            ENT_QUOTES,
            'UTF-8'
        ) ?>,
        <?= htmlspecialchars(
            json_encode($application['first_name'] . ' ' . $application['last_name']),
            ENT_QUOTES,
            'UTF-8'
        ) ?>
    )"
>
    View Letter
</button>
                        </td>

                      <td>
    <?php if (!empty($application['cv_path'])): ?>

        <a
            href="download_cv.php?application_id=<?= (int)$application['application_id'] ?>"
            class="download-cv-btn"
        >
            Download CV
        </a>

    <?php else: ?>

        <span class="cv-no">No CV</span>

    <?php endif; ?>
</td>

                        <td>
                            <form
                                action="update_application_status.php"
                                method="POST"
                                class="status-form"
                            >

                                <input
                                    type="hidden"
                                    name="csrf_token"
                                    value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>"
                                >

                                <input
                                    type="hidden"
                                    name="application_id"
                                    value="<?= (int)$application['application_id'] ?>"
                                >

                                <select name="status" required>
                                    <option value="">Select Status</option>
                                    <option value="reviewed">Reviewed</option>
                                    <option value="shortlisted">Shortlisted</option>
                                    <option value="rejected">Rejected</option>
                                    <option value="hired">Hired</option>
                                </select>

                                <button type="submit">Update</button>

                            </form>
                        </td>

                    </tr>

                <?php endforeach; ?>

                </tbody>

            </table>

            <div class="no-results" id="noResults">
                No matching applicants found.
            </div>

        </div>

    <?php else: ?>

        <div class="empty">
            <h2>No Applications Yet</h2>
            <p>
                Applicants will appear here when they apply for your jobs.
            </p>
        </div>

    <?php endif; ?>

</div>

<script>
const searchInput = document.getElementById('applicantSearch');

if (searchInput) {
    searchInput.addEventListener('input', function () {

        const searchValue = this.value.toLowerCase();
        const rows = document.querySelectorAll('.application-row');

        let visibleCount = 0;

        rows.forEach(function (row) {

            const rowText = row.textContent.toLowerCase();

            if (rowText.includes(searchValue)) {
                row.style.display = '';
                visibleCount++;
            } else {
                row.style.display = 'none';
            }

        });

        document.getElementById('noResults').style.display =
            visibleCount === 0 ? 'block' : 'none';

    });
}
</script>

<div class="modal" id="letterModal">

    <div class="modal-content">

        <div class="modal-header">
            <h2 id="letterTitle">Cover Letter</h2>
        </div>

        <div class="modal-body" id="letterContent"></div>

        <button class="close-btn" onclick="closeLetter()">
            Close
        </button>

    </div>

</div>

<script>
function openLetter(letter, applicant) {
    document.getElementById('letterTitle').textContent =
        'Cover Letter - ' + applicant;

    document.getElementById('letterContent').textContent = letter;

    document.getElementById('letterModal').style.display = 'flex';
}

function closeLetter() {
    document.getElementById('letterModal').style.display = 'none';
}

document.getElementById('letterModal').addEventListener('click', function(event) {
    if (event.target === this) {
        closeLetter();
    }
});
</script>

</body>
</html>
