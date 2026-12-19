<?php
require_once __DIR__ . '/config/database.php';

try {

    $sql = "
        SELECT
            j.id,
            j.job_title,
            j.location,
            j.employment_type,
            j.salary,
            j.application_deadline,
            j.created_at,
            e.company_name,
            e.contact_person

        FROM jobs j

        LEFT JOIN employers e
            ON j.employer_id = e.id

        WHERE j.status = 'published'

        ORDER BY j.created_at DESC

        LIMIT 5
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute();

    $featuredJobs = $stmt->fetchAll(PDO::FETCH_ASSOC);

} catch (PDOException $e) {

    error_log($e->getMessage());
    $featuredJobs = [];

}

/* Latest published job for the hero card */
$heroJob = $featuredJobs[0] ?? null;
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>KIMO | Find Jobs. Explore Opportunities.</title>

    <!-- <link rel="stylesheet" href="css/style.css"> -->
<link rel="stylesheet" href="css/home.css">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">

    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
</head>

<body>
    <div class="top-space"></div>

    <!-- NAVIGATION BAR -->
    <div class="nav-wrapper">
        <nav class="navbar">

            <a href="index.php" class="nav-logo">KIMO<span>.</span></a>

            <button class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Open navigation menu">
                <i class="fas fa-bars"></i>
            </button>

            <ul class="nav-menu" id="navMenu">
                <li><a href="index.php" class="nav-link active">Home</a></li>
                <li><a href="#find-job" class="nav-link">Find Job</a></li>

                <li class="dropdown">
                    <a href="#" class="nav-link dropdown-toggle">
                        Our Services <i class="fas fa-chevron-down"></i>
                    </a>

                    <ul class="dropdown-menu">
                        <li><a href="pages/visa_assistance.php"><i class="fas fa-passport"></i> Visa Assistance</a></li>
                        <li><a href="services/working-abroad.php"><i class="fas fa-plane-departure"></i> Working Abroad</a></li>
                        <li><a href="services/studying-abroad.php"><i class="fas fa-graduation-cap"></i> Studying Abroad</a></li>
                        <li><a href="services/cv.php"><i class="fas fa-file-lines"></i> CV Services</a></li>
                    </ul>
                </li>

                <li><a href="#about-us" class="nav-link">About Us</a></li>
                <li><a href="#contact-us" class="nav-link">Contact Us</a></li>
            </ul>

            <div class="nav-actions">
                <a href="login.php" class="login-btn">Login</a>

                <div class="language-dropdown">
                    <button class="language-btn" id="languageBtn">
                        <i class="fas fa-globe"></i> EN
                        <i class="fas fa-chevron-down"></i>
                    </button>

                    <div class="language-menu" id="languageMenu">
                        <a href="#" class="selected-language">English</a>
                    </div>
                </div>
            </div>

        </nav>
    </div>


    <!-- MAIN HERO SECTION -->
    <main class="homepage-container">

        <section class="hero-layout">

            <!-- LEFT ADVERTISING PANEL -->
            <div class="hero-left">

                <div class="hero-left-slides">

                    <div class="hero-left-slide active"
                         style="background-image:url('https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1200&q=85')">
                    </div>

                    <div class="hero-left-slide"
                         style="background-image:url('https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85')">
                    </div>

                    <div class="hero-left-slide"
                         style="background-image:url('https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=85')">
                    </div>

                </div>

                <div class="hero-left-overlay"></div>

                <div class="hero-left-content">

                    <span class="hero-eyebrow">
                        <i class="fas fa-globe"></i>
                        YOUR FUTURE STARTS HERE
                    </span>

                    <h1>
                        KIMO – Your Gateway to
                        <span>Global Opportunities.</span>
                    </h1>

                    <p>
                        Find Jobs. Explore New Destinations.
                        Build Your Future.
                    </p>

                    <a href="register.php" class="hero-cta">
                        Get Started <i class="fas fa-arrow-right"></i>
                    </a>

                </div>

                <div class="hero-slide-indicators">
                    <span class="active"></span>
                    <span></span>
                    <span></span>
                </div>

            </div>


            <!-- RIGHT SIDE -->
            <div class="hero-right">

                <!-- RIGHT TOP: ADVERTISING SLIDESHOW -->
                <div class="hero-right-top">

                    <div class="right-top-slides">

                        <div class="right-top-slide active"
                             style="background-image:url('https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85')">
                        </div>

                        <div class="right-top-slide"
                             style="background-image:url('https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1100&q=85')">
                        </div>

                        <div class="right-top-slide"
                             style="background-image:url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1100&q=85')">
                        </div>

                    </div>

                    <div class="right-top-overlay"></div>

                    <div class="right-top-content">
                        <span class="right-top-label">DISCOVER MORE WITH KIMO</span>

                        <h2>
                            Opportunities Are
                            <span>Waiting For You.</span>
                        </h2>

                        <p>
                            Connect with employers and discover
                            opportunities beyond borders.
                        </p>
                    </div>

                </div>


                <!-- RIGHT BOTTOM: THREE SERVICE CARDS -->
     <div class="hero-right-bottom">

  <!-- JOBS IN RWANDA CARD -->
<!-- JOBS IN RWANDA CARD -->
<article class="service-card job-card">

    <div class="service-card-heading">
        <div class="service-icon">
            <i class="fas fa-briefcase"></i>
        </div>

        <h2>Jobs in Rwanda</h2>
    </div>

    <div class="service-image rwanda-image">
        <img src="assets/rwanda1.JPG" alt="Jobs in Rwanda">
    </div>

    <?php if ($heroJob): ?>

        <div class="job-title-row">

            <h3>
                <?= htmlspecialchars($heroJob['job_title']) ?>
            </h3>

            <span class="job-status">
                <i class="fas fa-circle"></i>
                PUBLISHED
            </span>

        </div>

        <p class="job-employer">
            <?= htmlspecialchars(
                $heroJob['company_name']
                ?: $heroJob['contact_person']
                ?: 'Employer'
            ) ?>
        </p>

        <div class="job-reference">
            <span>
                <i class="fas fa-hashtag"></i>
                Post: <?= (int)$heroJob['id'] ?>
            </span>
        </div>

        <div class="job-date-details">

            <div>
                <span class="detail-label">
                    <i class="far fa-calendar-plus"></i>
                    Posted On
                </span>

                <strong>
                    <?= !empty($heroJob['created_at'])
                        ? date('M d, Y', strtotime($heroJob['created_at']))
                        : 'N/A' ?>
                </strong>
            </div>

            <div>
                <span class="detail-label">
                    <i class="far fa-calendar-check"></i>
                    Deadline
                </span>

                <strong>
                    <?= !empty($heroJob['application_deadline'])
                        ? date('M d, Y', strtotime($heroJob['application_deadline']))
                        : 'Not specified' ?>
                </strong>
            </div>

        </div>

        <div class="card-actions">

            <a href="login.php" class="small-btn primary-small-btn">
              <h2>  Apply</h2>
            </a>

            <a href="jobs.php" class="small-btn outline-small-btn">
                <h2>More Jobs</h2>
            </a>

        </div>

    <?php else: ?>

        <p class="service-description">
            No published jobs are currently available.
            Please check again later.
        </p>

        <div class="card-actions">
            <a href="jobs.php" class="small-btn outline-small-btn">
                View Jobs
            </a>
        </div>

    <?php endif; ?>

</article>


<!-- VISA ASSISTANCE CARD -->
<article class="service-card">

    <div class="service-card-heading">
        <div class="service-icon">
            <i class="fas fa-passport"></i>
        </div>
        <h2>Visa Assistance</h2>
    </div>

    <div class="service-image visa-image">
        <img src="assets/paris.JPG" alt="International travel and visa assistance">
    </div>

    <p class="service-description">
        Get guidance and support for your
        international travel plans.
    </p>

    <div class="card-actions">
        <a href="pages/visa_assistance.php" class="small-btn outline-small-btn">
           <h2> apply visa  </h2>
        </a>

        <a href="pages/visa_assistance.php" class="small-btn outline-small-btn">
           <h2> More Visas </h2>
        </a>
    </div>

</article>


<!-- WORK ABROAD CARD -->
<article class="service-card">

    <div class="service-card-heading">
        <div class="service-icon">
            <i class="fas fa-plane-departure"></i>
        </div>
        <h2>Work Abroad</h2>
    </div>

    <div class="service-image work-image">
        <img src="assets/world.JPG" alt="International work opportunities">
    </div>

    <p class="service-description">
        Explore international career opportunities
        and take your career further.
    </p>

    <div class="card-actions">
        <a href="jobs.php?type=abroad" class="small-btn primary-small-btn">
          <h2> Apply for Jobs </h2>
        </a>

        <a href="services/working-abroad.php" class="small-btn outline-small-btn">
    <h2>  More Jobs </h2>
        </a>
    </div>

</article>

                </div>

            </div>

        </section>

    </main>

    <!-- FIND YOUR NEXT OPPORTUNITY -->
<section class="opportunities-section" id="find-job">

    <div class="section-heading">
        <span class="section-eyebrow">YOUR CAREER STARTS HERE</span>
        <h2>Find Your Next <span>Opportunity</span></h2>
        <p>
            Discover opportunities that match your skills,
            experience and career goals.
        </p>
    </div>

    <!-- JOB SEARCH -->
    <form class="job-search-bar" action="jobs.php" method="GET">

        <div class="search-field">
            <i class="fas fa-search"></i>
            <input
                type="text"
                name="keyword"
                placeholder="Job title, keyword or company"
            >
        </div>

        <div class="search-divider"></div>

        <div class="search-field">
            <i class="fas fa-location-dot"></i>
            <input
                type="text"
                name="location"
                placeholder="City or country"
            >
        </div>

        <button type="submit" class="search-jobs-btn">
            <i class="fas fa-search"></i>
            Find Jobs
        </button>

    </form>

<!-- FEATURED JOBS -->
<div class="featured-jobs-heading">
    <div>
        <span class="section-eyebrow">EXPLORE CAREER OPTIONS</span>
<h3>Featured Job Opportunities in RWANDA~~</h3><hr class="holizontal-line">
    </div>

    <a href="jobs.php" class="view-all-jobs">
        View All Jobs <i class="fas fa-arrow-right"></i>
    </a>
</div>

<div class="featured-jobs-grid">

    <?php if (!empty($featuredJobs)): ?>

       <?php foreach (array_slice($featuredJobs, 1) as $job): ?>

            <article class="featured-job-card">

                <div class="featured-job-top">

                    <div class="featured-job-icon">
                        <i class="fas fa-briefcase"></i>
                    </div>

                    <span class="preview-label">Published</span>

                </div>

                <h4>
                    <?= htmlspecialchars($job['job_title']) ?>
                </h4>

                <p class="featured-company">
                    <?= htmlspecialchars(
                        $job['company_name'] ?: $job['contact_person'] ?: 'Employer'
                    ) ?>
                </p>

                <div class="featured-job-info">

                    <span>
                        <i class="fas fa-location-dot"></i>
                        <?= htmlspecialchars($job['location']) ?>
                    </span>

                    <span>
                        <i class="fas fa-briefcase"></i>
                        <?= htmlspecialchars($job['employment_type']) ?>
                    </span>

                </div>

                <div class="featured-job-bottom">

                    <span class="featured-job-status">

                        <?php if (!empty($job['application_deadline'])): ?>

                            Deadline:
                            <?= date('M d, Y', strtotime($job['application_deadline'])) ?>

                        <?php else: ?>

                            Applications Open

                        <?php endif; ?>

                    </span>

                    <a href="login.php" class="job-details-btn">
                        Apply Now
                    </a>

                </div>

            </article>

        <?php endforeach; ?>

    <?php else: ?>

        <p class="no-jobs-message">
            No job opportunities are currently available.
            Please check again later.
        </p>

    <?php endif; ?>

</div>



   

    <div class="jobs-bottom-action">
        <a href="jobs.php" class="all-jobs-main-btn">
            Explore All Jobs <i class="fas fa-arrow-right"></i>
        </a>
    </div>

</section>


<!-- WHY CHOOSE KIMO -->
<section class="why-kimo-section" id="about-us">

    <div class="why-kimo-content">

        <div class="why-kimo-intro">
            <span class="section-eyebrow">WHY KIMO?</span>

            <h2>Your Journey to New Opportunities Starts Here.</h2>

            <p>
                KIMO connects job seekers with employers and provides
                support for people exploring opportunities locally
                and internationally.
            </p>

            <a href="register.php" class="why-kimo-btn">
                Get Started <i class="fas fa-arrow-right"></i>
            </a>
        </div>


        <div class="why-kimo-benefits">

            <div class="why-benefit">
                <div class="why-benefit-icon">
                    <i class="fas fa-briefcase"></i>
                </div>
                <div>
                    <h3>Job Opportunities</h3>
                    <p>Discover job opportunities and connect with employers.</p>
                </div>
            </div>


            <div class="why-benefit">
                <div class="why-benefit-icon">
                    <i class="fas fa-globe"></i>
                </div>
                <div>
                    <h3>Global Opportunities</h3>
                    <p>Explore opportunities beyond your local area.</p>
                </div>
            </div>


            <div class="why-benefit">
                <div class="why-benefit-icon">
                    <i class="fas fa-passport"></i>
                </div>
                <div>
                    <h3>Travel and Visa Support</h3>
                    <p>Access guidance for visa and travel-related services.</p>
                </div>
            </div>


            <div class="why-benefit">
                <div class="why-benefit-icon">
                    <i class="fas fa-user-check"></i>
                </div>
                <div>
                    <h3>Simple and Accessible</h3>
                    <p>A straightforward platform for job seekers and employers.</p>
                </div>
            </div>

        </div>

    </div>

</section>

<!-- KIMO FOOTER -->
<footer class="kimo-footer" id="contact-us">

    <div class="footer-container">

        <!-- BRAND SECTION -->
        <div class="footer-brand">
            <a href="index.php" class="footer-logo">
                KIMO<span>.</span>
            </a>

            <p>
                Connecting people with global job opportunities
                and helping them build a better future.
            </p>

            <div class="footer-socials">
                <a href="#" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
                <a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
                <a href="#" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>
                <a href="#" aria-label="WhatsApp"><i class="fab fa-whatsapp"></i></a>
            </div>
        </div>


        <!-- QUICK LINKS -->
        <div class="footer-links">
            <h3>Quick Links</h3>
            <a href="index.php">Home</a>
            <a href="#find-job">Find Jobs</a>
            <a href="#about-us">About Us</a>
            <a href="#contact-us">Contact Us</a>
        </div>


        <!-- OUR SERVICES -->
        <div class="footer-links">
            <h3>Our Services</h3>
            <a href="pages/visa_assistance.php">Visa Assistance</a>
            <a href="services/working-abroad.php">Working Abroad</a>
            <a href="services/studying-abroad.php">Studying Abroad</a>
            <a href="services/cv.php">CV Services</a>
        </div>


        <!-- CONTACT INFORMATION -->
        <div class="footer-contact">
            <h3>Get In Touch</h3>

            <p>
                <i class="fas fa-envelope"></i>
                <span>Contact KIMO</span>
            </p>

            <p>
                <i class="fas fa-globe"></i>
                <span>Global Opportunities</span>
            </p>

            <a href="contact.php" class="footer-contact-btn">
                Contact Us <i class="fas fa-arrow-right"></i>
            </a>
        </div>

    </div>


    <!-- FOOTER BOTTOM -->
    <div class="footer-bottom">

        <p>
            &copy; <?php echo date("Y"); ?> KIMO.
            All Rights Reserved.
        </p>

        <div class="footer-bottom-links">
            <a href="privacy-policy.php">Privacy Policy</a>
            <a href="terms.php">Terms & Conditions</a>
        </div>

    </div>

</footer>


    <!-- JAVASCRIPT -->
    <script>

        // MOBILE NAVIGATION
        const mobileMenuBtn = document.getElementById("mobileMenuBtn");
        const navMenu = document.getElementById("navMenu");

        mobileMenuBtn.addEventListener("click", function () {
            navMenu.classList.toggle("show");
            mobileMenuBtn.classList.toggle("open");
        });


        // LANGUAGE MENU
        const languageBtn = document.getElementById("languageBtn");
        const languageMenu = document.getElementById("languageMenu");

        languageBtn.addEventListener("click", function (event) {
            event.stopPropagation();
            languageMenu.classList.toggle("show-language");
        });

        document.addEventListener("click", function (event) {
            if (!event.target.closest(".language-dropdown")) {
                languageMenu.classList.remove("show-language");
            }
        });


        // LEFT SLIDESHOW
        function startSlideshow(slideSelector, indicatorSelector = null) {

            const slides = document.querySelectorAll(slideSelector);
            const indicators = indicatorSelector
                ? document.querySelectorAll(indicatorSelector)
                : [];

            if (slides.length < 2) return;

            let currentSlide = 0;

            setInterval(function () {

                slides[currentSlide].classList.remove("active");

                if (indicators.length) {
                    indicators[currentSlide].classList.remove("active");
                }

                currentSlide = (currentSlide + 1) % slides.length;

                slides[currentSlide].classList.add("active");

                if (indicators.length) {
                    indicators[currentSlide].classList.add("active");
                }

            }, 240000);
        }

        startSlideshow(".hero-left-slide", ".hero-slide-indicators span");
        startSlideshow(".right-top-slide");

    </script>

</body>
</html>
