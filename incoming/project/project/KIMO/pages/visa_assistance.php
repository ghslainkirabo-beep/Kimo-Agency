
<?php
session_start();

require_once __DIR__ . '/../config/database.php';

/*
|--------------------------------------------------------------------------
| Load active destination countries
|--------------------------------------------------------------------------
*/
$countries = [];

try {
    $stmt = $pdo->query("
        SELECT id, country_name, country_code, flag
        FROM countries
        WHERE status = 'active'
        ORDER BY country_name ASC
    ");

    $countries = $stmt->fetchAll(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    error_log("Visa countries error: " . $e->getMessage());
}

$isLoggedIn = isset($_SESSION['jobseeker_id'])
    && ($_SESSION['user_role'] ?? '') === 'jobseeker';

$jobSeekerName = $_SESSION['jobseeker_name'] ?? '';

$faqs = [
    [
        'question' => 'Can I apply without having a KIMO account?',
        'answer' => 'Yes. You can submit a visa assistance request as a guest. You do not need to create a KIMO account.'
    ],
    [
        'question' => 'How much do I need to pay before processing starts?',
        'answer' => 'At least 50% of the agreed KIMO service fee must be paid and confirmed by our admin before processing begins. You may also pay the full amount upfront.'
    ],
    [
        'question' => 'How do I submit my payment proof?',
        'answer' => 'You will be able to upload your payment proof as a PDF and provide the payment details when submitting your payment.'
    ],
    [
        'question' => 'Can I track my visa application?',
        'answer' => 'Yes. You can track your application using the application details provided after submission. Logged-in job seekers can also access their applications through their KIMO account.'
    ],
    [
        'question' => 'Does KIMO guarantee visa approval?',
        'answer' => 'No. Visa approval is determined by the relevant embassy or immigration authority. KIMO provides assistance and guidance throughout the process.'
    ]
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>KIMO Visa Assistance | Your Journey Starts Here</title>

    <meta name="description" content="Get professional visa assistance with KIMO. Explore destinations, understand the process and get support with your visa application.">

    <link rel="stylesheet" href="../css/visa-assistance.css">
</head>

<body>

<!-- ================= HEADER ================= -->
<header class="visa-header">
    <div class="container header-content">

        <a href="visa_assistance.php" class="logo">
            KIMO<span>.</span>
            <small>VISA ASSISTANCE</small>
        </a>

        <button class="menu-toggle" id="menuToggle"
                aria-label="Open navigation menu"
                aria-expanded="false">
            <span></span>
            <span></span>
            <span></span>
        </button>

        <nav class="main-nav" id="mainNav">
              <a href="../index.php" class="btn btn-gold">
            Kimo home <span>→</span>
        </a>
            <a href="visa_assistance.php" class="active">Visa home</a>
            <a href="#destinations">Destinations</a>
            <a href="#services">Visa Services</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#faq">FAQs</a>
            <a href="#apply" class="nav-apply">Apply Now</a>

            <?php if ($isLoggedIn): ?>
                <span class="welcome-user">
                    Hello, <?= htmlspecialchars($jobSeekerName) ?>
                </span>
            <?php else: ?>
                <a href="../login.php">Login</a>
            <?php endif; ?>
        </nav>

    </div>
</header>


<!-- ================= HERO SECTION ================= -->
<section class="hero">
    <div class="hero-overlay"></div>

    <div class="container hero-content">
        <div class="hero-text">

            <span class="hero-label">
                YOUR JOURNEY. OUR GUIDANCE.
            </span>

            <h1>
                Your Dream Destination.
                <span>Your Visa Journey Starts Here.</span>
            </h1>

            <p>
                Planning to travel abroad? KIMO provides professional
                visa assistance and guidance to help you prepare for
                your journey with confidence.
            </p>

            <div class="hero-buttons">
                <a href="#apply" class="btn btn-gold">
                    Start Your Application
                    <span>→</span>
                </a>

                <a href="#how-it-works" class="btn btn-outline">
                    How It Works
                </a>
            </div>

            <div class="hero-trust">
                <span>✓ Professional Guidance</span>
                <span>✓ Clear Process</span>
                <span>✓ Application Support</span>
            </div>

        </div>
    </div>

    <div class="hero-bottom">
        <div class="container hero-bottom-content">
            <span>Explore opportunities beyond borders</span>
            <span class="hero-bottom-line"></span>
            <span>KIMO Visa Assistance</span>
        </div>
    </div>
</section>


<!-- ================= DESTINATIONS ================= -->
<section class="section destinations" id="destinations">
    <div class="container">

        <div class="section-heading">
            <span class="section-tag">EXPLORE THE WORLD</span>
            <h2>Where Would You Like to Go?</h2>
            <p>
                Discover your next destination. Choose a country and
                let KIMO guide you through the visa assistance process.
            </p>
        </div>

        <?php if (!empty($countries)): ?>

            <div class="destination-grid">

                <?php foreach ($countries as $country): ?>
                    <article class="destination-card">

                        <div class="country-visual">
                            <?php if (!empty($country['flag'])): ?>
                                <img
                                    src="../<?= htmlspecialchars($country['flag']) ?>"
                                    alt="<?= htmlspecialchars($country['country_name']) ?> flag"
                                    loading="lazy">
                            <?php else: ?>
                                <span class="country-globe">🌍</span>
                            <?php endif; ?>
                        </div>

                        <div class="destination-info">
                            <h3>
                                <?= htmlspecialchars($country['country_name']) ?>
                            </h3>

                            <a href="#apply" class="text-link">
                                Get Visa Assistance <span>→</span>
                            </a>
                        </div>

                    </article>
                <?php endforeach; ?>

            </div>

        <?php else: ?>

            <div class="empty-countries">
                <span>🌍</span>
                <h3>New destinations coming soon</h3>
                <p>
                    Our destination list is being updated.
                    Please check again soon.
                </p>
            </div>

        <?php endif; ?>

    </div>
</section>


<!-- ================= SERVICES ================= -->
<section class="section services" id="services">
    <div class="container">

        <div class="section-heading">
            <span class="section-tag">WHAT WE OFFER</span>
            <h2>Our Visa Assistance Services</h2>
            <p>
                Get guidance and support at different stages of
                your visa application journey.
            </p>
        </div>

        <div class="service-grid">

            <article class="service-card">
                <div class="service-icon">✈</div>
                <h3>Travel Visa Assistance</h3>
                <p>
                    Guidance for people planning international travel
                    for personal and other permitted purposes.
                </p>
            </article>

            <article class="service-card">
                <div class="service-icon">🎓</div>
                <h3>Study Visa Guidance</h3>
                <p>
                    Support in understanding study visa requirements
                    and preparing relevant application documents.
                </p>
            </article>

            <article class="service-card">
                <div class="service-icon">💼</div>
                <h3>Work Visa Guidance</h3>
                <p>
                    Guidance for applicants exploring employment
                    opportunities abroad and related visa processes.
                </p>
            </article>

            <article class="service-card">
                <div class="service-icon">📄</div>
                <h3>Document Preparation</h3>
                <p>
                    Assistance in organizing and reviewing documents
                    required for your visa application.
                </p>
            </article>

        </div>

    </div>
</section>


<!-- ================= HOW IT WORKS ================= -->
<section class="section how-it-works" id="how-it-works">
    <div class="container">

        <div class="section-heading">
            <span class="section-tag">SIMPLE & CLEAR</span>
            <h2>How KIMO Visa Assistance Works</h2>
            <p>
                Follow these simple steps to get started.
            </p>
        </div>

        <div class="steps-grid">

            <article class="step-card">
                <span class="step-number">01</span>
                <div class="step-icon">📝</div>
                <h3>Submit Your Request</h3>
                <p>
                    Complete the visa assistance form with your
                    personal details and travel plans.
                </p>
            </article>

            <article class="step-card">
                <span class="step-number">02</span>
                <div class="step-icon">📞</div>
                <h3>Get Contacted</h3>
                <p>
                    Our team reviews your request and guides you
                    on the next steps and service fee.
                </p>
            </article>

            <article class="step-card">
                <span class="step-number">03</span>
                <div class="step-icon">💳</div>
                <h3>Make Your Payment</h3>
                <p>
                    Pay at least 50% of the agreed service fee.
                    Your payment must be confirmed by our admin.
                </p>
            </article>

            <article class="step-card">
                <span class="step-number">04</span>
                <div class="step-icon">🌍</div>
                <h3>Follow Your Progress</h3>
                <p>
                    Receive updates and track the progress
                    of your visa assistance application.
                </p>
            </article>

        </div>

    </div>
</section>


<!-- ================= WHY CHOOSE KIMO ================= -->
<section class="section why-kimo">
    <div class="container why-grid">

        <div class="why-image">
            <div class="why-image-overlay">
                <span>YOUR JOURNEY MATTERS</span>
                <h3>Go Further With KIMO.</h3>
            </div>
        </div>

        <div class="why-content">
            <span class="section-tag">WHY CHOOSE US?</span>

            <h2>Guidance You Can Trust Along Your Journey</h2>

            <p>
                At KIMO, we aim to make the visa assistance process
                clearer, more organized and easier to understand.
            </p>

            <ul class="benefit-list">
                <li>
                    <span>✓</span>
                    Clear information about the process
                </li>
                <li>
                    <span>✓</span>
                    Organized application support
                </li>
                <li>
                    <span>✓</span>
                    Transparent service fee communication
                </li>
                <li>
                    <span>✓</span>
                    Application progress updates
                </li>
                <li>
                    <span>✓</span>
                    Support for account holders and guests
                </li>
            </ul>

            <a href="#apply" class="btn btn-blue">
                Get Started <span>→</span>
            </a>
        </div>

    </div>
</section>


<!-- ================= FAQ ================= -->
<section class="section faq-section" id="faq">
    <div class="container">

        <div class="section-heading">
            <span class="section-tag">HAVE QUESTIONS?</span>
            <h2>Frequently Asked Questions</h2>
            <p>
                Find answers to common questions about our
                visa assistance service.
            </p>
        </div>

        <div class="faq-list">

            <?php foreach ($faqs as $index => $faq): ?>
                <details class="faq-item" <?= $index === 0 ? 'open' : '' ?>>
                    <summary>
                        <?= htmlspecialchars($faq['question']) ?>
                        <span class="faq-plus">+</span>
                    </summary>

                    <p>
                        <?= htmlspecialchars($faq['answer']) ?>
                    </p>
                </details>
            <?php endforeach; ?>

        </div>

    </div>
</section>


<!-- ================= CALL TO ACTION ================= -->
<section class="apply-section" id="apply">
    <div class="container apply-content">

        <div>
            <span class="section-tag">YOUR NEXT CHAPTER STARTS HERE</span>
            <h2>Ready to Begin Your Visa Journey?</h2>
            <p>
                Take the first step today. KIMO is ready to guide you.
            </p>
        </div>

        <a href="visa_application.php" class="btn btn-gold">
            Apply for Visa <span>→</span>
        </a>

        <a href="visa_payment.php" class="btn btn-gold">
    <i class="fas fa-credit-card"></i>
   If you have applied for visa BEFORE  Make a Payment
</a>

    </div>
</section>


<!-- ================= FOOTER ================= -->
<footer class="visa-footer">
    <div class="container footer-grid">

        <div class="footer-brand">
            <a href="visa_assistance.php" class="logo footer-logo">
                KIMO<span>.</span>
                <small>VISA ASSISTANCE</small>
            </a>

            <p>
                Helping you prepare for opportunities
                and journeys beyond borders.
            </p>
        </div>

        <div class="footer-column">
            <h3>Quick Links</h3>
            <a href="visa_assistance.php">Home</a>
            <a href="#destinations">Destinations</a>
            <a href="#services">Our Services</a>
            <a href="#how-it-works">How It Works</a>
        </div>

        <div class="footer-column">
            <h3>Support</h3>
            <a href="#faq">FAQs</a>
            <a href="#apply">Apply for Visa</a>
            <a href="../login.php">KIMO Login</a>
        </div>

        <div class="footer-column">
            <h3>Important Notice</h3>
            <p>
                KIMO provides visa assistance and guidance.
                Final visa decisions are made by the relevant
                embassy or immigration authority.
            </p>
        </div>

    </div>

    <div class="footer-bottom">
        <div class="container">
            <p>
                &copy; <?= date('Y') ?> KIMO. All Rights Reserved.
            </p>
            <span>Your Journey. Our Guidance.</span>
        </div>
    </div>
</footer>


<script>
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

menuToggle.addEventListener('click', function () {
    const isOpen = mainNav.classList.toggle('show');

    menuToggle.classList.toggle('active', isOpen);
    menuToggle.setAttribute('aria-expanded', isOpen);
});

mainNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
        mainNav.classList.remove('show');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
    });
});
</script>

</body>
</html>
