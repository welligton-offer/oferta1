<?php
/**
 * Backend API (instância 0661)
 * Endpoint: POST /0661/api/ (ou /0661/api/index.php)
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
        // Payload no formato BlackCat Pay (amount, items, customer, shipping, pix, utm_*, etc.)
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

/**
 * Chama a API BlackCat Pay para criar venda PIX (Criar Venda - POST /sales/create-sale).
 * A chave da API fica apenas no servidor; o frontend envia o payload e recebe a resposta.
 */
function gerar_pix(array $payload): string
{
    $apiKey = getenv('BLACKCATPAY_API_KEY') ?: (defined('BLACKCATPAY_API_KEY') ? BLACKCATPAY_API_KEY : '');
    $url = 'https://api.blackcatpay.com.br/api/sales/create-sale';

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Accept: application/json',
            'X-API-Key: ' . $apiKey
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30
    ]);

    $response = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($err) {
        return json_encode([
            'success' => false,
            'message' => 'Erro de conexão: ' . $err
        ]);
    }

    $result = json_decode($response, true);
    if ($result === null) {
        return json_encode([
            'success' => false,
            'message' => 'Resposta inválida do processador de pagamentos.'
        ]);
    }

    if ($httpCode < 200 || $httpCode >= 300) {
        $result['success'] = false;
        if (empty($result['message']) && !empty($result['error'])) {
            $result['message'] = $result['error'];
        }
        if (empty($result['message']) && !empty($result['msg'])) {
            $result['message'] = $result['msg'];
        }
    }

    return json_encode($result);
}

/**
 * Normaliza a resposta da InvictusPay para o formato que o frontend espera:
 * success, data.transaction_id, data.paymentData.qrCodeBase64, data.paymentData.copyPaste
 */
function normalizar_resposta_pix(array $r): array
{
    $qr = first_value($r, [
        'data.transaction.pix.qr_code_base64', 'data.transaction.pix.qr_code',
        'data.pix.qr_code_base64', 'data.pix.qr_code', 'data.qr_code_base64', 'data.qr_code',
        'transaction.pix.qr_code_base64', 'transaction.pix.qr_code',
        'pix.qr_code_base64', 'pix.qr_code', 'qr_code_base64', 'qr_code', 'qrcode', 'qrCodeBase64', 'qrCode', 'base64'
    ]);
    $copy = first_value($r, [
        'data.transaction.pix.payload', 'data.transaction.pix.copy_paste', 'data.transaction.pix.pix_copy_paste',
        'data.pix.payload', 'data.pix.copy_paste', 'data.pix.pix_copy_paste',
        'data.payload', 'data.copy_paste', 'data.pix_copy_paste',
        'transaction.pix.payload', 'transaction.pix.copy_paste',
        'pix.payload', 'pix.copy_paste', 'pix.pix_copy_paste',
        'payload', 'copy_paste', 'pix_copy_paste', 'code', 'copyPaste'
    ]);
    $txId = first_value($r, [
        'data.transaction.hash', 'data.transaction.id', 'data.transaction.transaction_id',
        'data.hash', 'data.transaction_id', 'data.transactionId', 'data.id',
        'transaction.hash', 'transaction.id',
        'hash', 'transaction_id', 'transactionId', 'id'
    ]);

    // Fallback: busca recursiva por chaves conhecidas (caso a API use estrutura diferente)
    if ($qr === null || $copy === null) {
        $found = extract_pix_values_recursive($r);
        if ($qr === null && !empty($found['qr'])) {
            $qr = $found['qr'];
        }
        if ($copy === null && !empty($found['copy'])) {
            $copy = $found['copy'];
        }
        if ($txId === null && !empty($found['tx_id'])) {
            $txId = $found['tx_id'];
        }
    }

    $copyStr = is_string($copy) ? trim($copy) : '';
    // Se tiver só código PIX (000201...) e não tiver imagem base64, frontend gera QR a partir do código
    if ($copyStr !== '' && $qr === null && strpos($copyStr, '000201') === 0) {
        $qr = $copyStr;
    }

    $out = [
        'success' => true,
        'data' => [
            'transaction_id' => $txId ?: '',
            'transactionId' => $txId ?: '',
            'paymentData' => [
                'qrCodeBase64' => $qr ?: '',
                'copyPaste' => $copyStr,
                'qr_code' => $qr ?: '',
                'copy_paste' => $copyStr
            ]
        ]
    ];

    return $out;
}

/** Busca recursiva por qr_code, payload/copy_paste e hash/transaction_id em qualquer nível. */
function extract_pix_values_recursive(array $arr, array &$found = null): array
{
    if ($found === null) {
        $found = ['qr' => null, 'copy' => null, 'tx_id' => null];
    }
    $qrKeys = ['qr_code_base64', 'qr_code', 'qrcode', 'qrCodeBase64', 'qrCode', 'base64'];
    $copyKeys = ['payload', 'copy_paste', 'pix_copy_paste', 'code', 'copyPaste'];
    $idKeys = ['hash', 'transaction_id', 'transactionId', 'id'];

    foreach ($arr as $k => $v) {
        if (is_array($v)) {
            extract_pix_values_recursive($v, $found);
        } elseif (is_string($v) && $v !== '') {
            if (in_array($k, $qrKeys, true) && $found['qr'] === null) {
                $found['qr'] = $v;
            }
            if (in_array($k, $copyKeys, true) && $found['copy'] === null && (strpos($v, '000201') === 0 || strlen($v) > 50)) {
                $found['copy'] = trim($v);
            }
            if (in_array($k, $idKeys, true) && $found['tx_id'] === null) {
                $found['tx_id'] = $v;
            }
        }
    }
    return $found;
}

/**
 * Retorna o primeiro valor encontrado em $arr seguindo as chaves em $paths.
 * $paths pode ter "data.pix.qr_code" para acessar $arr['data']['pix']['qr_code'].
 */
function first_value(array $arr, array $paths): ?string
{
    foreach ($paths as $path) {
        $keys = explode('.', $path);
        $v = $arr;
        foreach ($keys as $k) {
            if (!is_array($v) || !array_key_exists($k, $v)) {
                $v = null;
                break;
            }
            $v = $v[$k];
        }
        if ($v !== null && $v !== '' && is_string($v)) {
            return $v;
        }
        if ($v !== null && $v !== '' && is_scalar($v)) {
            return (string) $v;
        }
    }
    return null;
}

/**
 * Stub para buscar_produto (página de produto que chama a API).
 * Retorna dados mínimos para não quebrar o front; ajuste com seus produtos reais.
 */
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
