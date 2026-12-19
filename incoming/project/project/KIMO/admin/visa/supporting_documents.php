
<?php
session_start();

if (empty($_SESSION['admin_id'])) {
    header("Location: ../admin_login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';

function h($value) {
    return htmlspecialchars((string)($value ?? ''), ENT_QUOTES, 'UTF-8');
}

if (empty($_SESSION['supporting_documents_csrf'])) {
    $_SESSION['supporting_documents_csrf'] = bin2hex(random_bytes(32));
}

$csrfToken = $_SESSION['supporting_documents_csrf'];

$success = '';
$error = '';

/* =========================================
   HANDLE FORM ACTIONS
========================================= */

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $submittedToken = $_POST['csrf_token'] ?? '';

    if (!hash_equals($csrfToken, $submittedToken)) {

        $error = "Invalid session token. Please refresh the page.";

    } else {

        $action = $_POST['action'] ?? '';

        /* ADD DOCUMENT */
        if ($action === 'add') {

            $documentName = trim($_POST['document_name'] ?? '');
            $category = trim($_POST['category'] ?? '');
            $description = trim($_POST['description'] ?? '');

            if ($documentName === '') {

                $error = "Document name is required.";

            } else {

                try {

                    $stmt = $pdo->prepare("
                        INSERT INTO visa_document_types
                        (document_name, category, description)
                        VALUES
                        (:document_name, :category, :description)
                    ");

                    $stmt->execute([
                        ':document_name' => $documentName,
                        ':category' => $category !== '' ? $category : null,
                        ':description' => $description !== '' ? $description : null
                    ]);

                    header("Location: supporting_documents.php?message=added");
                    exit;

                } catch (PDOException $e) {

                    if ($e->getCode() === '23000') {
                        $error = "This document already exists.";
                    } else {
                        error_log($e->getMessage());
                        $error = "Unable to add document. Please try again.";
                    }
                }
            }
        }

        /* UPDATE DOCUMENT */
        if ($action === 'update') {

            $id = (int)($_POST['document_id'] ?? 0);
            $documentName = trim($_POST['document_name'] ?? '');
            $category = trim($_POST['category'] ?? '');
            $description = trim($_POST['description'] ?? '');

            if ($id <= 0 || $documentName === '') {

                $error = "Please provide a valid document name.";

            } else {

                try {

                    $stmt = $pdo->prepare("
                        UPDATE visa_document_types
                        SET
                            document_name = :document_name,
                            category = :category,
                            description = :description
                        WHERE id = :id
                    ");

                    $stmt->execute([
                        ':document_name' => $documentName,
                        ':category' => $category !== '' ? $category : null,
                        ':description' => $description !== '' ? $description : null,
                        ':id' => $id
                    ]);

                    header("Location: supporting_documents.php?message=updated");
                    exit;

                } catch (PDOException $e) {

                    if ($e->getCode() === '23000') {
                        $error = "Another document already uses this name.";
                    } else {
                        error_log($e->getMessage());
                        $error = "Unable to update document.";
                    }
                }
            }
        }

        /* ACTIVATE / DEACTIVATE DOCUMENT */
        if ($action === 'toggle_status') {

            $id = (int)($_POST['document_id'] ?? 0);
            $newStatus = $_POST['new_status'] ?? '';

            if (
                $id <= 0 ||
                !in_array($newStatus, ['active', 'inactive'], true)
            ) {

                $error = "Invalid document status.";

            } else {

                $stmt = $pdo->prepare("
                    UPDATE visa_document_types
                    SET status = :status
                    WHERE id = :id
                ");

                $stmt->execute([
                    ':status' => $newStatus,
                    ':id' => $id
                ]);

                header("Location: supporting_documents.php?message=status_updated");
                exit;
            }
        }
    }
}

/* =========================================
   SUCCESS MESSAGES
========================================= */

$message = $_GET['message'] ?? '';

if ($message === 'added') {
    $success = "Supporting document added successfully.";
} elseif ($message === 'updated') {
    $success = "Supporting document updated successfully.";
} elseif ($message === 'status_updated') {
    $success = "Document status updated successfully.";
}

/* =========================================
   SEARCH
========================================= */

$search = trim($_GET['search'] ?? '');

$sql = "
    SELECT *
    FROM visa_document_types
";

$params = [];

if ($search !== '') {
    $sql .= "
        WHERE document_name LIKE :search
        OR category LIKE :search
        OR description LIKE :search
    ";

    $params[':search'] = '%' . $search . '%';
}

$sql .= " ORDER BY category ASC, document_name ASC";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$documents = $stmt->fetchAll(PDO::FETCH_ASSOC);

/* =========================================
   STATISTICS
========================================= */

$totalDocuments = (int)$pdo->query("
    SELECT COUNT(*) FROM visa_document_types
")->fetchColumn();

$activeDocuments = (int)$pdo->query("
    SELECT COUNT(*) FROM visa_document_types
    WHERE status = 'active'
")->fetchColumn();

$inactiveDocuments = (int)$pdo->query("
    SELECT COUNT(*) FROM visa_document_types
    WHERE status = 'inactive'
")->fetchColumn();

$adminName = $_SESSION['admin_name'] ?? 'Administrator';

?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Supporting Documents | KIMO Admin</title>

    <style>
        :root {
            --primary: #0B3B70;
            --dark-blue: #062647;
            --light-blue: #EAF2FA;
            --gold: #D4AF37;
            --success: #198754;
            --danger: #dc3545;
        }

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 25px;
            background: #f4f7fb;
            font-family: Arial, sans-serif;
            color: #263445;
        }

        .container {
            max-width: 1200px;
            margin: auto;
        }

        .topbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            flex-wrap: wrap;
            margin-bottom: 25px;
        }

        h1 {
            color: var(--dark-blue);
            margin: 0 0 7px;
        }

        .subtitle {
            color: #667085;
            margin: 0;
        }

        .back-btn {
            display: inline-block;
            background: var(--primary);
            color: white;
            padding: 11px 17px;
            text-decoration: none;
            border-radius: 7px;
            font-weight: bold;
        }

        .stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin-bottom: 22px;
        }

        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 3px 12px rgba(0,0,0,.05);
            border-left: 4px solid var(--primary);
        }

        .stat-card small {
            display: block;
            color: #667085;
            margin-bottom: 8px;
        }

        .stat-card strong {
            font-size: 25px;
            color: var(--dark-blue);
        }

        .card {
            background: white;
            padding: 22px;
            border-radius: 10px;
            margin-bottom: 22px;
            box-shadow: 0 3px 12px rgba(0,0,0,.05);
        }

        .card h2 {
            color: var(--primary);
            margin-top: 0;
            font-size: 20px;
        }

        .form-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
        }

        .form-group {
            margin-bottom: 14px;
        }

        .full {
            grid-column: 1 / -1;
        }

        label {
            display: block;
            font-weight: bold;
            margin-bottom: 7px;
        }

        input, select, textarea {
            width: 100%;
            padding: 11px;
            border: 1px solid #d5dce5;
            border-radius: 7px;
            font-size: 14px;
            font-family: inherit;
        }

        textarea {
            min-height: 85px;
            resize: vertical;
        }

        input:focus, select:focus, textarea:focus {
            outline: none;
            border-color: var(--primary);
        }

        .btn {
            border: none;
            padding: 10px 15px;
            border-radius: 6px;
            cursor: pointer;
            font-weight: bold;
            text-decoration: none;
            display: inline-block;
            font-size: 13px;
        }

        .btn-primary {
            background: var(--primary);
            color: white;
        }

        .btn-gold {
            background: var(--gold);
            color: #17202a;
        }

        .btn-danger {
            background: #dc3545;
            color: white;
        }

        .btn-success {
            background: #198754;
            color: white;
        }

        .btn-secondary {
            background: #6c757d;
            color: white;
        }

        .alert {
            padding: 13px 16px;
            border-radius: 7px;
            margin-bottom: 18px;
        }

        .alert-success {
            background: #d1e7dd;
            color: #0f5132;
        }

        .alert-danger {
            background: #f8d7da;
            color: #842029;
        }

        .search-form {
            display: flex;
            gap: 10px;
            margin-bottom: 18px;
        }

        .search-form input {
            flex: 1;
        }

        .table-wrap {
            overflow-x: auto;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            min-width: 800px;
        }

        th, td {
            text-align: left;
            padding: 13px 11px;
            border-bottom: 1px solid #e9ecef;
            font-size: 13px;
            vertical-align: middle;
        }

        th {
            background: var(--light-blue);
            color: var(--dark-blue);
        }

        .badge {
            display: inline-block;
            padding: 6px 10px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: bold;
        }

        .active {
            background: #d1e7dd;
            color: #0f5132;
        }

        .inactive {
            background: #f8d7da;
            color: #842029;
        }

        .actions {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
        }

        .empty {
            text-align: center;
            padding: 30px;
            color: #667085;
        }

        .edit-form {
            display: none;
            background: #f7f9fc;
            padding: 15px;
            border-radius: 8px;
            margin-top: 10px;
            min-width: 260px;
        }

        @media(max-width: 700px) {
            body {
                padding: 14px;
            }

            .stats {
                grid-template-columns: 1fr;
            }

            .form-grid {
                grid-template-columns: 1fr;
            }

            .full {
                grid-column: auto;
            }

            .search-form {
                flex-direction: column;
            }
        }
    </style>
</head>

<body>

<div class="container">

    <div class="topbar">

        <div>
            <h1>Supporting Documents</h1>
            <p class="subtitle">
                Manage the document catalogue for KIMO Visa Assistance.
            </p>
        </div>

        <a href="../dashboard.php" class="back-btn">
            ← Back to Dashboard
        </a>

    </div>

    <?php if ($success): ?>
        <div class="alert alert-success">
            <?= h($success) ?>
        </div>
    <?php endif; ?>

    <?php if ($error): ?>
        <div class="alert alert-danger">
            <?= h($error) ?>
        </div>
    <?php endif; ?>

    <!-- STATISTICS -->

    <div class="stats">

        <div class="stat-card">
            <small>Total Documents</small>
            <strong><?= $totalDocuments ?></strong>
        </div>

        <div class="stat-card">
            <small>Active Documents</small>
            <strong><?= $activeDocuments ?></strong>
        </div>

        <div class="stat-card">
            <small>Inactive Documents</small>
            <strong><?= $inactiveDocuments ?></strong>
        </div>

    </div>

    <!-- ADD DOCUMENT -->

    <section class="card">

        <h2>Add New Supporting Document</h2>

        <form method="POST">

            <input type="hidden" name="csrf_token" value="<?= h($csrfToken) ?>">
            <input type="hidden" name="action" value="add">

            <div class="form-grid">

                <div class="form-group">
                    <label>Document Name *</label>

                    <input
                        type="text"
                        name="document_name"
                        maxlength="150"
                        placeholder="e.g. Passport Copy"
                        required
                    >
                </div>

                <div class="form-group">
                    <label>Category</label>

                    <select name="category">

                        <option value="">Select Category</option>
                        <option value="Identity">Identity</option>
                        <option value="Financial">Financial</option>
                        <option value="Employment">Employment</option>
                        <option value="Education">Education</option>
                        <option value="Business">Business</option>
                        <option value="Travel">Travel</option>
                        <option value="Invitation">Invitation</option>
                        <option value="Family">Family</option>
                        <option value="Legal">Legal</option>
                        <option value="Medical">Medical</option>
                        <option value="Other">Other</option>

                    </select>
                </div>

                <div class="form-group full">
                    <label>Description</label>

                    <textarea
                        name="description"
                        placeholder="Explain what this document is used for..."
                    ></textarea>
                </div>

            </div>

            <button type="submit" class="btn btn-primary">
                + Add Document
            </button>

        </form>

    </section>

    <!-- DOCUMENT LIST -->

    <section class="card">

        <h2>Document Catalogue</h2>

        <form method="GET" class="search-form">

            <input
                type="text"
                name="search"
                placeholder="Search by document name or category..."
                value="<?= h($search) ?>"
            >

            <button type="submit" class="btn btn-primary">
                Search
            </button>

            <a href="supporting_documents.php" class="btn btn-secondary">
                Reset
            </a>

        </form>

        <div class="table-wrap">

            <table>

                <thead>
                    <tr>
                        <th>#</th>
                        <th>Document Name</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (!empty($documents)): ?>

                    <?php foreach ($documents as $index => $document): ?>

                        <tr>

                            <td><?= $index + 1 ?></td>

                            <td>
                                <strong><?= h($document['document_name']) ?></strong>
                            </td>

                            <td><?= h($document['category'] ?: 'General') ?></td>

                            <td><?= h($document['description'] ?: 'No description') ?></td>

                            <td>
                                <span class="badge <?= h($document['status']) ?>">
                                    <?= h(ucfirst($document['status'])) ?>
                                </span>
                            </td>

                            <td>

                                <div class="actions">

                                    <button
                                        type="button"
                                        class="btn btn-gold"
                                        onclick="toggleEdit(<?= (int)$document['id'] ?>)"
                                    >
                                        Edit
                                    </button>

                                    <form method="POST">

                                        <input type="hidden" name="csrf_token" value="<?= h($csrfToken) ?>">

                                        <input type="hidden" name="action" value="toggle_status">

                                        <input
                                            type="hidden"
                                            name="document_id"
                                            value="<?= (int)$document['id'] ?>"
                                        >

                                        <input
                                            type="hidden"
                                            name="new_status"
                                            value="<?= $document['status'] === 'active' ? 'inactive' : 'active' ?>"
                                        >

                                        <?php if ($document['status'] === 'active'): ?>

                                            <button
                                                type="submit"
                                                class="btn btn-danger"
                                                onclick="return confirm('Deactivate this document?')"
                                            >
                                                Deactivate
                                            </button>

                                        <?php else: ?>

                                            <button
                                                type="submit"
                                                class="btn btn-success"
                                            >
                                                Activate
                                            </button>

                                        <?php endif; ?>

                                    </form>

                                </div>

                                <!-- EDIT FORM -->

                                <div
                                    class="edit-form"
                                    id="edit-<?= (int)$document['id'] ?>"
                                >

                                    <form method="POST">

                                        <input type="hidden" name="csrf_token" value="<?= h($csrfToken) ?>">

                                        <input type="hidden" name="action" value="update">

                                        <input
                                            type="hidden"
                                            name="document_id"
                                            value="<?= (int)$document['id'] ?>"
                                        >

                                        <div class="form-group">
                                            <label>Document Name</label>

                                            <input
                                                type="text"
                                                name="document_name"
                                                value="<?= h($document['document_name']) ?>"
                                                maxlength="150"
                                                required
                                            >
                                        </div>

                                        <div class="form-group">
                                            <label>Category</label>

                                            <input
                                                type="text"
                                                name="category"
                                                value="<?= h($document['category']) ?>"
                                            >
                                        </div>

                                        <div class="form-group">
                                            <label>Description</label>

                                            <textarea name="description"><?= h($document['description']) ?></textarea>
                                        </div>

                                        <button type="submit" class="btn btn-primary">
                                            Save Changes
                                        </button>

                                        <button
                                            type="button"
                                            class="btn btn-secondary"
                                            onclick="toggleEdit(<?= (int)$document['id'] ?>)"
                                        >
                                            Cancel
                                        </button>

                                    </form>

                                </div>

                            </td>

                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="6" class="empty">
                            No supporting documents found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

    </section>

</div>

<script>
function toggleEdit(id) {
    const form = document.getElementById('edit-' + id);

    if (!form) {
        return;
    }

    form.style.display =
        form.style.display === 'block' ? 'none' : 'block';
}
</script>

</body>
</html>
