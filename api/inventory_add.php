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
  $name = trim($in['name'] ?? '');
  $qtyUnit = trim($in['qty_unit'] ?? '');
  $qty = (int)($in['quantity'] ?? -1);
  $loc = trim($in['location'] ?? '');

  if ($name==='' || $qtyUnit==='' || $loc==='' || $qty<0) {
    http_response_code(400);
    echo json_encode(['ok'=>false,'error'=>'Invalid fields']); exit;
  }

  $stmt = $pdo->prepare(
    "INSERT INTO inventory(name, qty_unit, quantity, location) VALUES (?,?,?,?)"
  );
  $stmt->execute([$name, $qtyUnit, $qty, $loc]);

  echo json_encode(['ok'=>true,'message'=>'Inserted','id'=>$pdo->lastInsertId()]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
