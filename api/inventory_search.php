<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config/db.php';

try {
  $q = trim($_GET['q'] ?? '');

  if ($q !== '') {
    $sql = "SELECT id, name, qty_unit, quantity, location, updated_at
            FROM inventory
            WHERE name LIKE :q OR qty_unit LIKE :q OR location LIKE :q
            ORDER BY updated_at DESC, id DESC";
    $stmt = $pdo->prepare($sql);
    $kw = "%{$q}%";
    $stmt->bindParam(':q', $kw, PDO::PARAM_STR);
    $stmt->execute();
  } else {
    $stmt = $pdo->query(
      "SELECT id, name, qty_unit, quantity, location, updated_at
       FROM inventory
       ORDER BY updated_at DESC, id DESC"
    );
  }

  echo json_encode(['ok'=>true, 'data'=>$stmt->fetchAll()], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
