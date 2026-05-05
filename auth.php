<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(false, 'Method tidak valid', null, 405);

$action = $_GET['action'] ?? '';
$b      = body();
$pdo    = getDB();

// ---- REGISTER ----
if ($action === 'register') {
    $name  = trim($b['name']     ?? '');
    $email = trim($b['email']    ?? '');
    $pass  = trim($b['password'] ?? '');
    if (!$name || !$email || !$pass) respond(false, 'Semua field wajib diisi', null, 400);

    $ck = $pdo->prepare("SELECT id FROM users WHERE email=?");
    $ck->execute([$email]);
    if ($ck->fetch()) respond(false, 'Email sudah terdaftar', null, 409);

    $s = $pdo->prepare("INSERT INTO users (name,email,password) VALUES (?,?,?)");
    $s->execute([$name, $email, password_hash($pass, PASSWORD_BCRYPT)]);
    respond(true, 'Registrasi berhasil', ['id' => $pdo->lastInsertId(), 'name' => $name, 'email' => $email], 201);
}

// ---- LOGIN USER ----
if ($action === 'login') {
    $email = trim($b['email']    ?? '');
    $pass  = trim($b['password'] ?? '');
    if (!$email || !$pass) respond(false, 'Email dan password wajib diisi', null, 400);

    $s = $pdo->prepare("SELECT * FROM users WHERE email=?");
    $s->execute([$email]);
    $user = $s->fetch();
    if (!$user || !password_verify($pass, $user['password'])) respond(false, 'Email atau password salah', null, 401);

    unset($user['password']);
    respond(true, 'Login berhasil', $user);
}

// ---- LOGIN ADMIN ----
if ($action === 'login_admin') {
    $username = trim($b['username'] ?? '');
    $pass     = trim($b['password'] ?? '');
    if (!$username || !$pass) respond(false, 'Username dan password wajib diisi', null, 400);

    $s = $pdo->prepare("SELECT * FROM admins WHERE username=?");
    $s->execute([$username]);
    $admin = $s->fetch();
    if (!$admin || !password_verify($pass, $admin['password'])) respond(false, 'Username atau password salah', null, 401);

    unset($admin['password']);
    respond(true, 'Login admin berhasil', $admin);
}

respond(false, 'Action tidak dikenal', null, 400);