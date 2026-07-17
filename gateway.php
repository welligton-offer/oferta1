<?php
/**
 * Gateway que encaminha POST para api/index.php.
 * Aceita: application/json ou application/x-www-form-urlencoded (campo "json").
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Método não permitido']);
    exit;
}

// Ler body: form-urlencoded com "json" ou JSON puro
$raw = file_get_contents('php://input');
$input = null;
if (isset($_POST['json'])) {
    $input = json_decode($_POST['json'], true);
} elseif ($raw !== false && $raw !== '') {
    $input = json_decode($raw, true);
}

if (!is_array($input)) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'JSON inválido']);
    exit;
}

// Encaminhar para a API na mesma origem
$base = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http')
    . '://' . $_SERVER['HTTP_HOST'];
$path = dirname($_SERVER['REQUEST_URI']);
$apiUrl = rtrim($base . $path, '/') . '/api/index.php';

$ch = curl_init($apiUrl);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($input),
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 30,
]);

$response = curl_exec($ch);
$err = curl_error($ch);
curl_close($ch);

if ($err !== '') {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Erro ao chamar API: ' . $err]);
    exit;
}

echo $response !== false ? $response : json_encode(['sucesso' => false, 'mensagem' => 'Resposta vazia da API']);
