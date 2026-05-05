<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$pdo    = getDB();

if ($method === 'GET') {
    $s = $pdo->query("SELECT id, name, email, created_at FROM users ORDER BY created_at DESC");
    respond(true, '', $s->fetchAll());
}

if ($method === 'POST') {
    $del = isset($_GET['delete']) ? (int)$_GET['delete'] : null;
    if ($del) {
        $s = $pdo->prepare("DELETE FROM users WHERE id=?");
        $s->execute([$del]);
        $s->rowCount() ? respond(true, 'User dihapus') : respond(false, 'Tidak ditemukan', null, 404);
    }
    respond(false, 'Action tidak dikenal', null, 400);
}