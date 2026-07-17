# Como chamar a API PIX pelo backend

A API PIX em uso é a **InvictusPay**. O frontend hoje chama ela direto do navegador; para maior segurança (token não exposto), o ideal é o **backend** fazer essa chamada.

---

## 1. Dados da API InvictusPay

| Item | Valor |
|------|--------|
| **URL** | `https://api.invictuspay.app.br/api/public/v1/transactions` |
| **Método** | `POST` |
| **Autenticação** | Query: `?api_token=SEU_TOKEN` |
| **Headers** | `Content-Type: application/json`, `Accept: application/json` |

---

## 2. Exemplo em Node.js

```javascript
const INVICTUSPAY_API_URL = "https://api.invictuspay.app.br/api/public/v1/transactions?api_token=SEU_TOKEN";
const INVICTUSPAY_TOKEN = "YQZKyrQww5IAtUb5iMCaxeU61yQvcRIxkZglEvfLrEFmlLSpH3zQvmNf1Gic";

async function gerarPix(payload) {
  const url = INVICTUSPAY_API_URL.replace('SEU_TOKEN', encodeURIComponent(INVICTUSPAY_TOKEN));
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || result.error || result.msg || "Erro ao gerar PIX");
  }

  return result;
}

// Uso: receba o payload do frontend (carrinho, cliente, etc.) e chame:
// const resultado = await gerarPix(payload);
```

---

## 3. Exemplo em PHP

```php
<?php
define('INVICTUSPAY_TOKEN', 'YQZKyrQww5IAtUb5iMCaxeU61yQvcRIxkZglEvfLrEFmlLSpH3zQvmNf1Gic');

function gerarPix(array $payload): array {
    $url = 'https://api.invictuspay.app.br/api/public/v1/transactions?api_token=' . urlencode(INVICTUSPAY_TOKEN);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Accept: application/json'
        ],
        CURLOPT_RETURNTRANSFER => true
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $result = json_decode($response, true);
    if ($httpCode < 200 || $httpCode >= 300) {
        $msg = $result['message'] ?? $result['error'] ?? $result['msg'] ?? 'Erro ao gerar PIX';
        throw new Exception($msg);
    }
    return $result;
}

// Uso: receba o JSON do frontend e chame:
// $payload = json_decode(file_get_contents('php://input'), true);
// $resultado = gerarPix($payload);
```

---

## 4. Formato do payload (igual ao do frontend)

```json
{
  "amount": 15000,
  "offer_hash": "ry2czcenlo",
  "payment_method": "pix",
  "customer": {
    "name": "João Silva",
    "email": "joao@email.com",
    "phone_number": "21999999999",
    "document": "09115751031",
    "street_name": "Rua das Flores",
    "number": "123",
    "complement": "Apt 45",
    "neighborhood": "Centro",
    "city": "Rio de Janeiro",
    "state": "RJ",
    "zip_code": "20040020"
  },
  "cart": [
    {
      "product_hash": "7i6ude8rro",
      "title": "Produto",
      "cover": null,
      "price": 15000,
      "quantity": 1,
      "operation_type": 1,
      "tangible": true
    }
  ],
  "expire_in_days": 1,
  "transaction_origin": "api",
  "tracking": {
    "src": "",
    "utm_source": "",
    "utm_medium": "",
    "utm_campaign": "",
    "utm_term": "",
    "utm_content": ""
  },
  "postback_url": "https://meusite.com/webhook/invictuspay"
}
```

- **amount**: valor total em **centavos** (15000 = R$ 150,00).
- **payment_method**: `"pix"` ou `"billet"` para boleto.

---

## 5. Integrar no seu backend em `/0661/api/`

Se o seu backend já trata `metodo` (ex.: `formas_de_pagamento_disponiveis`, `gerar_boleto`), adicione um caso para **gerar PIX**:

1. Receber no POST um objeto com `metodo: "gerar_pix"` e um campo com o payload (ex.: `payload` ou os mesmos campos do frontend).
2. Validar e montar o payload no formato acima.
3. Chamar a InvictusPay (Node ou PHP como nos exemplos).
4. Devolver a resposta da API em JSON para o frontend (com `qr_code` / `copy_paste` / `transaction_id` no formato que o front já usa).

Exemplo de resposta que o frontend espera (pode normalizar no backend):

- `success: true` ou presença de dados de pagamento
- `data.transaction_id` ou `transaction_id`
- `data.qr_code` ou `data.copy_paste` (ou `qr_code` / `copy_paste` no primeiro nível)

Assim o frontend pode chamar `request(null, true, { metodo: 'gerar_pix', ... })` e você mantém o token apenas no servidor.

---

## 6. Token

Guarde o token em variável de ambiente no servidor (ex.: `INVICTUSPAY_TOKEN`), nunca no frontend. Nos exemplos acima ele está fixo só para referência; no código real use `process.env.INVICTUSPAY_TOKEN` (Node) ou `getenv('INVICTUSPAY_TOKEN')` (PHP).
