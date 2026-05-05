<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$pdo    = getDB();

if ($method === 'GET') {
    $wid = isset($_GET['wisata_id']) ? (int)$_GET['wisata_id'] : null;
    if ($wid) {
        $s = $pdo->prepare("SELECT * FROM reviews WHERE wisata_id=? ORDER BY created_at DESC");
        $s->execute([$wid]);
    } else {
        $s = $pdo->query("SELECT r.*, w.name AS wisata_name FROM reviews r LEFT JOIN wisata w ON r.wisata_id=w.id ORDER BY r.created_at DESC");
    }
    respond(true, '', $s->fetchAll());
}

if ($method === 'POST') {
    $del = isset($_GET['delete']) ? (int)$_GET['delete'] : null;
    if ($del) {
        $s = $pdo->prepare("DELETE FROM reviews WHERE id=?");
        $s->execute([$del]);
        $s->rowCount() ? respond(true, 'Review dihapus') : respond(false, 'Tidak ditemukan', null, 404);
    }

    $b    = body();
    $wid  = (int)($b['wisata_id']   ?? 0);
    $name = trim($b['name']         ?? '');
    $star = (int)($b['stars']       ?? 0);
    $text = trim($b['review_text']  ?? '');
    $uid  = isset($b['user_id'])    ? (int)$b['user_id'] : null;

    if (!$wid || !$name || !$star || !$text) respond(false, 'Semua field wajib diisi', null, 400);

    $s = $pdo->prepare("INSERT INTO reviews (wisata_id,user_id,name,stars,review_text) VALUES (?,?,?,?,?)");
    $s->execute([$wid, $uid, $name, $star, $text]);

    // Update rata-rata rating wisata
    $avg = $pdo->prepare("SELECT ROUND(AVG(stars),1) AS avg FROM reviews WHERE wisata_id=?");
    $avg->execute([$wid]);
    $newRating = $avg->fetch()['avg'];
    $pdo->prepare("UPDATE wisata SET rating=? WHERE id=?")->execute([$newRating, $wid]);

    respond(true, 'Review ditambahkan', ['id' => $pdo->lastInsertId()], 201);
}