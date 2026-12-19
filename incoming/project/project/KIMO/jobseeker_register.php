
<?php
session_start();
require_once __DIR__ . '/config/database.php';

$message = "";
$messageType = "";

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $uploadedFile = null;

    try {
        // Security: verify form token
        if (
            !isset($_POST['csrf_token']) ||
            !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])
        ) {
            throw new Exception("Invalid form submission. Please refresh and try again.");
        }

        // Collect form data
        $firstName = trim($_POST['first_name'] ?? '');
        $lastName = trim($_POST['last_name'] ?? '');
        $email = strtolower(trim($_POST['email'] ?? ''));
        $phone = trim($_POST['phone'] ?? '');
        $gender = $_POST['gender'] ?? '';
        $dob = $_POST['dob'] ?? '';
        $nationalId = trim($_POST['national_id'] ?? '');
        $location = trim($_POST['location'] ?? '');
        $education = $_POST['education'] ?? '';
        $field = trim($_POST['field'] ?? '');
        $skills = trim($_POST['skills'] ?? '');
        $experience = $_POST['experience'] ?? '';
        $jobCategory = $_POST['job_category'] ?? '';
        $about = trim($_POST['about'] ?? '');
        $password = $_POST['password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';

        // Required fields
        if (
            !$firstName || !$lastName || !$email || !$phone ||
            !$location || !$education || !$skills || !$jobCategory
        ) {
            throw new Exception("Please complete all required fields.");
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new Exception("Please enter a valid email address.");
        }

        if (strlen($password) < 8) {
            throw new Exception("Password must contain at least 8 characters.");
        }

        if ($password !== $confirmPassword) {
            throw new Exception("Passwords do not match.");
        }

        // Check whether email already exists
        $check = $pdo->prepare(
            "SELECT id FROM job_seekers WHERE email = ?"
        );
        $check->execute([$email]);

        if ($check->fetch()) {
            throw new Exception("This email is already registered.");
        }

        // Validate date of birth
        if ($dob !== '') {
            $date = DateTime::createFromFormat('Y-m-d', $dob);

            if (!$date || $date->format('Y-m-d') !== $dob) {
                throw new Exception("Please enter a valid date of birth.");
            }

            if ($dob > date('Y-m-d')) {
                throw new Exception("Date of birth cannot be in the future.");
            }
        } else {
            $dob = null;
        }

        // Secure CV upload
        if (isset($_FILES['cv']) && $_FILES['cv']['error'] !== UPLOAD_ERR_NO_FILE) {

            if ($_FILES['cv']['error'] !== UPLOAD_ERR_OK) {
                throw new Exception("There was a problem uploading your CV.");
            }

            if ($_FILES['cv']['size'] > 3 * 1024 * 1024) {
                throw new Exception("CV must not exceed 3 MB.");
            }

            $allowed = [
                'pdf'  => 'application/pdf',
                'doc'  => 'application/msword',
                'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ];

            $extension = strtolower(
                pathinfo($_FILES['cv']['name'], PATHINFO_EXTENSION)
            );

            $fileInfo = new finfo(FILEINFO_MIME_TYPE);
            $mimeType = $fileInfo->file($_FILES['cv']['tmp_name']);

            if (
                !isset($allowed[$extension]) ||
                $allowed[$extension] !== $mimeType
            ) {
                throw new Exception("Only valid PDF, DOC or DOCX files are allowed.");
            }

            $uploadDirectory = __DIR__ . '/uploads/cvs/';

            if (
                !is_dir($uploadDirectory) &&
                !mkdir($uploadDirectory, 0755, true)
            ) {
                throw new Exception("CV upload folder could not be created.");
            }

            $fileName = bin2hex(random_bytes(16)) . '.' . $extension;
            $destination = $uploadDirectory . $fileName;

            if (!move_uploaded_file($_FILES['cv']['tmp_name'], $destination)) {
                throw new Exception("Unable to save your CV.");
            }

            $uploadedFile = 'uploads/cvs/' . $fileName;
        }

        // Hash password
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        // Save Job Seeker information
        $sql = "INSERT INTO job_seekers (
            first_name, last_name, gender, date_of_birth,
            national_id, phone, location, email, education,
            field_of_study, skills, experience, preferred_category,
            about, cv_path, password_hash
        ) VALUES (
            :first_name, :last_name, :gender, :date_of_birth,
            :national_id, :phone, :location, :email, :education,
            :field_of_study, :skills, :experience, :preferred_category,
            :about, :cv_path, :password_hash
        )";

        $stmt = $pdo->prepare($sql);

        $stmt->execute([
            ':first_name' => $firstName,
            ':last_name' => $lastName,
            ':gender' => $gender ?: null,
            ':date_of_birth' => $dob,
            ':national_id' => $nationalId ?: null,
            ':phone' => $phone,
            ':location' => $location,
            ':email' => $email,
            ':education' => $education,
            ':field_of_study' => $field ?: null,
            ':skills' => $skills,
            ':experience' => $experience ?: null,
            ':preferred_category' => $jobCategory,
            ':about' => $about ?: null,
            ':cv_path' => $uploadedFile,
            ':password_hash' => $passwordHash
        ]);

        $message = "Congratulations! Your KIMO Job Seeker account has been created successfully.";
        $messageType = "success";

        // Generate a fresh token after successful registration
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

    } catch (PDOException $e) {

        // Remove uploaded CV if database insertion fails
        if ($uploadedFile && file_exists(__DIR__ . '/' . $uploadedFile)) {
            unlink(__DIR__ . '/' . $uploadedFile);
        }

        error_log($e->getMessage());

        if ($e->getCode() == '23000') {
            $message = "This email or National ID may already be registered.";
        } else {
            $message = "Registration failed. Please try again.";
        }

        $messageType = "error";

    } catch (Exception $e) {

        $message = $e->getMessage();
        $messageType = "error";
    }
}
?>



<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KIMO | Job Seeker Registration</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: Arial, sans-serif;
        }

        body {
            background: #f4f7fb;
            color: #172b4d;
        }

        header {
            background: #073b75;
            color: white;
            padding: 20px 8%;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        header h2 span {
            color: #d4af37;
        }

        header a {
            color: white;
            text-decoration: none;
        }

        .container {
            max-width: 850px;
            margin: 45px auto;
            padding: 20px;
        }

        .form-box {
            background: white;
            padding: 35px;
            border-radius: 12px;
            box-shadow: 0 5px 25px rgba(0,0,0,0.07);
        }

        .heading {
            text-align: center;
            margin-bottom: 30px;
        }

        .heading h1 {
            color: #073b75;
            margin-bottom: 10px;
        }

        .heading p {
            color: #667085;
        }

        .section-title {
            color: #073b75;
            font-size: 18px;
            margin: 25px 0 18px;
            padding-bottom: 10px;
            border-bottom: 2px solid #d4af37;
        }

        .form-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 18px;
        }

        .form-group {
            margin-bottom: 18px;
        }

        .full {
            grid-column: 1 / -1;
        }

        label {
            display: block;
            margin-bottom: 8px;
            font-weight: bold;
            font-size: 14px;
        }

        input, select, textarea {
            width: 100%;
            padding: 13px;
            border: 1px solid #d0d5dd;
            border-radius: 6px;
            font-size: 14px;
            outline: none;
            background: white;
        }

        input:focus, select:focus, textarea:focus {
            border-color: #073b75;
            box-shadow: 0 0 4px rgba(7,59,117,0.2);
        }

        textarea {
            resize: vertical;
            min-height: 100px;
        }

        .terms {
            display: flex;
            align-items: center;
            gap: 10px;
            margin: 20px 0;
            font-size: 14px;
        }

        .terms input {
            width: auto;
        }

        .submit-btn {
            width: 100%;
            background: #073b75;
            color: white;
            padding: 15px;
            border: none;
            border-radius: 6px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        }

        .submit-btn:hover {
            background: #d4af37;
            color: #073b75;
        }

        .login-link {
            text-align: center;
            margin-top: 20px;
        }

        .login-link a {
            color: #073b75;
            font-weight: bold;
        }

        footer {
            text-align: center;
            padding: 25px;
            color: #667085;
        }

        @media(max-width: 600px) {
            .form-grid {
                grid-template-columns: 1fr;
            }

            .form-box {
                padding: 22px;
            }

            header {
                padding: 18px 5%;
            }
        }
    </style>
</head>

<body>

<header>
    <h2>KIMO<span>.</span></h2>
    <a href="register.php">← Back</a>
</header>

<div class="container">

    <div class="form-box">

        <div class="heading">
            <h1>Job Seeker Registration</h1>
            <p>Create your account and find your next opportunity.</p>
        </div>

        <?php if ($message !== ""): ?>
    <div style="
        padding: 14px;
        margin-bottom: 20px;
        border-radius: 6px;
        background: <?php echo $messageType === 'success' ? '#d1fae5' : '#fee2e2'; ?>;
        color: <?php echo $messageType === 'success' ? '#065f46' : '#991b1b'; ?>;
    ">
        <?php echo htmlspecialchars($message); ?>
    </div>
<?php endif; ?>

        <form action="" method="POST" enctype="multipart/form-data">
    <input type="hidden" name="csrf_token"
           value="<?php echo htmlspecialchars($_SESSION['csrf_token']); ?>">

            <h3 class="section-title">1. Personal Information</h3>

            <div class="form-grid">

                <div class="form-group">
                    <label>First Name *</label>
                    <input type="text" name="first_name"
                    placeholder="Enter first name" required>
                </div>

                <div class="form-group">
                    <label>Last Name *</label>
                    <input type="text" name="last_name"
                    placeholder="Enter last name" required>
                </div>

                <div class="form-group">
                    <label>Email Address *</label>
                    <input type="email" name="email"
                    placeholder="example@email.com" required>
                </div>

                <div class="form-group">
                    <label>Phone Number *</label>
                    <input type="tel" name="phone"
                    placeholder="+250 7XX XXX XXX" required>
                </div>
            <div class="form-group">
                    <label>National ID</label>
                <input type="text" name="national_id"placeholder="Enter your National ID">
             </div>

                <div class="form-group">
                    <label>Gender</label>
                    <select name="gender">
                        <option value="">Select gender</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Date of Birth</label>
                    <input type="date" name="dob">
                </div>

                <div class="form-group full">
                    <label>Current Location *</label>
                    <input type="text" name="location"
                    placeholder="District, City, Country" required>
                </div>

            </div>

            <h3 class="section-title">2. Education & Skills</h3>

            <div class="form-grid">

                <div class="form-group">
                    <label>Highest Education Level *</label>
                    <select name="education" required>
                        <option value="">Select education</option>
                        <option>Primary</option>
                        <option>Secondary</option>
                        <option>TVET Certificate</option>
                        <option>Diploma</option>
                        <option>Bachelor's Degree</option>
                        <option>Master's Degree</option>
                        <option>PhD</option>
                        <option>Other</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Field of Study</label>
                    <input type="text" name="field"
                    placeholder="e.g. Information Technology">
                </div>

                <div class="form-group full">
                    <label>Professional Skills *</label>
                    <textarea name="skills"
                    placeholder="Describe your skills..." required></textarea>
                </div>

                <div class="form-group">
                    <label>Work Experience</label>
                    <select name="experience">
                        <option value="">Select experience</option>
                        <option>No experience</option>
                        <option>Less than 1 year</option>
                        <option>1 - 3 years</option>
                        <option>3 - 5 years</option>
                        <option>Above 5 years</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Preferred Job Category *</label>
                    <select name="job_category" required>
                        <option value="">Select category</option>
                        <option>Information Technology</option>
                        <option>Administration</option>
                        <option>Education</option>
                        <option>Construction</option>
                        <option>Hospitality</option>
                        <option>Transport</option>
                        <option>Sales & Marketing</option>
                        <option>Other</option>
                    </select>
                </div>

                <div class="form-group full">
                    <label>About Yourself</label>
                    <textarea name="about"
                    placeholder="Write a short professional profile..."></textarea>
                </div>

                <div class="form-group full">
                    <label>Upload CV / Resume (PDF, DOC, DOCX)</label>
                    <input type="file" name="cv"
                    accept=".pdf,.doc,.docx">
                </div>

            </div>

            <h3 class="section-title">3. Account Security</h3>

            <div class="form-grid">

                <div class="form-group">
                    <label>Password *</label>
                    <input type="password" name="password"
                    placeholder="Create password" required minlength="8">
                </div>

                <div class="form-group">
                    <label>Confirm Password *</label>
                    <input type="password" name="confirm_password"
                    placeholder="Confirm password" required minlength="8">
                </div>

            </div>

            <div class="terms">
                <input type="checkbox" required>
                <span>I agree to KIMO's Terms and Conditions.</span>
            </div>

            <button type="submit" class="submit-btn">
                Create My Account
            </button>

            <div class="login-link">
                Already have an account?
                <a href="login.php">Login Here</a>
            </div>

        </form>

    </div>

</div>

<footer>
    © 2026 KIMO Travel Agency. All Rights Reserved.
</footer>

</body>
</html>
