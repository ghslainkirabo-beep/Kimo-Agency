
<?php
session_start();

require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['visa_csrf_token'])) {
    $_SESSION['visa_csrf_token'] = bin2hex(random_bytes(32));
}

$isLoggedIn = isset($_SESSION['jobseeker_id'])
    && ($_SESSION['user_role'] ?? '') === 'jobseeker';

$jobSeekerId = $isLoggedIn ? (int) $_SESSION['jobseeker_id'] : null;
$jobSeekerName = $isLoggedIn
    ? ($_SESSION['jobseeker_name'] ?? '')
    : '';

$countries = [];
$errors = [];
$successApplicationNumber = '';

$visaTypes = [
    'Tourist Visa',
    'Business Visa',
    'Student Visa',
    'Work Visa',
    'Family Visit Visa',
    'Transit Visa',
    'Other'
];

/* Load active countries */
try {
    $stmt = $pdo->query("
        SELECT id, country_name
        FROM countries
        WHERE status = 'active'
        ORDER BY country_name ASC
    ");

    $countries = $stmt->fetchAll(PDO::FETCH_ASSOC);

} catch (PDOException $e) {
    error_log("Visa application country loading error: " . $e->getMessage());
    $errors[] = "We could not load destination countries. Please try again later.";
}

/* Form values */
$applicantName = $jobSeekerName;
$applicantEmail = '';
$applicantPhone = '';
$countryId = '';
$visaType = '';
$travelPurpose = '';

/* Submit application */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $applicantName = trim($_POST['applicant_name'] ?? '');
    $applicantEmail = trim($_POST['applicant_email'] ?? '');
    $applicantPhone = trim($_POST['applicant_phone'] ?? '');
    $countryId = (int) ($_POST['country_id'] ?? 0);
    $visaType = trim($_POST['visa_type'] ?? '');
    $travelPurpose = trim($_POST['travel_purpose'] ?? '');
    $csrfToken = $_POST['csrf_token'] ?? '';

    if (
        empty($csrfToken) ||
        !hash_equals($_SESSION['visa_csrf_token'], $csrfToken)
    ) {
        $errors[] = "Your session has expired. Please refresh the page and try again.";
    }

    if ($applicantName === '' || strlen($applicantName) > 150) {
        $errors[] = "Please enter your full name.";
    }

    if (
        !filter_var($applicantEmail, FILTER_VALIDATE_EMAIL) ||
        strlen($applicantEmail) > 150
    ) {
        $errors[] = "Please enter a valid email address.";
    }

    if ($applicantPhone === '' || strlen($applicantPhone) > 30) {
        $errors[] = "Please enter your phone number.";
    }

    if ($countryId <= 0) {
        $errors[] = "Please select your destination country.";
    }

    if (!in_array($visaType, $visaTypes, true)) {
        $errors[] = "Please select a valid visa type.";
    }

   if (($_POST['agree_terms'] ?? '') !== 'yes') {
    $errors[] = "Please accept the application terms before submitting.";
}

    /* Confirm selected country is active */
    if ($countryId > 0) {
        $countryCheck = $pdo->prepare("
            SELECT id
            FROM countries
            WHERE id = :id AND status = 'active'
            LIMIT 1
        ");

        $countryCheck->execute(['id' => $countryId]);

        if (!$countryCheck->fetch()) {
            $errors[] = "The selected country is unavailable. Please choose another country.";
        }
    }

    if (empty($errors)) {

        try {
            $pdo->beginTransaction();

            /*
             * Unique application number.
             * Example: KIMO-VISA-2026-A1B2C3D4
             */
            $applicationNumber = 'KIMO-VISA-' .
                date('Y') . '-' .
                strtoupper(bin2hex(random_bytes(4)));

            $insert = $pdo->prepare("
                INSERT INTO visa_applications (
                    application_number,
                    job_seeker_id,
                    country_id,
                    applicant_name,
                    applicant_email,
                    applicant_phone,
                    visa_type,
                    travel_purpose,
                    service_fee,
                    currency,
                    application_status
                ) VALUES (
                    :application_number,
                    :job_seeker_id,
                    :country_id,
                    :applicant_name,
                    :applicant_email,
                    :applicant_phone,
                    :visa_type,
                    :travel_purpose,
                    NULL,
                    'RWF',
                    'submitted'
                )
            ");

            $insert->execute([
                'application_number' => $applicationNumber,
                'job_seeker_id' => $jobSeekerId,
                'country_id' => $countryId,
                'applicant_name' => $applicantName,
                'applicant_email' => $applicantEmail,
                'applicant_phone' => $applicantPhone,
                'visa_type' => $visaType,
                'travel_purpose' => $travelPurpose
            ]);

            $applicationId = (int) $pdo->lastInsertId();

            /* Record initial application status */
            $history = $pdo->prepare("
                INSERT INTO visa_status_history (
                    visa_application_id,
                    old_status,
                    new_status,
                    status_note,
                    changed_by,
                    changed_by_role
                ) VALUES (
                    :application_id,
                    NULL,
                    'submitted',
                    :note,
                    NULL,
                    'system'
                )
            ");

            $history->execute([
                'application_id' => $applicationId,
                'note' => 'Visa assistance application submitted successfully.'
            ]);

            $pdo->commit();

            $successApplicationNumber = $applicationNumber;

            /* Clear form values after successful submission */
            $applicantName = '';
            $applicantEmail = '';
            $applicantPhone = '';
            $countryId = '';
            $visaType = '';
            $travelPurpose = '';

            $_SESSION['visa_csrf_token'] = bin2hex(random_bytes(32));

        } catch (Throwable $e) {

            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            error_log("Visa application submission error: " . $e->getMessage());

            $errors[] = "We could not submit your application. Please try again.";
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Apply for Visa | KIMO</title>

    <link rel="stylesheet" href="../css/visa-assistance.css">
</head>

<body class="application-page">

<header class="visa-header">
    <div class="container header-content">

        <a href="visa_assistance.php" class="logo">
            KIMO<span>.</span>
            <small>VISA ASSISTANCE</small>
        </a>

        <a href="visa_assistance.php" class="back-home">
            ← Back to Home
        </a>

    </div>
</header>

<section class="application-hero">
    <div class="container">
        <span class="section-tag">START YOUR JOURNEY</span>
        <h1>Visa Assistance Application</h1>
        <p>
            Tell us about your travel plans. Our team will review
            your request and guide you through the next steps.
        </p>
    </div>
</section>

<main class="application-main">
    <div class="container application-layout">

        <div class="application-form-card">

            <?php if ($successApplicationNumber !== ''): ?>

                <div class="application-success">
                    <div class="success-icon">✓</div>

                    <h2>Application Submitted Successfully!</h2>

                    <p>
                        Thank you for choosing KIMO. Your visa assistance
                        request has been received.
                    </p>

                    <div class="application-number-box">
                        <span>Your Application Number</span>

                        <strong id="applicationNumber">
                            <?= htmlspecialchars($successApplicationNumber) ?>
                        </strong>

                        <button type="button" id="copyApplicationNumber">
                            Copy Number
                        </button>
                    </div>

                    <div class="next-step-note">
                        <h3>What happens next?</h3>
                        <p>
                            Our team will review your application and
                            contact you using the details you provided.
                            We will communicate the service fee and
                            payment instructions before payment is made.
                        </p>
                    </div>

<div style="display:flex; gap:12px; flex-wrap:wrap; margin-top:20px;">

    <a href="visa_payment.php"
       class="btn btn-gold">
        Proceed to Payment →
    </a>

    <a href="visa_assistance.php"
       class="btn btn-blue">
        Back to Visa Assistance
    </a>

</div>
                </div>

            <?php else: ?>

                <div class="form-heading">
                    <span class="section-tag">APPLICATION FORM</span>
                    <h2>Tell Us About Yourself</h2>
                    <p>
                        Fields marked with * are required.
                    </p>
                </div>

                <?php if (!empty($errors)): ?>
                    <div class="form-errors">
                        <strong>Please correct the following:</strong>

                        <ul>
                            <?php foreach ($errors as $error): ?>
                                <li><?= htmlspecialchars($error) ?></li>
                            <?php endforeach; ?>
                        </ul>
                    </div>
                <?php endif; ?>

                <form method="POST" action="visa_application.php">

                    <input
                        type="hidden"
                        name="csrf_token"
                        value="<?= htmlspecialchars($_SESSION['visa_csrf_token']) ?>"
                    >

                    <div class="form-section-title">
                        <span>01</span>
                        Personal Information
                    </div>

                    <div class="form-grid">

                        <div class="form-group full-width">
                            <label for="applicant_name">
                                Full Name *
                            </label>

                            <input
                                type="text"
                                id="applicant_name"
                                name="applicant_name"
                                maxlength="150"
                                placeholder="Enter your full name"
                                value="<?= htmlspecialchars($applicantName) ?>"
                                required
                            >
                        </div>

                        <div class="form-group">
                            <label for="applicant_email">
                                Email Address *
                            </label>

                            <input
                                type="email"
                                id="applicant_email"
                                name="applicant_email"
                                maxlength="150"
                                placeholder="example@email.com"
                                value="<?= htmlspecialchars($applicantEmail) ?>"
                                required
                            >
                        </div>

                        <div class="form-group">
                            <label for="applicant_phone">
                                Phone Number *
                            </label>

                            <input
                                type="tel"
                                id="applicant_phone"
                                name="applicant_phone"
                                maxlength="30"
                                placeholder="+250 7XX XXX XXX"
                                value="<?= htmlspecialchars($applicantPhone) ?>"
                                required
                            >
                        </div>

                    </div>

                    <div class="form-section-title">
                        <span>02</span>
                        Travel Information
                    </div>

                    <div class="form-grid">

                        <div class="form-group">
                            <label for="country_id">
                                Destination Country *
                            </label>

                            <select id="country_id" name="country_id" required>
                                <option value="">Select destination country</option>

                                <?php foreach ($countries as $country): ?>
                                    <option
                                        value="<?= (int) $country['id'] ?>"
                                        <?= (string) $countryId === (string) $country['id'] ? 'selected' : '' ?>
                                    >
                                        <?= htmlspecialchars($country['country_name']) ?>
                                    </option>
                                <?php endforeach; ?>

                            </select>
                        </div>

                        <div class="form-group">
                            <label for="visa_type">
                                Visa Type *
                            </label>

                            <select id="visa_type" name="visa_type" required>
                                <option value="">Select visa type</option>

                                <?php foreach ($visaTypes as $type): ?>
                                    <option
                                        value="<?= htmlspecialchars($type) ?>"
                                        <?= $visaType === $type ? 'selected' : '' ?>
                                    >
                                        <?= htmlspecialchars($type) ?>
                                    </option>
                                <?php endforeach; ?>

                            </select>
                        </div>

                        <div class="form-group full-width">
                            <label for="travel_purpose">
                                Tell Us About Your Travel Plans
                            </label>

                            <textarea
                                id="travel_purpose"
                                name="travel_purpose"
                                rows="5"
                                maxlength="5000"
                                placeholder="Briefly explain why you want to travel, your plans and any important details..."
                            ><?= htmlspecialchars($travelPurpose) ?></textarea>
                        </div>

                    </div>

                    <div class="application-notice">
                        <strong>Important information</strong>

                        <p>
                            Submitting this form is free. KIMO will first
                            review your request and communicate the agreed
                            service fee. At least 50% of that fee must be
                            paid and confirmed before processing begins.
                        </p>

                        <p>
                            Visa approval is determined by the relevant
                            embassy or immigration authority.
                        </p>
                    </div>

                    <label class="terms-check">
                        <input type="checkbox" name="agree_terms" value="yes" required>
                        <span>
                            I confirm that the information provided is
                            accurate and agree to be contacted by KIMO
                            regarding this application.
                        </span>
                    </label>

                    <button type="submit" class="btn btn-gold submit-application">
                        Submit Visa Application
                        <span>→</span>
                    </button>

                </form>

            <?php endif; ?>

        </div>

        <aside class="application-sidebar">

            <div class="sidebar-card">
                <div class="sidebar-icon">🌍</div>

                <h3>Your Journey Starts Here</h3>

                <p>
                    KIMO is here to help you understand and organize
                    your visa assistance process.
                </p>
            </div>

            <div class="sidebar-card">
                <h3>What You Need</h3>

                <ul>
                    <li>✓ Your full name</li>
                    <li>✓ A valid email address</li>
                    <li>✓ Your phone number</li>
                    <li>✓ Destination country</li>
                    <li>✓ Type of visa</li>
                </ul>
            </div>

            <div class="sidebar-card payment-info-card">
                <h3>Payment Policy</h3>

                <p>
                    No payment is required when submitting this request.
                    The service fee will be communicated after review.
                </p>

                <div class="payment-percentage">50%</div>

                <strong>Minimum payment before processing</strong>

                <p>
                    Payment must be manually confirmed by KIMO Admin.
                </p>
            </div>

            <div class="sidebar-help">
                <h3>Need Help?</h3>
                <p>
                    Contact the KIMO team if you need assistance
                    completing your application.
                </p>
            </div>

        </aside>

    </div>
</main>

<footer class="visa-footer">
    <div class="container footer-bottom">
        <p>&copy; <?= date('Y') ?> KIMO. All Rights Reserved.</p>
        <span>Your Journey. Our Guidance.</span>
    </div>
</footer>

<script>
const copyButton = document.getElementById('copyApplicationNumber');

if (copyButton) {
    copyButton.addEventListener('click', async function () {
        const number = document.getElementById('applicationNumber').textContent.trim();

        try {
            await navigator.clipboard.writeText(number);
            copyButton.textContent = 'Copied!';
        } catch (error) {
            copyButton.textContent = 'Copy unavailable';
        }
    });
}
</script>

</body>
</html>
