# API Backend (PHP)

Endpoint usado pelo frontend: `POST /0661/api/` (ou `/0661/api/index.php`).

## Como rodar

### Opção 1: PHP embutido (teste local)

Na raiz do projeto (invictuspay):

```bash
php -S localhost:8000
```

Acesse: `http://localhost:8000/produtos/ventilador-mondial.html`  
A API ficará em: `http://localhost:8000/0661/api/`

### Opção 2: Apache / Nginx

Coloque o projeto na pasta do servidor (ex.: `htdocs/invictuspay`).  
Garanta que requisições para `/0661/api/` caiam em `0661/api/index.php`.

## Token PIX (InvictusPay)

O token está em `index.php` na função `gerar_pix()`. Para produção, use variável de ambiente:

No PHP, no topo de `index.php`:

```php
define('INVICTUSPAY_TOKEN', getenv('INVICTUSPAY_TOKEN') ?: 'SEU_TOKEN_AQUI');
```

E configure `INVICTUSPAY_TOKEN` no servidor (Apache/Nginx/PHP-FPM).

## Métodos implementados

| Método | Descrição |
|--------|-----------|
| `gerar_pix` | Recebe `payload` e chama a API InvictusPay; retorna QR Code e dados do PIX. |
| `formas_de_pagamento_disponiveis` | Retorna Pix e Boleto habilitados (cartão desabilitado). |
| `atualizar_sessão` | Confirmação de sessão (retorna sucesso). |
| `gerar_boleto` | Stub (retorna indisponível). |
| `buscar_produto` | Stub mínimo para não quebrar a página de produto. |
| Outros | Retornam `sucesso: true` ou mensagem de “não configurado”. |
