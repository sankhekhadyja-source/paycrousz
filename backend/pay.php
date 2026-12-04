<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode(['error' => 'Méthode non autorisée']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data) || !is_array($data['items'] ?? null)) {
    http_response_code(400);
    echo json_encode(['error' => 'Données du panier invalides']);
    exit;
}

$customer = $data['customer'] ?? null;
$name = is_array($customer) ? trim((string) ($customer['name'] ?? '')) : '';
$phone = is_array($customer) ? trim((string) ($customer['phone'] ?? '')) : '';
$studentCardNumber = is_array($customer)
    ? trim((string) ($customer['student_card_number'] ?? ''))
    : '';
$mobileMethods = ['wave', 'orange_money', 'free_money'];
$targetPayment = is_string($data['target_payment'] ?? null)
    ? trim($data['target_payment'])
    : '';

if ($name === '' || $phone === '' || $studentCardNumber === '' ||
    !in_array($targetPayment, $mobileMethods, true)) {
    http_response_code(400);
    echo json_encode([
        'error' => 'Le nom, le téléphone, le numéro de carte étudiante et un moyen de paiement mobile valide sont obligatoires'
    ]);
    exit;
}

$apiKey = paytechConfig('PAYTECH_API_KEY');
$apiSecret = paytechConfig('PAYTECH_API_SECRET');
$environment = paytechConfig('PAYTECH_ENV') ?: 'prod';
$publicUrl = rtrim(paytechConfig('PAYTECH_PUBLIC_URL') ?: (getenv('RENDER_EXTERNAL_URL') ?: ''), '/');
$publicUrlParts = parse_url($publicUrl);

$configurationErrors = [];
if (!$apiKey) {
    $configurationErrors[] = 'PAYTECH_API_KEY';
}
if (!$apiSecret) {
    $configurationErrors[] = 'PAYTECH_API_SECRET';
}
if (!in_array($environment, ['test', 'prod'], true)) {
    $configurationErrors[] = 'PAYTECH_ENV doit valoir test ou prod';
}
if (!$publicUrlParts || ($publicUrlParts['scheme'] ?? '') !== 'https' ||
    empty($publicUrlParts['host']) || isset($publicUrlParts['query']) ||
    isset($publicUrlParts['fragment']) || isset($publicUrlParts['user']) ||
    isset($publicUrlParts['pass'])) {
    $configurationErrors[] = 'PAYTECH_PUBLIC_URL doit être une URL publique HTTPS';
}

if ($configurationErrors) {
    http_response_code(503);
    echo json_encode([
        'error' => 'Configuration PayTech à compléter : ' . implode(', ', $configurationErrors)
    ]);
    exit;
}

$products = [
    1 => ['name' => 'Petit-Déjeuner', 'price' => 50],
    2 => ['name' => 'Déjeuner', 'price' => 100],
    3 => ['name' => 'Ticket médical', 'price' => 50],
    4 => ['name' => 'Ticket logement', 'price' => 3000]
];

$total = 0;
foreach ($data['items'] as $item) {
    $id = filter_var($item['id'] ?? null, FILTER_VALIDATE_INT);
    $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);

    if (!$id || !$quantity || $quantity < 1 || $quantity > 100 || !isset($products[$id])) {
        http_response_code(400);
        echo json_encode(['error' => 'Article ou quantité invalide']);
        exit;
    }

    $total += $products[$id]['price'] * $quantity;
}

if ($total <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Total invalide']);
    exit;
}

$commande = $data['commande'] ?? '';
if (!preg_match('/^RU-[0-9]+$/', $commande)) {
    $commande = 'RU-' . random_int(10000000, 99999999);
}

$payload = [
    'item_name' => 'Tickets et services CROUSZ',
    'item_price' => $total,
    'currency' => 'XOF',
    'ref_command' => $commande,
    'command_name' => 'Commande ' . $commande,
    'env' => $environment,
    'target_payment' => $targetPayment,
    'ipn_url' => $publicUrl . '/backend/paytech-ipn.php',
    'success_url' => $publicUrl . '/backend/success.php',
    'cancel_url' => $publicUrl . '/backend/cancel.php'
];

$ch = curl_init('https://paytech.sn/api/payment/request-payment');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => [
        'API_KEY: ' . $apiKey,
        'API_SECRET: ' . $apiSecret
    ],
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 20
]);

$response = curl_exec($ch);
$curlError = curl_error($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($response === false) {
    http_response_code(502);
    echo json_encode(['error' => 'Impossible de joindre PayTech : ' . $curlError]);
    exit;
}

$payment = json_decode($response, true);
if ($status < 200 || $status >= 300 || !is_array($payment) || empty($payment['success'])) {
    http_response_code(502);
    echo json_encode([
        'error' => is_array($payment)
            ? ($payment['message'] ?? $payment['error'] ?? 'PayTech a refusé la demande de paiement')
            : 'Réponse PayTech invalide'
    ]);
    exit;
}

$paymentUrl = $payment['redirect_url'] ?? $payment['url'] ?? '';
if ($paymentUrl === '' && !empty($payment['token'])) {
    $paymentUrl = 'https://paytech.sn/payment/checkout/' . rawurlencode($payment['token']);
}

$paymentUrlParts = parse_url($paymentUrl);
if (($paymentUrlParts['scheme'] ?? '') !== 'https' ||
    !in_array($paymentUrlParts['host'] ?? '', ['paytech.sn', 'www.paytech.sn'], true)) {
    http_response_code(502);
    echo json_encode(['error' => 'PayTech n’a pas fourni de lien de paiement valide']);
    exit;
}

echo json_encode(['payment_url' => $paymentUrl]);