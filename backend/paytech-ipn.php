<?php
header('Content-Type: text/plain; charset=utf-8');
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo 'Method not allowed';
    exit;
}

$apiKey = paytechConfig('PAYTECH_API_KEY');
$apiSecret = paytechConfig('PAYTECH_API_SECRET');
if (!$apiKey || !$apiSecret) {
    http_response_code(503);
    echo 'PayTech is not configured';
    exit;
}

$notification = $_POST;
if (!$notification) {
    $decoded = json_decode(file_get_contents('php://input'), true);
    $notification = is_array($decoded) ? $decoded : [];
}

$keyHash = (string) ($notification['api_key_sha256'] ?? '');
$secretHash = (string) ($notification['api_secret_sha256'] ?? '');
if (!hash_equals(hash('sha256', $apiKey), $keyHash) ||
    !hash_equals(hash('sha256', $apiSecret), $secretHash)) {
    http_response_code(403);
    echo 'Invalid PayTech signature';
    exit;
}

$event = (string) ($notification['type_event'] ?? '');
$reference = (string) ($notification['ref_command'] ?? '');
if (!preg_match('/^[a-zA-Z0-9_-]{1,40}$/', $event) ||
    !preg_match('/^RU-[0-9]{1,20}$/', $reference)) {
    http_response_code(400);
    echo 'Invalid notification';
    exit;
}

error_log('PayTech IPN received: event=' . $event . ' reference=' . $reference);
echo 'OK';
