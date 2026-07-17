<?php
/**
 * Backend API - Pagamento PIX (BlackCat Pay) e demais métodos.
 * Endpoint: POST /api/ (ou /api/index.php)
 * Body: JSON com campo "metodo" e demais dados do método.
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

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!is_array($input)) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'JSON inválido']);
    exit;
}

$metodo = isset($input['metodo']) ? trim((string) $input['metodo']) : '';

switch ($metodo) {

    case 'gerar_pix':
        $payload = isset($input['payload']) ? $input['payload'] : $input;
        unset($payload['metodo'], $payload['chave'], $payload['tela'], $payload['dominio'], $payload['referer']);
        if (!is_array($payload)) {
            echo json_encode(['success' => false, 'message' => 'Payload inválido']);
            break;
        }
        echo gerar_pix($payload);
        break;

    case 'formas_de_pagamento_disponiveis':
        echo json_encode([
            'sucesso' => true,
            'gerar_pix' => true,
            'gerar_boleto' => true,
            'colher_cartão' => false,
            'debitar_dos_cartões' => false,
            'parcelas' => 1,
            'descontos' => [
                ['metodo' => 'pix', 'desconto' => 5],
                ['metodo' => 'boleto', 'desconto' => 0]
            ]
        ]);
        break;

    case 'atualizar_sessão':
        echo json_encode(['sucesso' => true]);
        break;

    case 'gerar_boleto':
        echo json_encode(['sucesso' => false, 'mensagem' => 'Boleto indisponível no momento. Use PIX.']);
        break;

    case 'acionar_pixel_da_meta':
    case 'acionar_pixel_do_tiktok':
    case 'salvar_erro':
    case 'online':
        echo json_encode(['sucesso' => true]);
        break;

    case 'buscar_produto':
        echo json_encode(buscar_produto_stub($input));
        break;

    case 'login':
        echo json_encode(['sucesso' => false, 'mensagem' => 'Login não configurado no backend.']);
        break;

    default:
        echo json_encode(['sucesso' => false, 'mensagem' => 'Método não reconhecido: ' . $metodo]);
}

function gerar_pix(array $payload): string
{
    $apiKey = getenv('JUMPFY_API_KEY') ?: '';
    $url = 'https://jumpfy.io/api/pix/create';

    // ── Rastreamento UTM ──────────────────────────────────────────────────
    // O frontend envia utm_data com os parâmetros de campanha.
    // Salvamos num arquivo de log local (utm_log.jsonl) para análise,
    // mas NÃO enviamos esse campo à Jumpfy (ela não aceita campos extras).
    $utmData = isset($payload['utm_data']) && is_array($payload['utm_data'])
        ? $payload['utm_data']
        : [];
    unset($payload['utm_data']); // remove antes de montar o body da Jumpfy

    if (!empty($utmData)) {
        $utmData['timestamp']  = date('c');                       // ISO 8601
        $utmData['ip']         = $_SERVER['REMOTE_ADDR'] ?? '';
        $utmData['user_agent'] = $_SERVER['HTTP_USER_AGENT'] ?? '';
        $logFile = __DIR__ . '/utm_log.jsonl';
        @file_put_contents($logFile, json_encode($utmData, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
    }
    // ─────────────────────────────────────────────────────────────────────

    @file_put_contents(__DIR__ . '/debug_pix.log', date('Y-m-d H:i:s') . " - Payload: " . json_encode($payload) . "\n", FILE_APPEND);
    // Monta o body no formato Jumpfy
    $jumpfyBody = [];

    // amount: valor em reais com 2 casas decimais
    if (isset($payload['amountCents'])) {
        $jumpfyBody['amount'] = round($payload['amountCents'] / 100, 2);
    } elseif (isset($payload['amount'])) {
        $jumpfyBody['amount'] = round((float) $payload['amount'], 2);
    } else {
        @file_put_contents(__DIR__ . '/debug_pix.log', date('Y-m-d H:i:s') . " - ERRO: amount ausente\n", FILE_APPEND);
        return json_encode(['success' => false, 'message' => 'Valor (amount) não informado.']);
    }

    @file_put_contents(__DIR__ . '/debug_pix.log', date('Y-m-d H:i:s') . " - Processando: " . $jumpfyBody['amount'] . " (Original: " . ($payload['amount'] ?? 'null') . ")\n", FILE_APPEND);

    // Valor mínimo: R$ 1,00
    if ($jumpfyBody['amount'] < 1.00) {
        return json_encode(['success' => false, 'message' => 'Valor mínimo é R$ 1,00.']);
    }

    // Campos opcionais
    if (!empty($payload['description'])) {
        $jumpfyBody['description'] = (string) $payload['description'];
    }
    if (!empty($payload['external_id'])) {
        $jumpfyBody['external_id'] = (string) $payload['external_id'];
    }
    if (!empty($payload['expiration'])) {
        $jumpfyBody['expiration'] = (int) $payload['expiration'];
    }
    if (!empty($payload['webhook_url'])) {
        $jumpfyBody['webhook_url'] = (string) $payload['webhook_url'];
    }

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($jumpfyBody),
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Accept: application/json',
            'x-api-key: ' . $apiKey
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30
    ]);

    $response = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($err) {
        return json_encode(['success' => false, 'message' => 'Erro de conexão: ' . $err]);
    }

    $result = json_decode($response, true);
    if ($result === null) {
        return json_encode(['success' => false, 'message' => 'Resposta inválida do processador de pagamentos.']);
    }

    if ($httpCode < 200 || $httpCode >= 300) {
        $msgOriginal = $result['message'] ?? $result['error'] ?? $result['msg'] ?? 'Erro desconhecido';
        $result['success'] = false;
        $result['message'] = "Erro Jumpfy ($httpCode): $msgOriginal. Valor enviado: R$ " . $jumpfyBody['amount'];
    }

    return json_encode($result);
}

function buscar_produto_stub(array $input): array
{
    $fullid = isset($input['fullid']) ? $input['fullid'] : 'ventilador-mondial';
    return [
        'sucesso' => true,
        'fullid' => $fullid,
        'nome' => 'Produto',
        'preço_atual' => '54.90',
        'preço_original' => '244.90',
        'imagens' => [],
        'quantidade' => 50,
        'formas_de_entrega' => [
            ['id' => '1', 'prazo' => 5, 'valor' => '0.00', 'titulo' => 'Envio padrão'],
            ['id' => '2', 'prazo' => 1, 'valor' => '16.90', 'titulo' => 'Envio rápido']
        ],
        'gerar_pix' => true,
        'gerar_boleto' => true,
        'colher_cartão' => false,
        'debitar_dos_cartões' => false,
        'variações' => [],
        'categoria' => '',
        'caracteristicas1' => '',
        'caracteristicas2' => '',
        'descrição' => '',
        'estado' => 'Novo',
        'vendedor' => '',
        'vendidos' => 0,
        'moeda' => 'BRL',
        'layout' => json_encode(['nome' => 'Loja']),
        'chave' => '',
        'tela' => '',
        'dominio' => '',
        'avaliações' => [],
        'carrossel_1' => [],
        'carrossel_2' => [],
        'categorias' => [],
        'pular_login' => 'nao',
        'contabilizar_onlines' => 'nao',
        'pagamento' => [
            'colher_cartão' => false,
            'debitar_dos_cartões' => false,
            'gerar_pix' => true,
            'gerar_boleto' => true,
            'descontos' => [['metodo' => 'pix', 'desconto' => 5], ['metodo' => 'boleto', 'desconto' => 0]],
            'evento_purchase_da_meta' => ''
        ]
    ];
}
