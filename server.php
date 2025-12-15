<?php
// Налаштування часу (Київ)
date_default_timezone_set('Europe/Kiev');

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$logFile = 'logs.json';

// --- ОТРИМАННЯ ДАНИХ (POST) ---
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if ($input) {
        // Додаємо серверний час
        $input['serverTime'] = date("Y-m-d H:i:s.v");
        
        // Читаємо існуючий файл
        $currentData = file_exists($logFile) ? json_decode(file_get_contents($logFile), true) : [];
        if (!is_array($currentData)) $currentData = [];
        
        // Додаємо новий запис
        $currentData[] = $input;
        
        // Зберігаємо
        file_put_contents($logFile, json_encode($currentData, JSON_PRETTY_PRINT));
        
        echo json_encode(["status" => "success", "serverTime" => $input['serverTime']]);
    } else {
        echo json_encode(["status" => "error", "message" => "No data"]);
    }
    exit;
}

// --- ВІДДАЧА ДАНИХ (GET) ---
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (file_exists($logFile)) {
        echo file_get_contents($logFile);
    } else {
        echo json_encode([]);
    }
    exit;
}
?>