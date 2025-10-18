<?php
require_once __DIR__ . '/config/db.php';
header('Content-Type: application/json');

$stmt = $pdo->query("SELECT * FROM inventory ORDER BY id DESC");
$rows = $stmt->fetchAll();
echo json_encode(['ok' => true, 'data' => $rows]);
