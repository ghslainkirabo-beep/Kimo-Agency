
<?php
session_start();

header('Content-Type: application/json');

if (!isset($_SESSION['admin_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized access']);
    exit;
}

require_once "../config/database.php";

$employerId = (int)($_GET['id'] ?? 0);

if ($employerId <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid Employer ID']);
    exit;
}

$stmt = $pdo->prepare("
    SELECT
        id,
        employer_type,
        company_name,
        contact_person,
        email,
        phone,
        country,
        business_address,
        industry,
        employee_size,
        website,
        description,
        registration_source,
        status,
        created_at
    FROM employers
    WHERE id = ?
    LIMIT 1
");

$stmt->execute([$employerId]);

$employer = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$employer) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Employer not found']);
    exit;
}

echo json_encode([
    'success' => true,
    'employer' => $employer
]);
