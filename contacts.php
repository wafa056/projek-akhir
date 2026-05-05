<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$pdo    = getDB();

if ($method === 'GET') {
    $s = $pdo->query("SELECT * FROM contacts ORDER BY created_at DESC");
    respond(true, '', $s->fetchAll());
}

if ($method === 'POST') {
    $del = isset($_GET['delete']) ? (int)$_GET['delete'] : null;
    if ($del) {
        $s = $pdo->prepare("DELETE FROM contacts WHERE id=?");
        $s->execute([$del]);
        $s->rowCount() ? respond(true, 'Pesan dihapus') : respond(false, 'Tidak ditemukan', null, 404);
    }

    $b    = body();
    $name = trim($b['name']    ?? '');
    $email= trim($b['email']   ?? '');
    $msg  = trim($b['message'] ?? '');
    if (!$name || !$email || !$msg) respond(false, 'Semua field wajib diisi', null, 400);

    $s = $pdo->prepare("INSERT INTO contacts (name,email,message) VALUES (?,?,?)");
    $s->execute([$name, $email, $msg]);
    respond(true, 'Pesan berhasil dikirim', null, 201);
}