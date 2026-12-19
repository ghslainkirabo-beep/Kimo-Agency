
<?php
require_once __DIR__ . '/config/database.php';

header('Content-Type: text/html; charset=UTF-8');

$jobsPerPage = 3;

$jobsPage = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT);

if (!$jobsPage || $jobsPage < 1) {
    $jobsPage = 1;
}

// Count published jobs
$countJobs = $pdo->prepare("
    SELECT COUNT(*)
    FROM jobs
    WHERE status = 'published'
");

$countJobs->execute();

$totalPublishedJobs = (int) $countJobs->fetchColumn();

$totalJobPages = (int) ceil($totalPublishedJobs / $jobsPerPage);

if ($totalJobPages > 0 && $jobsPage > $totalJobPages) {
    $jobsPage = $totalJobPages;
}

$jobsOffset = ($jobsPage - 1) * $jobsPerPage;

// Retrieve published jobs
$publishedJobsStmt = $pdo->prepare("
    SELECT
        j.id,
        j.job_title,
        j.job_category,
        j.job_description,
        j.location,
        j.employment_type,
        j.salary,
        j.application_deadline,
        j.created_at,

        COALESCE(
            NULLIF(e.company_name, ''),
            NULLIF(e.contact_person, ''),
            'Unknown Employer'
        ) AS company_name

    FROM jobs j

    LEFT JOIN employers e
        ON j.employer_id = e.id

    WHERE j.status = 'published'

    ORDER BY j.created_at DESC

    LIMIT :limit OFFSET :offset
");

$publishedJobsStmt->bindValue(':limit', $jobsPerPage, PDO::PARAM_INT);
$publishedJobsStmt->bindValue(':offset', $jobsOffset, PDO::PARAM_INT);

$publishedJobsStmt->execute();

$publishedJobs = $publishedJobsStmt->fetchAll(PDO::FETCH_ASSOC);

// Escape output
$escape = static function ($value) {
    return htmlspecialchars(
        (string) ($value ?? ''),
        ENT_QUOTES,
        'UTF-8'
    );
};
?>

<div class="published-jobs-grid">

    <?php if (!empty($publishedJobs)): ?>

        <?php foreach ($publishedJobs as $job): ?>

            <article class="published-job-card">

                <div class="published-job-top">
                    <div class="published-job-icon">💼</div>

                    <span class="published-job-status" data-i18n="job-published">
                        Published
                    </span>
                </div>

                <h3><?= $escape($job['job_title']) ?></h3>

                <p class="published-job-company">
                    🏢 <?= $escape($job['company_name']) ?>
                </p>

                <div class="published-job-details">

                    <div>
                        <span>📍</span>
                        <?= $escape($job['location']) ?>
                    </div>

                    <div>
                        <span>📂</span>
                        <?= $escape($job['job_category']) ?>
                    </div>

                    <div>
                        <span>🕒</span>
                        <?= $escape($job['employment_type']) ?>
                    </div>

                    <div>
                        <span>💰</span>

                        <?php if (!empty($job['salary'])): ?>
                            <?= $escape($job['salary']) ?>
                        <?php else: ?>
                            <span data-i18n="not-specified">Not specified</span>
                        <?php endif; ?>
                    </div>

                </div>

                <?php if (!empty($job['job_description'])): ?>
                    <div class="published-job-description">
                        <?= nl2br($escape($job['job_description'])) ?>
                    </div>
                <?php endif; ?>

                <div class="published-job-deadline">

                    <strong data-i18n="application-deadline">
                        Application Deadline:
                    </strong>

                    <?php if (!empty($job['application_deadline'])): ?>

                        <?= $escape(
                            date('d M Y', strtotime($job['application_deadline']))
                        ) ?>

                    <?php else: ?>

                        <span data-i18n="not-specified">Not specified</span>

                    <?php endif; ?>

                </div>

                <div class="published-job-actions">

                    <a
                        href="apply_job.php?job_id=<?= (int) $job['id'] ?>"
                        class="published-apply-btn"
                        data-i18n="apply-now"
                    >Apply Now →</a>

                </div>

            </article>

        <?php endforeach; ?>

    <?php else: ?>

        <div class="published-jobs-empty">

            <div>📭</div>

            <h3 data-i18n="no-jobs-title">No Published Jobs Yet</h3>

            <p data-i18n="no-jobs-description">
                There are currently no published job vacancies.
                Please check again later.
            </p>

        </div>

    <?php endif; ?>

</div>

<?php if ($totalJobPages > 1): ?>

    <div class="published-jobs-pagination">

        <?php if ($jobsPage > 1): ?>

            <a href="#" data-page="<?= $jobsPage - 1 ?>" data-i18n="previous">
                ← Previous
            </a>

        <?php endif; ?>

        <?php
        $startJobPage = max(1, $jobsPage - 2);
        $endJobPage = min($totalJobPages, $jobsPage + 2);
        ?>

        <?php for ($i = $startJobPage; $i <= $endJobPage; $i++): ?>

            <a
                href="#"
                data-page="<?= $i ?>"
                class="<?= $i === $jobsPage ? 'active' : '' ?>"
            ><?= $i ?></a>

        <?php endfor; ?>

        <?php if ($jobsPage < $totalJobPages): ?>

            <a href="#" data-page="<?= $jobsPage + 1 ?>" data-i18n="next">
                Next →
            </a>

        <?php endif; ?>

    </div>

<?php endif; ?>
