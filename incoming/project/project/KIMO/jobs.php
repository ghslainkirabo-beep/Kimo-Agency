
<?php
require_once __DIR__ . '/config/database.php';

/* ==========================================
   KIMO PUBLIC JOBS PAGE
========================================== */

function kimoEscape($value) {
    return htmlspecialchars(
        (string)($value ?? ''),
        ENT_QUOTES,
        'UTF-8'
    );
}

function kimoJobDate($date) {
    if (empty($date)) {
        return 'Not specified';
    }

    $timestamp = strtotime($date);

    return $timestamp
        ? date('M d, Y', $timestamp)
        : 'Not specified';
}

function kimoJobExcerpt($text, $limit = 220) {
    $text = trim(preg_replace('/\s+/', ' ', strip_tags((string)$text)));

    if (function_exists('mb_strimwidth')) {
        return mb_strimwidth($text, 0, $limit, '...', 'UTF-8');
    }

    return strlen($text) > $limit
        ? substr($text, 0, $limit - 3) . '...'
        : $text;
}

/* SEARCH AND FILTERS */

$search = trim($_GET['search'] ?? '');
$category = trim($_GET['category'] ?? '');
$location = trim($_GET['location'] ?? '');
$employmentType = trim($_GET['type'] ?? '');

$jobs = [];
$categories = [];
$locations = [];
$employmentTypes = [];
$pageError = '';

try {

    /* FILTER OPTIONS */

    $categories = $pdo->query("
        SELECT DISTINCT job_category
        FROM jobs
        WHERE status = 'published'
          AND job_category IS NOT NULL
          AND job_category <> ''
        ORDER BY job_category ASC
    ")->fetchAll(PDO::FETCH_COLUMN);

    $locations = $pdo->query("
        SELECT DISTINCT location
        FROM jobs
        WHERE status = 'published'
          AND location IS NOT NULL
          AND location <> ''
        ORDER BY location ASC
    ")->fetchAll(PDO::FETCH_COLUMN);

    $employmentTypes = $pdo->query("
        SELECT DISTINCT employment_type
        FROM jobs
        WHERE status = 'published'
          AND employment_type IS NOT NULL
          AND employment_type <> ''
        ORDER BY employment_type ASC
    ")->fetchAll(PDO::FETCH_COLUMN);


    /* JOB SEARCH CONDITIONS */

    $conditions = ["j.status = 'published'"];
    $params = [];

    if ($search !== '') {

        $conditions[] = "(
            j.job_title LIKE ?
            OR j.job_category LIKE ?
            OR j.job_description LIKE ?
            OR j.location LIKE ?
            OR j.employment_type LIKE ?
            OR j.salary LIKE ?
            OR e.company_name LIKE ?
            OR e.contact_person LIKE ?
        )";

        $searchValue = '%' . $search . '%';

        for ($i = 0; $i < 8; $i++) {
            $params[] = $searchValue;
        }
    }

    if ($category !== '') {
        $conditions[] = "j.job_category = ?";
        $params[] = $category;
    }

    if ($location !== '') {
        $conditions[] = "j.location = ?";
        $params[] = $location;
    }

    if ($employmentType !== '') {
        $conditions[] = "j.employment_type = ?";
        $params[] = $employmentType;
    }

    $whereSql = implode(' AND ', $conditions);


    /* FETCH ALL PUBLISHED JOBS */

    $sql = "
        SELECT
            j.id,
            j.employer_id,
            j.job_title,
            j.job_category,
            j.job_description,
            j.requirements,
            j.location,
            j.employment_type,
            j.salary,
            j.application_deadline,
            j.created_at,

            e.company_name,
            e.contact_person,

            COALESCE(
                NULLIF(TRIM(e.company_name), ''),
                NULLIF(TRIM(e.contact_person), ''),
                'Employer'
            ) AS employer_name

        FROM jobs j

        LEFT JOIN employers e
            ON j.employer_id = e.id

        WHERE $whereSql

        ORDER BY j.created_at DESC, j.id DESC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

} catch (PDOException $e) {

    error_log($e->getMessage());

    $pageError = 'We could not load job opportunities. Please try again later.';
}

$totalJobs = count($jobs);
?>

<!DOCTYPE html>
<html lang="en">

<head>

    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Find Jobs | KIMO Travel Agency</title>

    <meta name="description"
          content="Discover published job opportunities in Rwanda and abroad with KIMO.">

    <link rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">

    <style>

    /* =====================================
       KIMO GLOBAL STYLES
    ===================================== */

    :root {
        --kimo-blue: #0B3B70;
        --kimo-dark: #062647;
        --kimo-deep: #041B32;
        --kimo-light: #EAF2FA;
        --kimo-gold: #D4AF37;
        --kimo-gold-light: #F5E8B5;
        --kimo-text: #25364A;
        --kimo-muted: #718096;
        --kimo-border: #E3EAF1;
        --kimo-white: #FFFFFF;
    }

    * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
    }

    body {
        font-family: Arial, Helvetica, sans-serif;
        background: #F5F8FC;
        color: var(--kimo-text);
        line-height: 1.6;
    }

    a {
        text-decoration: none;
    }

    /* =====================================
       NAVIGATION HEADER
    ===================================== */

    .kp-navbar {
        width: 100%;
        height: 76px;
        background: var(--kimo-white);
        box-shadow: 0 3px 18px rgba(6, 38, 71, 0.07);

        display: flex;
        align-items: center;

        position: sticky;
        top: 0;
        z-index: 1000;
    }

    .kp-nav-container {
        width: min(1280px, 92%);
        margin: auto;

        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 25px;
    }

    .kp-logo {
        color: var(--kimo-blue);
        font-size: 32px;
        font-weight: 900;
        letter-spacing: -1.5px;
    }

    .kp-logo span {
        color: var(--kimo-gold);
    }

    .kp-nav-links {
        display: flex;
        align-items: center;
        gap: 27px;
    }

    .kp-nav-links a {
        color: var(--kimo-dark);
        font-size: 14px;
        font-weight: 600;
        transition: 0.25s;
    }

    .kp-nav-links a:hover,
    .kp-nav-links a.active {
        color: var(--kimo-gold);
    }

    .kp-login-btn {
        background: var(--kimo-blue);
        color: white !important;
        padding: 11px 23px;
        border-radius: 7px;
    }

    .kp-login-btn:hover {
        background: var(--kimo-dark);
    }


    /* =====================================
       JOBS HERO / INTRO SECTION
    ===================================== */

    .kp-hero {
        background:
            linear-gradient(
                120deg,
                rgba(4, 27, 50, 0.98),
                rgba(11, 59, 112, 0.96)
            );

        padding: 55px 4% 50px;
        color: white;
    }

    .kp-hero-container {
        max-width: 1280px;
        margin: auto;
    }

    .kp-hero-label {
        color: var(--kimo-gold-light);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 2px;
        text-transform: uppercase;
    }

    .kp-hero h1 {
        font-size: clamp(30px, 4vw, 43px);
        line-height: 1.2;
        margin: 12px 0;
        font-weight: 800;
    }

    .kp-hero-description {
        color: #DFEAF5;
        font-size: 16px;
        max-width: 650px;
        margin-bottom: 28px;
    }


    /* =====================================
       SEARCH AND FILTERS
    ===================================== */

    .kp-search-form {
        background: white;
        padding: 12px;
        border-radius: 12px;

        display: grid;
        grid-template-columns: 2fr 1fr 1fr 1fr auto;
        gap: 9px;

        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.16);
    }

    .kp-search-field {
        display: flex;
        align-items: center;
        gap: 9px;

        border: 1px solid var(--kimo-border);
        border-radius: 7px;
        padding: 0 12px;
        min-width: 0;
        background: white;
    }

    .kp-search-field i {
        color: var(--kimo-blue);
        font-size: 14px;
    }

    .kp-search-field input,
    .kp-search-field select {
        width: 100%;
        height: 46px;
        border: none;
        outline: none;
        background: transparent;
        font-size: 13px;
        color: var(--kimo-text);
        min-width: 0;
    }

    .kp-search-field select {
        cursor: pointer;
    }

    .kp-search-btn {
        border: none;
        background: var(--kimo-gold);
        color: var(--kimo-deep);
        font-size: 14px;
        font-weight: 800;
        border-radius: 7px;
        padding: 0 22px;
        cursor: pointer;
        transition: 0.25s;
        white-space: nowrap;
    }

    .kp-search-btn:hover {
        background: var(--kimo-gold-light);
    }


    /* =====================================
       MAIN PAGE LAYOUT - 70 / 30
    ===================================== */

    .kp-main-container {
        width: min(1280px, 92%);
        margin: 38px auto 65px;

        display: grid;
        grid-template-columns: minmax(0, 7fr) minmax(270px, 3fr);
        gap: 30px;

        align-items: start;
    }

    .kp-jobs-section {
        min-width: 0;
    }

    .kp-section-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 15px;
        margin-bottom: 22px;
    }

    .kp-section-heading h2 {
        color: var(--kimo-dark);
        font-size: 25px;
        line-height: 1.3;
    }

    .kp-section-heading p {
        color: var(--kimo-muted);
        font-size: 13px;
        margin-top: 4px;
    }

    .kp-jobs-count {
        background: var(--kimo-light);
        color: var(--kimo-blue);
        border-radius: 20px;
        padding: 7px 13px;
        white-space: nowrap;
        font-size: 12px;
        font-weight: 700;
    }


    /* =====================================
       INDIVIDUAL JOB CARDS
    ===================================== */

    .kp-job-card {
        background: white;
        border: 1px solid var(--kimo-border);
        border-radius: 13px;

        padding: 23px;
        margin-bottom: 19px;

        box-shadow: 0 3px 12px rgba(6, 38, 71, 0.035);
        transition: 0.25s;
    }

    .kp-job-card:hover {
        border-color: #BCCFE2;
        box-shadow: 0 9px 25px rgba(6, 38, 71, 0.08);
        transform: translateY(-2px);
    }

    .kp-job-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 15px;
    }

    .kp-job-title {
        color: var(--kimo-blue);
        font-size: 20px;
        font-weight: 800;
        line-height: 1.4;
        overflow-wrap: anywhere;
    }

    .kp-company-name {
        color: #34465C;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.6px;
        text-transform: uppercase;
        margin-top: 5px;
    }

    .kp-published {
        display: inline-flex;
        align-items: center;
        gap: 6px;

        background: #E6F7EC;
        color: #168346;
        border-radius: 20px;
        padding: 6px 11px;

        font-size: 11px;
        font-weight: 800;
        white-space: nowrap;
    }

    .kp-job-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 19px;
        margin: 17px 0;
    }

    .kp-job-meta span {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        color: var(--kimo-muted);
        font-size: 13px;
    }

    .kp-job-meta i {
        color: var(--kimo-gold);
    }

    .kp-job-description {
        color: #64748B;
        font-size: 14px;
        line-height: 1.7;
        margin: 10px 0 17px;
        overflow-wrap: anywhere;
    }

    .kp-job-bottom {
        border-top: 1px solid #EDF1F5;
        padding-top: 16px;

        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 13px;
        flex-wrap: wrap;
    }

    .kp-job-deadline {
        color: var(--kimo-muted);
        font-size: 12px;
    }

    .kp-job-deadline strong {
        color: var(--kimo-dark);
    }

    .kp-job-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
    }

    .kp-view-btn,
    .kp-apply-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;

        border-radius: 6px;
        padding: 9px 15px;

        font-size: 12px;
        font-weight: 700;
        transition: 0.25s;
        cursor: pointer;
    }

    .kp-view-btn {
        color: var(--kimo-blue);
        border: 1px solid #B8CBE0;
        background: white;
    }

    .kp-view-btn:hover {
        background: var(--kimo-light);
    }

    .kp-apply-btn {
        color: white;
        background: var(--kimo-blue);
        border: 1px solid var(--kimo-blue);
    }

    .kp-apply-btn:hover {
        background: var(--kimo-dark);
    }


    /* =====================================
       JOB DETAILS EXPANSION
    ===================================== */

    .kp-job-details {
        margin-top: 14px;
        background: #F7FAFD;
        border-radius: 8px;
        border: 1px solid var(--kimo-border);
        padding: 14px;
    }

    .kp-job-details h4 {
        color: var(--kimo-dark);
        font-size: 14px;
        margin: 13px 0 5px;
    }

    .kp-job-details p {
        color: #5F6F82;
        font-size: 13px;
        line-height: 1.7;
        overflow-wrap: anywhere;
    }

    .kp-job-details h4:first-child {
        margin-top: 0;
    }


    /* =====================================
       EMPTY AND ERROR MESSAGES
    ===================================== */

    .kp-empty,
    .kp-error {
        background: white;
        border-radius: 12px;
        border: 1px solid var(--kimo-border);
        padding: 45px 20px;
        text-align: center;
    }

    .kp-empty i {
        font-size: 38px;
        color: #AABDD0;
        margin-bottom: 13px;
    }

    .kp-empty h3 {
        color: var(--kimo-dark);
        font-size: 19px;
        margin-bottom: 7px;
    }

    .kp-empty p,
    .kp-error p {
        color: var(--kimo-muted);
        font-size: 13px;
    }

    .kp-error {
        color: #991B1B;
        background: #FFF5F5;
    }

    .kp-clear-filter {
        display: inline-block;
        color: var(--kimo-blue);
        font-weight: 700;
        font-size: 13px;
        margin-top: 13px;
    }


    /* =====================================
       RIGHT SIDEBAR ADVERTISEMENTS
    ===================================== */

    .kp-sidebar {
        position: sticky;
        top: 98px;
        min-width: 0;
    }

    .kp-sidebar-heading {
        color: var(--kimo-dark);
        font-size: 20px;
        margin-bottom: 16px;
    }

    .kp-ad-card {
        background: white;
        border: 1px solid var(--kimo-border);
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 21px;
        box-shadow: 0 3px 13px rgba(6, 38, 71, 0.05);
        transition: 0.25s;
    }

    .kp-ad-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 9px 22px rgba(6, 38, 71, 0.09);
    }

    .kp-ad-image {
        width: 100%;
        height: 175px;
        overflow: hidden;
    }

    .kp-ad-image img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.4s;
    }

    .kp-ad-card:hover .kp-ad-image img {
        transform: scale(1.04);
    }

    .kp-ad-content {
        padding: 18px;
    }

    .kp-ad-label {
        color: #B28B1A;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 1.4px;
        text-transform: uppercase;
    }

    .kp-ad-content h3 {
        color: var(--kimo-blue);
        font-size: 18px;
        margin: 7px 0;
    }

    .kp-ad-content p {
        color: var(--kimo-muted);
        font-size: 13px;
        line-height: 1.65;
        margin-bottom: 14px;
    }

    .kp-ad-link {
        display: inline-flex;
        align-items: center;
        gap: 8px;

        color: var(--kimo-blue);
        font-weight: 800;
        font-size: 12px;
    }

    .kp-ad-link:hover {
        color: #B28B1A;
    }


    /* =====================================
       FOOTER
    ===================================== */

    .kp-footer {
        background: var(--kimo-deep);
        color: #DCE6F0;
        padding: 28px 4%;
        text-align: center;
        font-size: 13px;
    }

    .kp-footer strong {
        color: var(--kimo-gold);
    }


    /* =====================================
       RESPONSIVE DESIGN
    ===================================== */

    @media (max-width: 1050px) {

        .kp-search-form {
            grid-template-columns: 1fr 1fr;
        }

        .kp-search-btn {
            min-height: 46px;
        }

        .kp-main-container {
            gap: 20px;
        }

    }

    @media (max-width: 800px) {

        .kp-main-container {
            grid-template-columns: 1fr;
        }

        .kp-sidebar {
            position: static;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 15px;
        }

        .kp-sidebar-heading {
            grid-column: 1 / -1;
            margin-bottom: 0;
        }

        .kp-ad-card {
            margin-bottom: 0;
        }

    }

    @media (max-width: 650px) {

        .kp-navbar {
            height: auto;
            padding: 14px 0;
        }

        .kp-nav-container {
            flex-wrap: wrap;
        }

        .kp-logo {
            font-size: 27px;
        }

        .kp-nav-links {
            width: 100%;
            gap: 18px;
            overflow-x: auto;
            padding: 7px 0;
        }

        .kp-nav-links a {
            white-space: nowrap;
            font-size: 12px;
        }

        .kp-hero {
            padding: 38px 4%;
        }

        .kp-search-form {
            grid-template-columns: 1fr;
        }

        .kp-search-btn {
            min-height: 47px;
        }

        .kp-main-container {
            margin-top: 25px;
        }

        .kp-section-heading {
            align-items: flex-start;
        }

        .kp-section-heading h2 {
            font-size: 21px;
        }

        .kp-job-card {
            padding: 17px;
        }

        .kp-job-title {
            font-size: 17px;
        }

        .kp-job-meta {
            gap: 11px 17px;
        }

        .kp-job-bottom {
            align-items: flex-start;
            flex-direction: column;
        }

        .kp-sidebar {
            grid-template-columns: 1fr;
        }

        .kp-ad-image {
            height: 190px;
        }

    }

    </style>

</head>

<body>

    <!-- =================================
         NAVIGATION HEADER
    ================================== -->

    <header class="kp-navbar">

        <div class="kp-nav-container">

            <a href="index.php" class="kp-logo">
                KIMO<span>.</span>
            </a>

            <nav class="kp-nav-links">

                <a href="index.php">Home</a>

                <a href="jobs.php" class="active">Find Jobs</a>

                <a href="pages/visa_assistance.php">
                    Visa Assistance
                </a>

                <a href="services/working-abroad.php">
                    Work Abroad
                </a>

                <a href="login.php" class="kp-login-btn">
                    Login
                </a>

            </nav>

        </div>

    </header>


    <!-- =================================
         HERO AND SEARCH SECTION
    ================================== -->

    <section class="kp-hero">

        <div class="kp-hero-container">

            <span class="kp-hero-label">
                KIMO CAREER OPPORTUNITIES
            </span>

            <h1>Find Your Next Opportunity</h1>

            <p class="kp-hero-description">
                Discover jobs that match your skills, experience
                and career goals. Your next opportunity starts here.
            </p>


            <!-- SEARCH FORM -->

            <form method="GET" action="jobs.php" class="kp-search-form">

                <div class="kp-search-field">

                    <i class="fas fa-magnifying-glass"></i>

                    <input
                        type="text"
                        name="search"
                        placeholder="Job title, keyword or company..."
                        value="<?= kimoEscape($search) ?>"
                    >

                </div>


                <div class="kp-search-field">

                    <i class="fas fa-layer-group"></i>

                    <select name="category">

                        <option value="">All Categories</option>

                        <?php foreach ($categories as $item): ?>

                            <option
                                value="<?= kimoEscape($item) ?>"
                                <?= $category === $item ? 'selected' : '' ?>
                            >
                                <?= kimoEscape($item) ?>
                            </option>

                        <?php endforeach; ?>

                    </select>

                </div>


                <div class="kp-search-field">

                    <i class="fas fa-location-dot"></i>

                    <select name="location">

                        <option value="">All Locations</option>

                        <?php foreach ($locations as $item): ?>

                            <option
                                value="<?= kimoEscape($item) ?>"
                                <?= $location === $item ? 'selected' : '' ?>
                            >
                                <?= kimoEscape($item) ?>
                            </option>

                        <?php endforeach; ?>

                    </select>

                </div>


                <div class="kp-search-field">

                    <i class="fas fa-briefcase"></i>

                    <select name="type">

                        <option value="">All Job Types</option>

                        <?php foreach ($employmentTypes as $item): ?>

                            <option
                                value="<?= kimoEscape($item) ?>"
                                <?= $employmentType === $item ? 'selected' : '' ?>
                            >
                                <?= kimoEscape($item) ?>
                            </option>

                        <?php endforeach; ?>

                    </select>

                </div>


                <button type="submit" class="kp-search-btn">
                    <i class="fas fa-search"></i>
                    Search Jobs
                </button>

            </form>

        </div>

    </section>


    <!-- =================================
         MAIN CONTENT - JOBS AND SIDEBAR
    ================================== -->

    <main class="kp-main-container">


        <!-- LEFT SIDE: JOB LISTINGS (70%) -->

        <section class="kp-jobs-section">

            <div class="kp-section-heading">

                <div>

                    <h2>More jobs in Rwanda</h2>

                    <p>
                        Explore published jobs from employers on KIMO.
                    </p>

                </div>

                <span class="kp-jobs-count">
                    <?= number_format($totalJobs) ?> Jobs Found
                </span>

            </div>


            <?php if ($pageError): ?>

                <div class="kp-error">
                    <p><?= kimoEscape($pageError) ?></p>
                </div>


            <?php elseif (!empty($jobs)): ?>


                <?php foreach ($jobs as $job): ?>

                    <article class="kp-job-card">

                        <div class="kp-job-top">

                            <div>

                                <h3 class="kp-job-title">
                                    <?= kimoEscape($job['job_title']) ?>
                                </h3>

                                <p class="kp-company-name">
                                    <?= kimoEscape($job['employer_name']) ?>
                                </p>

                            </div>

                            <span class="kp-published">
                                <i class="fas fa-circle"></i>
                                PUBLISHED
                            </span>

                        </div>


                        <!-- JOB INFORMATION -->

                        <div class="kp-job-meta">

                            <span>
                                <i class="fas fa-location-dot"></i>
                                <?= kimoEscape($job['location'] ?: 'Location not specified') ?>
                            </span>

                            <span>
                                <i class="fas fa-briefcase"></i>
                                <?= kimoEscape($job['employment_type'] ?: 'Not specified') ?>
                            </span>

                            <span>
                                <i class="fas fa-layer-group"></i>
                                <?= kimoEscape($job['job_category'] ?: 'General') ?>
                            </span>

                            <span>
                                <i class="fas fa-money-bill-wave"></i>

                                <?= !empty($job['salary'])
                                    ? kimoEscape($job['salary'])
                                    : 'Salary not specified' ?>
                            </span>

                        </div>


                        <!-- SHORT DESCRIPTION -->

                        <p class="kp-job-description">
                            <?= kimoEscape(
                                kimoJobExcerpt($job['job_description'])
                            ) ?>
                        </p>


                        <!-- JOB DEADLINE AND ACTIONS -->

                        <div class="kp-job-bottom">

                            <div class="kp-job-deadline">

                                <i class="far fa-calendar-check"></i>

                                Application Deadline:

                                <strong>
                                    <?= kimoEscape(
                                        kimoJobDate($job['application_deadline'])
                                    ) ?>
                                </strong>

                            </div>


                            <div class="kp-job-actions">

                                <a
                                    href="#job-details-<?= (int)$job['id'] ?>"
                                    class="kp-view-btn"
                                    onclick="document.getElementById('job-details-<?= (int)$job['id'] ?>').open = true;"
                                >
                                    View Details
                                    <i class="fas fa-arrow-right"></i>
                                </a>

                                <a
                                    href="login.php"
                                    class="kp-apply-btn"
                                >
                                    Apply Now
                                    <i class="fas fa-paper-plane"></i>
                                </a>

                            </div>

                        </div>


                        <!-- EXPANDABLE JOB DETAILS -->

                        <details
                            class="kp-job-details"
                            id="job-details-<?= (int)$job['id'] ?>"
                        >

                            <summary>
                                Close Job Details
                            </summary>

                            <h4>Job Description</h4>

                            <p>
                                <?= nl2br(kimoEscape(
                                    $job['job_description'] ?: 'No description provided.'
                                )) ?>
                            </p>


                            <h4>Requirements</h4>

                            <p>
                                <?= nl2br(kimoEscape(
                                    $job['requirements'] ?: 'No requirements provided.'
                                )) ?>
                            </p>


                            <h4>Job Information</h4>

                            <p>
                                <strong>Job ID:</strong>
                                <?= (int)$job['id'] ?>
                            </p>

                            <p>
                                <strong>Company:</strong>
                                <?= kimoEscape($job['employer_name']) ?>
                            </p>

                            <p>
                                <strong>Location:</strong>
                                <?= kimoEscape($job['location']) ?>
                            </p>

                            <p>
                                <strong>Employment Type:</strong>
                                <?= kimoEscape($job['employment_type']) ?>
                            </p>

                            <p>
                                <strong>Salary:</strong>
                                <?= kimoEscape($job['salary'] ?: 'Not specified') ?>
                            </p>

                            <p>
                                <strong>Posted On:</strong>
                                <?= kimoEscape(kimoJobDate($job['created_at'])) ?>
                            </p>

                            <p>
                                <strong>Application Deadline:</strong>
                                <?= kimoEscape(kimoJobDate($job['application_deadline'])) ?>
                            </p>


                            <div style="margin-top: 15px;">

                                <a href="login.php" class="kp-apply-btn">
                                    Apply for This Job
                                    <i class="fas fa-arrow-right"></i>
                                </a>

                            </div>

                        </details>

                    </article>

                <?php endforeach; ?>


            <?php else: ?>


                <!-- NO JOBS FOUND -->

                <div class="kp-empty">

                    <i class="fas fa-briefcase"></i>

                    <h3>No Job Opportunities Found</h3>

                    <p>
                        There are no published jobs matching your search.
                        Please try different keywords or filters.
                    </p>

                    <a href="jobs.php" class="kp-clear-filter">
                        Clear Search and View All Jobs
                    </a>

                </div>

            <?php endif; ?>

        </section>



        <!-- RIGHT SIDE: ADVERTISEMENTS (30%) -->

        <aside class="kp-sidebar">

            <h2 class="kp-sidebar-heading">
                Explore More with KIMO
            </h2>


            <!-- VISA ASSISTANCE ADVERTISEMENT -->

            <article class="kp-ad-card">

                <div class="kp-ad-image">

                    <img
                        src="assets/paris.JPG"
                        alt="International travel and visa assistance"
                    >

                </div>

                <div class="kp-ad-content">

                    <span class="kp-ad-label">
                        Travel Services
                    </span>

                    <h3>Visa Assistance</h3>

                    <p>
                        Planning to travel abroad?
                        Get guidance and support with your visa journey
                        and international travel plans.
                    </p>

                    <a
                        href="pages/visa_assistance.php"
                        class="kp-ad-link"
                    >
                        Explore Visa Services
                        <i class="fas fa-arrow-right"></i>
                    </a>

                </div>

            </article>


            <!-- WORK ABROAD ADVERTISEMENT -->

            <article class="kp-ad-card">

                <div class="kp-ad-image">

                    <img
                        src="assets/world.JPG"
                        alt="International work opportunities"
                    >

                </div>

                <div class="kp-ad-content">

                    <span class="kp-ad-label">
                        Global Opportunities
                    </span>

                    <h3>Work Abroad</h3>

                    <p>
                        Explore international career opportunities
                        and discover ways to take your professional
                        journey further.
                    </p>

                    <a
                        href="pages/visa_assistance.php"
                        class="kp-ad-link"
                    >
                        Explore Work Abroad
                        <i class="fas fa-arrow-right"></i>
                    </a>

                </div>

            </article>

        </aside>


    </main>


    <!-- =================================
         FOOTER
    ================================== -->

    <footer class="kp-footer">

        <p>
            &copy; <?= date('Y') ?>
            <strong>KIMO Travel Agency</strong>.
            All Rights Reserved.
        </p>

    </footer>

</body>
</html>
