<?php
define('DB_HOST',    'localhost');
define('DB_USER',    'root');    // ← ganti jika perlu
define('DB_PASS',    '');        // ← ganti jika perlu
define('DB_NAME',    'explorenesia');

function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}

// Kirim JSON + set header
function respond(bool $ok, string $msg = '', $data = null, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    $out = ['success' => $ok, 'message' => $msg];
    if ($data !== null) $out['data'] = $data;
    echo json_encode($out);
    exit;
}

// Baca body JSON dari request
function body(): array {
    return json_decode(file_get_contents('php://input'), true) ?? [];
}