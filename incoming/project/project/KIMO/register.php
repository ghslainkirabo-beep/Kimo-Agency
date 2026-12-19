
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KIMO - Create Account</title>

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

        .container {
            max-width: 1100px;
            margin: 70px auto;
            padding: 20px;
            text-align: center;
        }

        h1 {
            color: #073b75;
            margin-bottom: 15px;
        }

        .intro {
            color: #667085;
            margin-bottom: 40px;
        }

        .cards {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 25px;
        }

        .card {
            background: white;
            padding: 35px 25px;
            border-radius: 12px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.07);
            border-bottom: 4px solid #d4af37;
        }

        .card h2 {
            color: #073b75;
            margin-bottom: 15px;
        }

        .card p {
            color: #667085;
            line-height: 1.6;
            margin-bottom: 25px;
        }

        .btn {
            display: inline-block;
            background: #073b75;
            color: white;
            padding: 13px 25px;
            border-radius: 6px;
            text-decoration: none;
            font-weight: bold;
        }

        .btn:hover {
            background: #d4af37;
            color: #073b75;
        }

        .back {
            display: inline-block;
            margin-top: 30px;
            color: #073b75;
            text-decoration: none;
        }

        @media(max-width: 700px) {
            .cards {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>

<body>

<div class="container">

    <h1>Create Your KIMO Account</h1>

    <p class="intro">
        Choose your account type to get started with KIMO.
    </p>

    <div class="cards">

        <div class="card">
            <h2>IF YOU NEED JOB HERE </h2>

            <p>
                Looking for a job?
                Create your account, share your skills
                and connect with employers.
            </p>

            <a href="jobseeker_register.php" class="btn">
                Register as here the  Job Seeker
            </a>
        </div>

        <div class="card">
            <h2>IF YOU NEED WORKERS  HERE </h2>

            <p>
                Looking for workers?
                Create your employer account and
                connect with qualified job seekers.
            </p>

            <a href="employer_register.php" class="btn">
                Register YOUR COMPANY HERE 
            </a>
        </div>

    </div>

    <a href="index.php" class="back">
        ← Back to Home
    </a>

</div>

</body>
</html>
