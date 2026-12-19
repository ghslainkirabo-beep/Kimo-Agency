
<?php
session_start();

// Protect the Admin Dashboard
if (!isset($_SESSION['admin_id'])) {
    header("Location: admin_login.php");
    exit;
}

require_once "../config/database.php";

$adminName = $_SESSION['admin_name'] ?? 'Administrator';

// Database statistics
$totalJobSeekers = (int)$pdo->query(
    "SELECT COUNT(*) FROM job_seekers"
)->fetchColumn();

$activeJobSeekers = (int)$pdo->query(
    "SELECT COUNT(*) FROM job_seekers WHERE status = 'active'"
)->fetchColumn();

$totalEmployers = (int)$pdo->query(
    "SELECT COUNT(*) FROM employers"
)->fetchColumn();

$pendingEmployers = (int)$pdo->query(
    "SELECT COUNT(*) FROM employers WHERE status = 'pending'"
)->fetchColumn();

$totalJobs = (int)$pdo->query(
    "SELECT COUNT(*) FROM jobs"
)->fetchColumn();

$pendingJobs = (int)$pdo->query(
    "SELECT COUNT(*) FROM jobs WHERE status = 'pending'"
)->fetchColumn();

$publishedJobs = (int)$pdo->query(
    "SELECT COUNT(*) FROM jobs WHERE status = 'published'"
)->fetchColumn();

$totalApplications = (int)$pdo->query(
    "SELECT COUNT(*) FROM applications"
)->fetchColumn();
?>

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>KIMO | Admin Dashboard</title>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
}

body {
    background: #f4f6fa;
    color: #263238;
    min-height: 100vh;
}

/* TOP HEADER - FULL WIDTH */
.topbar {
    width: 100%;
    background: #102b50;
    padding: 20px 30px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    position: relative;
    z-index: 10;
}

.topbar h2 {
    color: #fafcfe;
     text-transform: uppercase;
}

.admin-info {
    color: #f4eeee;
    font-size: 14px;
     text-transform: uppercase;
}

/* DASHBOARD LAYOUT */
.dashboard-layout {
    display: flex;
    min-height: calc(100vh - 70px);
}

/* SIDEBAR */
.sidebar {
    width: 250px;
    flex-shrink: 0;
    background: #102b50;
    color: white;
    padding: 25px 18px;
    min-height: calc(100vh - 70px);
}

.logo {
    font-size: 28px;
    font-weight: bold;
    color: white;
    margin-bottom: 8px;
}

.logo span {
    color: #d4a72c;
}

.sidebar p {
    font-size: 12px;
    color: #cbd5e1;
    margin-bottom: 35px;
}

.sidebar a {
    display: block;
    text-decoration: none;
    color: #e2e8f0;
    padding: 13px 15px;
    margin-bottom: 8px;
    border-radius: 7px;
    transition: 0.3s;
}

.sidebar a:hover,
.sidebar a.active {
    background: #d4a72c;
    color: #102b50;
}

.sidebar .logout {
    margin-top: 35px;
    background: #b42318;
    color: white;
    text-align: center;
}

.sidebar .logout:hover {
    background: #8f1d14;
    color: white;
}

/* MAIN CONTENT */
.main {
    flex: 1;
    min-width: 0;
    padding: 30px;
}

.welcome {
    margin-bottom: 25px;
}

.welcome h1 {
    color: #102b50;
    margin-bottom: 10px;
}

.welcome p {
    color: #64748b;
}

/* STATISTICS */
.stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
    margin-bottom: 30px;
}

.stat-card {
    background: white;
    padding: 25px;
    border-radius: 10px;
    border-left: 5px solid #d4a72c;
    box-shadow: 0 2px 10px rgba(0,0,0,0.04);
}

.stat-card h3 {
    color: #64748b;
    font-size: 14px;
    margin-bottom: 15px;
}

.stat-card h1 {
    color: #102b50;
    font-size: 30px;
    margin-bottom: 8px;
}

.stat-card p {
    color: #64748b;
    font-size: 13px;
}

/* CONTENT CARD */
.content-card {
    background: white;
    padding: 25px;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.04);
}

.content-card h2 {
    color: #102b50;
    margin-bottom: 15px;
}

.content-card p {
    color: #64748b;
    line-height: 1.7;
}

.loading-message {
    padding: 30px;
    text-align: center;
    color: #64748b;
}

@media(max-width: 1000px) {
    .stats {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media(max-width: 650px) {
    .dashboard-layout {
        flex-direction: column;
    }

    .sidebar {
        width: 100%;
        min-height: auto;
    }

    .main {
        padding: 15px;
    }

    .stats {
        grid-template-columns: 1fr;
    }

    .topbar {
        gap: 10px;
        flex-direction: column;
        align-items: flex-start;
    }
}
</style>
</head>

<body>

<!-- TOP HEADER -->
<header class="topbar">
    <h2>Admin Dashboard</h2>

    <div class="admin-info">
        Logged in as:
        <strong><?= htmlspecialchars($adminName) ?></strong>
    </div>
</header>

<div class="dashboard-layout">

    <!-- SIDEBAR -->
    <aside class="sidebar">

        <div class="logo">KIMO--<span>AGENCY</span></div>
        <p>ADMINISTRATION PANEL</p>

        <a href="dashboard.php" class="active">Dashboard</a>

        <a href="users.php"
           id="jobSeekersLink"
           data-load-page="users">
            Job Seekers
        </a>

       <a href="employers.php"
   id="employersLink"
   data-load-page="employers">
    Employers
</a>
        <a href="companies.php"
   id="companiesLink"
   data-load-page="companies">
    Companies
</a>


       <a href="jobs.php"id="jobsLink"data-load-page="jobs">Job Vacancies </a>


        <a href="applications.php"
   id="applicationsLink"
   data-load-page="applications">
    Applications
</a>
<a href="visa/applications.php"
   id="visaApplicationsLink"
   data-load-page="visa-applications">
    Visa Applications
</a>



        <a href="reports.php">Reports & Statistics</a>
        <a href="settings.php">Settings</a>

        <a href="logout.php" class="logout">Logout</a>

    </aside>

    <!-- MAIN CONTENT AREA -->
    <main class="main">

        <div id="contentArea">

            <section class="welcome">
                <h1>Welcome to KIMO Travel Agency: Administration Page</h1>
                <p>
                    Manage job seekers, employers, companies and job opportunities.
                </p>
            </section>

            <section class="stats">

                <div class="stat-card">
                    <h3>Total Job Seekers</h3>
                    <h1><?= $totalJobSeekers ?></h1>
                    <p>Active: <?= $activeJobSeekers ?></p>
                </div>

                <div class="stat-card">
                    <h3>Total Employers</h3>
                    <h1><?= $totalEmployers ?></h1>
                    <p>Pending: <?= $pendingEmployers ?></p>
                </div>

                <div class="stat-card">
                    <h3>Total Job Vacancies</h3>
                    <h1><?= $totalJobs ?></h1>
                    <p>Pending: <?= $pendingJobs ?></p>
                </div>

                <div class="stat-card">
                    <h3>Published Jobs</h3>
                    <h1><?= $publishedJobs ?></h1>
                    <p>Approved vacancies</p>
                </div>

                <div class="stat-card">
                    <h3>Total Applications</h3>
                    <h1><?= $totalApplications ?></h1>
                    <p>All submitted applications</p>
                </div>

            </section>

            <section class="content-card">
                <h2>System Overview</h2>

                <p>
                    Welcome to the KIMO management system. From this dashboard,
                    the administrator will manage registered job seekers,
                    employers, companies, job vacancies and applications.
                </p>
            </section>

        </div>

    </main>

</div>

<script>
// ========================================
// KIMO ADMIN DASHBOARD JAVASCRIPT
// ========================================

const contentArea = document.getElementById("contentArea");

let searchTimer;
let applicationSearchTimer;
let requestNumber = 0;
let companySearchTimer;


// ========================================
// LOAD PAGES INSIDE ADMIN DASHBOARD
// ========================================


async function loadJobSeekers(
    url = "users.php?partial=1",
    options = {},
    restoreSearchFocus = false
) {

    const currentRequest = ++requestNumber;

    const oldSearch =
        document.getElementById("jobSeekerSearch") ||
        document.getElementById("employerSearch") ||
        document.getElementById("applicationSearch") ||
        document.getElementById("jobSearch") ||
        document.getElementById("companySearch");

    const cursorPosition = oldSearch
        ? oldSearch.selectionStart
        : 0;

    contentArea.innerHTML =
        '<div class="loading-message">Loading...</div>';

    try {

        const response = await fetch(url, {
            ...options,
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Could not load the requested page.");
        }

        const html = await response.text();

        // Ignore older requests
        if (currentRequest !== requestNumber) {
            return;
        }

        contentArea.innerHTML = html;

        // Restore search focus
        if (restoreSearchFocus) {

            const newSearch =
                document.getElementById("jobSeekerSearch") ||
                document.getElementById("employerSearch") ||
                document.getElementById("applicationSearch") ||
                document.getElementById("jobSearch") ||
                document.getElementById("companySearch");

            if (newSearch) {

                newSearch.focus();

                const position = Math.min(
                    cursorPosition,
                    newSearch.value.length
                );

                newSearch.setSelectionRange(position, position);
            }
        }

    } catch (error) {

        if (currentRequest !== requestNumber) {
            return;
        }

        contentArea.innerHTML = `
            <div class="content-card">
                <h2>Unable to load page</h2>
                <p>${error.message}</p>
            </div>
        `;
    }
}



// ========================================
// SIDEBAR ACTIVE LINK
// ========================================

function setActiveSidebarLink(link) {

    document.querySelectorAll(".sidebar a").forEach(item => {
        item.classList.remove("active");
    });

    if (link) {
        link.classList.add("active");
    }
}


// ========================================
// SIDEBAR NAVIGATION
// ========================================

const jobSeekersLink =
    document.getElementById("jobSeekersLink");

if (jobSeekersLink) {

    jobSeekersLink.addEventListener("click", function(event) {

        event.preventDefault();

        setActiveSidebarLink(this);

        loadJobSeekers("users.php?partial=1");

    });
}


const employersLink =
    document.getElementById("employersLink");

if (employersLink) {

    employersLink.addEventListener("click", function(event) {

        event.preventDefault();

        setActiveSidebarLink(this);

        loadJobSeekers("employers.php?partial=1");

    });
}


const jobsLink =
    document.getElementById("jobsLink");

if (jobsLink) {

    jobsLink.addEventListener("click", function(event) {

        event.preventDefault();

        setActiveSidebarLink(this);

        loadJobSeekers("jobs.php?partial=1");

    });
}


const applicationsLink =
    document.getElementById("applicationsLink");

if (applicationsLink) {

    applicationsLink.addEventListener("click", function(event) {

        event.preventDefault();

        setActiveSidebarLink(this);

        loadJobSeekers("applications.php?partial=1");

    });
}

const companiesLink =
    document.getElementById("companiesLink");

if (companiesLink) {

    companiesLink.addEventListener("click", function(event) {

        event.preventDefault();

        setActiveSidebarLink(this);

        loadJobSeekers("companies.php?partial=1");

    });
}

// ========================================
// JOB SEEKERS LIVE SEARCH
// ========================================

contentArea.addEventListener("input", function(event) {

    // APPLICATIONS LIVE SEARCH
    if (event.target.id === "applicationSearch") {

        clearTimeout(applicationSearchTimer);

        applicationSearchTimer = setTimeout(function() {

            const searchInput =
                document.getElementById("applicationSearch");

            const statusFilter =
                document.getElementById("applicationStatusFilter");

            if (!searchInput || !statusFilter) {
                return;
            }

            const params = new URLSearchParams();

            params.set("partial", "1");
            params.set("search", searchInput.value);
            params.set("status", statusFilter.value);

            loadJobSeekers(
                "applications.php?" + params.toString(),
                {},
                true
            );

        }, 350);

        return;
    }

    // COMPANIES LIVE SEARCH
    if (event.target.id === "companySearch") {

        clearTimeout(companySearchTimer);

        companySearchTimer = setTimeout(function() {

            const searchInput =
                document.getElementById("companySearch");

            const statusFilter =
                document.getElementById("companyStatusFilter");

            if (!searchInput || !statusFilter) {
                return;
            }

            const params = new URLSearchParams();

            params.set("partial", "1");
            params.set("search", searchInput.value);
            params.set("status", statusFilter.value);

            loadJobSeekers(
                "companies.php?" + params.toString(),
                {},
                true
            );

        }, 350);

    }

});


contentArea.addEventListener("change", function(event) {

    if (event.target.id !== "companyStatusFilter") {
        return;
    }

    const searchInput =
        document.getElementById("companySearch");

    const statusFilter =
        document.getElementById("companyStatusFilter");

    if (!statusFilter) {
        return;
    }

    const params = new URLSearchParams();

    params.set("partial", "1");
    params.set("search", searchInput ? searchInput.value : "");
    params.set("status", statusFilter.value);

    loadJobSeekers(
        "companies.php?" + params.toString()
    );

});




contentArea.addEventListener("click", function(event) {

    // Job Seekers Pagination
    const jobSeekerPageLink = event.target.closest(
        ".jobseeker-pagination-link"
    );

    if (jobSeekerPageLink) {
        event.preventDefault();

        loadJobSeekers(jobSeekerPageLink.href);

        return;
    }

    // Companies Pagination
    const companyPageLink = event.target.closest(
        "[data-company-page]"
    );

    if (companyPageLink) {
        event.preventDefault();

        loadJobSeekers(companyPageLink.href);

        return;
    }

});


// OPEN JOB SEEKER DETAILS

contentArea.addEventListener("click", function(event) {

    const link =
        event.target.closest(".jobseeker-name-link");

    if (link) {

        event.preventDefault();

        loadJobSeekers(link.href);

    }

});


// BACK TO JOB SEEKERS

contentArea.addEventListener("click", function(event) {

    const backLink =
        event.target.closest("#backToJobSeekers");

    if (backLink) {

        event.preventDefault();

        loadJobSeekers("users.php?partial=1");

    }

});


// ========================================
// EMPLOYERS LIVE SEARCH
// ========================================

contentArea.addEventListener("input", function(event) {

    if (event.target.id !== "employerSearch") {
        return;
    }

    clearTimeout(searchTimer);

    const searchValue = event.target.value;

    searchTimer = setTimeout(function() {

        const params = new URLSearchParams();

        params.set("search", searchValue);
        params.set("partial", "1");

        loadJobSeekers(
            "employers.php?" + params.toString(),
            {},
            true
        );

    }, 350);

});


// EMPLOYERS PAGINATION

contentArea.addEventListener("click", function(event) {

    const pageLink =
        event.target.closest(".employer-pagination-link");

    if (pageLink) {

        event.preventDefault();

        loadJobSeekers(pageLink.href);

    }

});


// ========================================
// JOB VACANCIES LIVE SEARCH
// ========================================

contentArea.addEventListener("input", function(event) {

    if (event.target.id !== "jobSearch") {
        return;
    }

    clearTimeout(searchTimer);

    const searchValue = event.target.value;

    searchTimer = setTimeout(function() {

        const params = new URLSearchParams();

        params.set("search", searchValue);
        params.set("partial", "1");

        const statusFilter =
            document.getElementById("jobStatusFilter");

        if (statusFilter) {
            params.set("status", statusFilter.value);
        }

        loadJobSeekers(
            "jobs.php?" + params.toString(),
            {},
            true
        );

    }, 350);

});


// JOB VACANCIES STATUS FILTER

contentArea.addEventListener("change", function(event) {

    if (event.target.id !== "jobStatusFilter") {
        return;
    }

    const params = new URLSearchParams();

    params.set("status", event.target.value);
    params.set("partial", "1");

    const searchInput =
        document.getElementById("jobSearch");

    if (searchInput) {
        params.set("search", searchInput.value);
    }

    loadJobSeekers("jobs.php?" + params.toString());

});


// JOB VACANCIES PAGINATION

contentArea.addEventListener("click", function(event) {

    const pageLink =
        event.target.closest(".job-pagination-link");

    if (pageLink) {

        event.preventDefault();

        loadJobSeekers(pageLink.href);

    }

});


// ========================================
// APPLICATIONS LIVE SEARCH
// ========================================

contentArea.addEventListener("input", function(event) {

    if (event.target.id !== "applicationSearch") {
        return;
    }

    clearTimeout(applicationSearchTimer);

    applicationSearchTimer = setTimeout(function() {

        const searchInput =
            document.getElementById("applicationSearch");

        const statusFilter =
            document.getElementById("applicationStatusFilter");

        if (!searchInput || !statusFilter) {
            return;
        }

        const params = new URLSearchParams();

        params.set("partial", "1");
        params.set("search", searchInput.value);
        params.set("status", statusFilter.value);

        loadJobSeekers(
            "applications.php?" + params.toString(),
            {},
            true
        );

    }, 350);

});


// APPLICATIONS STATUS FILTER

contentArea.addEventListener("change", function(event) {

    if (event.target.id !== "applicationStatusFilter") {
        return;
    }

    const searchInput =
        document.getElementById("applicationSearch");

    const params = new URLSearchParams();

    params.set("partial", "1");
    params.set("search", searchInput ? searchInput.value : "");
    params.set("status", event.target.value);

    loadJobSeekers(
        "applications.php?" + params.toString()
    );

});


// APPLICATIONS PAGINATION

contentArea.addEventListener("click", function(event) {

    const pageLink =
        event.target.closest(".application-page-link");

    if (pageLink) {

        event.preventDefault();

        loadJobSeekers(pageLink.href);

    }

});


// ========================================
// APPLICATION COVER LETTER MODAL
// ========================================

window.openApplicationLetter = function(letter, applicant) {

    const modal =
        document.getElementById("applicationLetterModal");

    const title =
        document.getElementById("applicationLetterTitle");

    const body =
        document.getElementById("applicationLetterBody");

    if (!modal || !title || !body) {
        return;
    }

    title.textContent = "Cover Letter - " + applicant;

    body.textContent = letter;

    modal.style.display = "flex";

};


window.closeApplicationLetter = function() {

    const modal =
        document.getElementById("applicationLetterModal");

    if (modal) {
        modal.style.display = "none";
    }

};


contentArea.addEventListener("click", function(event) {

    const modal =
        document.getElementById("applicationLetterModal");

    if (modal && event.target === modal) {
        closeApplicationLetter();
    }

});


// ========================================
// APPLICATION STATUS UPDATE
// ========================================

contentArea.addEventListener("submit", async function(event) {

    const form = event.target;

    if (!form || form.tagName !== "FORM") {
        return;
    }

    // Handle Admin Application Status Update
    if (form.classList.contains("admin-application-status-form")) {

        event.preventDefault();

        const formData = new FormData(form);

        const submitButton =
            form.querySelector('button[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Updating...";
        }

        try {

            const response = await fetch(
                form.getAttribute("action"),
                {
                    method: "POST",
                    body: formData,
                    credentials: "same-origin",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update application status."
                );
            }

            // Preserve search and status filter
            const searchInput =
                document.getElementById("applicationSearch");

            const statusFilter =
                document.getElementById("applicationStatusFilter");

            const params = new URLSearchParams();

            params.set("partial", "1");
            params.set("search", searchInput ? searchInput.value : "");
            params.set("status", statusFilter ? statusFilter.value : "");

            // Reload applications inside Dashboard
            await loadJobSeekers(
                "applications.php?" + params.toString()
            );

            // Show success message
            const successMessage =
                document.createElement("div");

            successMessage.textContent = data.message;

            successMessage.style.cssText = `
                background: #dcfce7;
                color: #166534;
                border: 1px solid #86efac;
                padding: 12px 16px;
                border-radius: 7px;
                margin-bottom: 15px;
                font-size: 13px;
                font-weight: bold;
            `;

            contentArea.prepend(successMessage);

        } catch (error) {

            alert(error.message || "An error occurred.");

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Update";
            }

        }

        return;
    }


    // ========================================
    // OTHER EXISTING FORMS
    // ========================================

    event.preventDefault();

    const method =
        (form.method || "GET").toUpperCase();

    const action =
        form.getAttribute("action") || "users.php";


    if (method === "GET") {

        const params =
            new URLSearchParams(new FormData(form));

        params.set("partial", "1");

        loadJobSeekers(
            action + "?" + params.toString()
        );

    } else {

        const formData = new FormData(form);

        if (event.submitter && event.submitter.name) {

            formData.set(
                event.submitter.name,
                event.submitter.value
            );

        }

        formData.set("partial", "1");

        loadJobSeekers(action, {
            method: "POST",
            body: formData
        });

    }

});
//=============================================
// APPLY VISA ADMIN DASH BORD
//=======================================

const visaApplicationsLink = document.getElementById("visaApplicationsLink");

if (visaApplicationsLink) {
    visaApplicationsLink.addEventListener("click", function(event) {
        event.preventDefault();
        setActiveSidebarLink(this);
        loadJobSeekers("visa/applications.php?partial=1");
    });
}

// ========================================
// EMPLOYER PROFILE POPUP
// ========================================

window.openEmployerProfile = async function(employerId) {

    const modal =
        document.getElementById("employerModal");

    const modalTitle =
        document.getElementById("employerModalTitle");

    const modalBody =
        document.getElementById("employerModalBody");

    if (!modal || !modalTitle || !modalBody) {
        return;
    }

    modal.style.display = "flex";

    modalTitle.textContent = "Loading...";

    modalBody.textContent =
        "Loading Employer Information...";

    try {

        const response = await fetch(
            "get_employer_details.php?id=" +
            encodeURIComponent(employerId),
            {
                credentials: "same-origin"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load Employer."
            );
        }

        const employer = data.employer;

        const companyName =
            employer.company_name ||
            employer.contact_person ||
            "Employer";

        modalTitle.textContent =
            companyName.toUpperCase();

        const fields = [
            ["Employer Type", employer.employer_type],
            ["Company Name", employer.company_name],
            ["Contact Person", employer.contact_person],
            ["Email", employer.email],
            ["Phone", employer.phone],
            ["Country", employer.country],
            ["Business Address", employer.business_address],
            ["Industry", employer.industry],
            ["Employee Size", employer.employee_size],
            ["Website", employer.website],
            ["Description", employer.description],
            ["Registration Source", employer.registration_source],
            ["Registration Date", employer.created_at],
            ["Account Status", employer.status]
        ];

        modalBody.innerHTML = "";

        fields.forEach(function(field) {

            const row = document.createElement("div");

            row.style.padding = "10px 0";

            row.style.borderBottom =
                "1px solid #e5eaf1";

            const label =
                document.createElement("strong");

            label.textContent = field[0] + ": ";

            const value =
                document.createElement("span");

            value.textContent =
                field[1] || "Not provided";

            row.appendChild(label);
            row.appendChild(value);

            modalBody.appendChild(row);

        });

    } catch (error) {

        modalTitle.textContent = "Employer Profile";

        modalBody.textContent = error.message;

    }

};


// CLOSE EMPLOYER PROFILE

window.closeEmployerProfile = function() {

    const modal =
        document.getElementById("employerModal");

    if (modal) {
        modal.style.display = "none";
    }

};


// CLOSE EMPLOYER POPUP WHEN CLICKING OUTSIDE

document.addEventListener("click", function(event) {

    const modal =
        document.getElementById("employerModal");

    if (modal && event.target === modal) {
        closeEmployerProfile();
    }

});


// ========================================
// APPLICANT DETAILS // all infomation about the applicant 
// ========================================

contentArea.addEventListener("click", function(event) {

    const detailsLink =
        event.target.closest(".application-details-link");

    if (detailsLink) {

        event.preventDefault();

        const url = new URL(
            detailsLink.href,
            window.location.href
        );

        url.searchParams.set("partial", "1");

        loadJobSeekers(url.toString());

        return;
    }


    // Back to Applications

    const backLink =
        event.target.closest("#backToApplications");

    if (backLink) {

        event.preventDefault();

        loadJobSeekers(
            "applications.php?partial=1"
        );

        setActiveSidebarLink(
            document.getElementById("applicationsLink")
        );

    }

});


// ========================================
// BACK TO TOP LEVEL DASHBOARD CONTENT
// ========================================

console.log("KIMO Admin Dashboard JavaScript loaded successfully.");

</script>


</body>
</html>
