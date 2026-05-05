<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$pdo    = getDB();

// ---- GET ----
if ($method === 'GET') {
    $id       = isset($_GET['id'])       ? (int)$_GET['id']              : null;
    $category = $_GET['category']        ?? '';
    $search   = $_GET['search']          ?? '';

    if ($id) {
        $s = $pdo->prepare("SELECT * FROM wisata WHERE id = ?");
        $s->execute([$id]);
        $row = $s->fetch();
        $row ? respond(true, '', $row) : respond(false, 'Tidak ditemukan', null, 404);
    }

    $sql = "SELECT * FROM wisata WHERE 1=1";
    $p   = [];
    if ($category) { $sql .= " AND category = ?";              $p[] = $category; }
    if ($search)   { $sql .= " AND (name LIKE ? OR location LIKE ?)"; $like = "%$search%"; $p[] = $like; $p[] = $like; }
    $sql .= " ORDER BY id ASC";

    $s = $pdo->prepare($sql);
    $s->execute($p);
    respond(true, '', $s->fetchAll());
}

// ---- POST ----
if ($method === 'POST') {
    $b    = body();
    $id   = isset($_GET['id'])     ? (int)$_GET['id']     : null;
    $del  = isset($_GET['delete']) ? (int)$_GET['delete'] : null;

    // Hapus
    if ($del) {
        $s = $pdo->prepare("DELETE FROM wisata WHERE id = ?");
        $s->execute([$del]);
        $s->rowCount() ? respond(true, 'Wisata dihapus') : respond(false, 'Tidak ditemukan', null, 404);
    }

    $name     = trim($b['name']        ?? '');
    $location = trim($b['location']    ?? '');
    $category = trim($b['category']    ?? '');
    $rating   = (float)($b['rating']   ?? 4.5);
    $img      = trim($b['img']         ?? '');
    $desc     = trim($b['desc']        ?? '');

    if (!$name || !$location) respond(false, 'Nama dan lokasi wajib diisi', null, 400);

    // Edit
    if ($id) {
        $s = $pdo->prepare("UPDATE wisata SET name=?,location=?,category=?,rating=?,img_url=?,description=? WHERE id=?");
        $s->execute([$name, $location, $category, $rating, $img, $desc, $id]);
        respond(true, 'Wisata diupdate');
    }

    // Tambah
    $s = $pdo->prepare("INSERT INTO wisata (name,location,category,rating,img_url,description) VALUES (?,?,?,?,?,?)");
    $s->execute([$name, $location, $category, $rating, $img, $desc]);
    $newId = $pdo->lastInsertId();
    $s2    = $pdo->prepare("SELECT * FROM wisata WHERE id=?");
    $s2->execute([$newId]);
    respond(true, 'Wisata ditambahkan', $s2->fetch(), 201);
}