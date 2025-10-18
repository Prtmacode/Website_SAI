<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config/db.php';

try {
  $q = trim($_GET['q'] ?? '');
  if ($q !== '') {
    $stmt = $pdo->prepare("
      SELECT id, name, role_title, status, dob, education,
             origin_city, origin_address, domicile_city, domicile_address, photo_url
      FROM technicians
      WHERE name LIKE :q OR role_title LIKE :q OR origin_city LIKE :q OR domicile_city LIKE :q
      ORDER BY id DESC
    ");
    $kw = "%{$q}%";
    $stmt->bindParam(':q', $kw, PDO::PARAM_STR);
    $stmt->execute();
  } else {
    $stmt = $pdo->query("
      SELECT id, name, role_title, status, dob, education,
             origin_city, origin_address, domicile_city, domicile_address, photo_url
      FROM technicians
      ORDER BY id DESC
    ");
  }

  echo json_encode(['ok'=>true,'data'=>$stmt->fetchAll()], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
