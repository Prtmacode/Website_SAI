<?php
declare(strict_types=1);

/**
 * Koneksi Database (PDO) untuk API JSON
 * - Output SELALU JSON pada kondisi error (tidak “bocor” warning/HTML)
 * - UTF-8, no emulated prepares, timezone diset
 * - Jangan menambahkan output lain di file ini
 */

// === Konfigurasi (boleh ambil dari ENV kalau tersedia)
$DB_HOST = getenv('SAI_DB_HOST') ?: 'localhost';
$DB_NAME = getenv('SAI_DB_NAME') ?: 'saiweb';
$DB_USER = getenv('SAI_DB_USER') ?: 'root';   // ganti jika pakai root
$DB_PASS = getenv('SAI_DB_PASS') ?: '';          // isi password sesuai MySQL kamu

// API ini mengembalikan JSON; aman set header di sini
if (!headers_sent()) {
  header('Content-Type: application/json; charset=utf-8');
}

// Matikan tampilan error ke output (biar gak merusak JSON)
if (function_exists('ini_set')) {
  ini_set('display_errors', '0');
  ini_set('log_errors', '1');
}

try {
  $pdo = new PDO(
    "mysql:host={$DB_HOST};dbname={$DB_NAME};charset=utf8mb4",
    $DB_USER,
    $DB_PASS,
    [
      PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES   => false, // pakai prepared statements asli MySQL
      // Set timezone MySQL (opsional, sesuaikan zona kamu)
      PDO::MYSQL_ATTR_INIT_COMMAND => "SET time_zone = '+07:00'",
    ]
  );
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode([
    'ok'    => false,
    'error' => 'Database connection failed: ' . $e->getMessage(),
  ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  exit;
}
