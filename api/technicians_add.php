<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config/db.php';

try {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok'=>false,'error'=>'Method not allowed']); exit;
  }

  $in = json_decode(file_get_contents('php://input'), true) ?? [];

  $nama   = trim($in['nama'] ?? '');
  $jab    = trim($in['jabatan'] ?? '');
  $status = strtolower(trim($in['status'] ?? 'available')) === 'busy' ? 'busy' : 'available';
  $dob    = trim($in['dob'] ?? '');            // format YYYY-MM-DD
  $edu    = trim($in['edu'] ?? '');
  $asal   = trim($in['asal'] ?? '');
  $alamat_asal = trim($in['alamat_asal'] ?? '');
  $domisili    = trim($in['domisili'] ?? '');
  $alamat_dom  = trim($in['alamat_dom'] ?? '');
  $foto_b64    = $in['foto_base64'] ?? null;

  if ($nama === '' || $jab === '' || $dob === '') {
    http_response_code(400);
    echo json_encode(['ok'=>false,'error'=>'Nama, Jabatan, dan Tanggal Lahir wajib']); exit;
  }

  // (opsional) simpan foto dari base64
  $photo_url = null;
  if ($foto_b64 && is_string($foto_b64) && str_starts_with($foto_b64, 'data:')) {
    if (!is_dir(__DIR__.'/uploads/tech')) mkdir(__DIR__.'/uploads/tech', 0777, true);
    $fname = 'tech_'.date('Ymd_His').'_'.bin2hex(random_bytes(4)).'.png';
    $raw = preg_replace('#^data:image/\w+;base64,#i', '', $foto_b64);
    file_put_contents(__DIR__."/uploads/tech/$fname", base64_decode($raw));
    $photo_url = "/Website SAI/api/uploads/tech/$fname"; // URL publik
  }

  $stmt = $pdo->prepare("
    INSERT INTO technicians
      (name, role_title, status, dob, education,
       origin_city, origin_address, domicile_city, domicile_address, photo_url, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?, NOW())
  ");
  $stmt->execute([
    $nama, $jab, $status, $dob, $edu,
    $asal, $alamat_asal, $domisili, $alamat_dom, $photo_url
  ]);

  echo json_encode(['ok'=>true,'id'=>$pdo->lastInsertId()]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
