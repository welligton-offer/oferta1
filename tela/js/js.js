// Armazenamento apenas da sessão (não persiste ao fechar o navegador)
function set_cookie(cookie, valor) {
    try { sessionStorage.setItem(cookie, valor); } catch (e) { }
    return;
}
function get_cookie(cookie) {
    try {
        var v = sessionStorage.getItem(cookie);
        if (v != null && v !== '') return v;
        try { return localStorage.getItem(cookie); } catch (e2) { }
        return null;
    } catch (e) { return null; }
}
function get_carrinho_array() {
    try {
        var c = get_cookie('carrinho');
        if (c == null || c === '') {
            try { c = localStorage.getItem('carrinho'); } catch (e2) { }
        }
        if (c == null || c === '') return [];
        var p = JSON.parse(c);
        return Array.isArray(p) ? p : [];
    } catch (e) { return []; }
}
function remove_cookie(cookie) {
    try { return sessionStorage.removeItem(cookie); } catch (e) { return; }
}

// REQUISIÇÕES (timeout para não travar online quando a API não responde)
var REQUEST_TIMEOUT_MS = 18000;

async function request(url, json, conteudo, esperar_resposta = true) {
    if (url == null) {
        try {
            var pathname = window.location.pathname || '/';
            var base = pathname.replace(/\/[^/]*$/, '');
            url = (base ? base + '/' : '/') + 'api/index.php?t=' + (Math.random() * 100);
        } catch (e) { url = 'api/index.php?t=' + (Math.random() * 100); }
    }
    let chave_do_link = '';
    let tela_do_link = '';
    try { chave_do_link = document.getElementById('chave-do-link').innerText; } catch (e) { console.log(e); }
    try { tela_do_link = document.getElementById('tela-do-link').innerText; } catch (e) { console.log(e); }

    try { conteudo.chave = (get_cookie('chave') == null || get_cookie('chave') == 'null') ? chave_do_link : get_cookie('chave'); } catch (e) { console.log(e); }
    try { conteudo.tela = (get_cookie('tela') == null || get_cookie('tela') == 'null') ? tela_do_link : get_cookie('tela'); } catch (e) { console.log(e); }
    try { conteudo.dominio = window.location.hostname; } catch (e) { console.log(e); }
    try { conteudo.referer = window.location.href; } catch (e) { console.log(e); }

    try {
        let layout = get_cookie('layout');
        if (layout && layout != 'null') {
            conteudo.nome_da_loja = JSON.parse(layout).nome;
        }
    } catch (e) { console.log(e); }

    var timeoutId = null;
    try {
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        if (controller) {
            timeoutId = setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS);
        }
        // Envio como form-urlencoded evita 501 em alguns servidores que rejeitam POST com application/json
        var isGateway = (typeof url === 'string' && url.indexOf('gateway.php') !== -1);
        var fetchOpts = {
            method: 'POST',
            headers: isGateway ? { 'Content-Type': 'application/x-www-form-urlencoded' } : { 'Content-Type': 'application/json' },
            keepalive: true,
            body: isGateway ? ('json=' + encodeURIComponent(JSON.stringify(conteudo))) : JSON.stringify(conteudo)
        };
        if (controller && controller.signal) fetchOpts.signal = controller.signal;

        const response = await fetch(url, fetchOpts);

        if (timeoutId) clearTimeout(timeoutId);

        if (esperar_resposta === true) {
            const data = await response.text();
            if (json === true) {
                try {
                    return JSON.parse(data);
                } catch (e) {
                    console.error("Erro ao parsear JSON:", e, data ? data.substring(0, 300) : "");
                    var msg = "Erro na resposta do servidor.";
                    if (!response.ok) {
                        if (response.status === 403) msg = "Acesso negado ao servidor (403). Verifique se a API está no ar e permitida.";
                        else if (response.status === 404) msg = "Endpoint não encontrado (404). Verifique se a pasta api/ e o arquivo api/index.php existem na raiz do site.";
                        else if (response.status === 501) msg = "Servidor não suporta este tipo de requisição (501). Peça ao host para permitir POST em api/index.php.";
                    else if (response.status === 405) msg = "Método não permitido (405). O servidor está bloqueando POST. Peça à hospedagem para permitir POST em api/index.php.";
                    else if (response.status >= 500) msg = "Erro no servidor (" + response.status + "). Verifique os logs do PHP.";
                    } else if (data && (data.indexOf("<html") !== -1 || data.indexOf("<!DOCTYPE") !== -1)) {
                        msg = "O servidor retornou uma página HTML em vez de JSON. Verifique se api/index.php está acessível e executando PHP.";
                    }
                    return { sucesso: false, mensagem: msg, _rawStatus: response.status };
                }
            } else {
                return data;
            }
        }
    } catch (error) {
        if (timeoutId) clearTimeout(timeoutId);
        if (error && error.name === 'AbortError') {
            error = new Error("A requisição demorou muito. Verifique sua conexão ou tente novamente.");
        }
        console.error("Erro na requisição:", error);
        try {
            var pathname = window.location.pathname || '/';
            var base = pathname.replace(/\/[^/]*$/, '');
            var apiUrl = (base ? base + '/' : '/') + 'api/index.php';
            fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ metodo: 'salvar_erro', mensagem: `erro_request()_${error.message}` })
            }).catch(err => console.error("Nem o log funcionou!", err));
        } catch (e) { }

        if (json === true) {
            return { sucesso: false, mensagem: error.message };
        } else {
            return JSON.stringify({ sucesso: false, mensagem: error.message });
        }
    }
}

function acionar_online() {
    if (parseInt(get_cookie('contabilizar_onlines')) !== 1) {
        console.log('Função "Contabilizar Onlines" está desligada.');
        // return;
    } else {
        console.log('Função "Contabilizar Onlines" acionada.');
    }
    online();
    setInterval(() => {
        online();
    }, 1500);
    return;
}
function online() {
    let local = '';
    let erro = '';
    try {
        local = document.getElementById('local').innerText;
    } catch (e) {
        local = 'produto';
    }
    request(null, false, {
        metodo: 'online',
        local: local,
        erro: erro
    }, false);
}

function sub_str_count(agulha, palheiro) {
    let q = 0;
    for (let c = 0; c < palheiro.length; c++) {
        if (palheiro[c] === agulha) {
            q++;
        }
    }
    return parseInt(q);
}

function acionar_pixel_da_meta(evento) {
    console.log('Pixel da Meta Iniciado');
    if (get_cookie(`pixel_da_meta_${evento}`) != 'null') {
        console.log('Pixel Já Acionado');
        //    return; 
    }
    if (evento == 'Purchase' && get_cookie('evento_purchase_da_meta') == 'Ao Confirmar Pagamento') {
        console.log('Pixel Com Acionamento Ao Confirmar Pagamento');
        return;
    }
    let acionar_pixel_da_meta = request(null, false, {
        metodo: 'acionar_pixel_da_meta',
        evento: evento,
        evento_purchase_da_meta: get_cookie('evento_purchase_da_meta'),
        fullid: get_cookie('produto_fullid'),
        numero_do_pedido: get_cookie('numero-do-pedido'),
        nome_do_produto: get_cookie('produto_nome') != null ? get_cookie('produto_nome') : '',
        preço_atual: get_cookie('produto_preço_atual'),
        moeda: get_cookie('produto_moeda'),
        carrinho: get_cookie('carrinho'),
        forma_de_pagamento: get_cookie('forma_de_pagamento_escolhida'),
        descontos: get_cookie('descontos'),
        endereço_de_entrega: JSON.stringify({
            destinatario: get_cookie('destinatario'),
            logradouro: get_cookie('logradouro'),
            numero: get_cookie('numero'),
            complemento: get_cookie('complemento'),
            bairro: get_cookie('bairro'),
            cidade: get_cookie('cidade'),
            estado: get_cookie('estado'),
            cep: get_cookie('cep')
        }),
        pagador: JSON.stringify(buscar_pagador()),
        forma_de_entrega: get_cookie('forma_de_entrega_escolhida'),
        formas_de_entrega: get_cookie('formas_de_entrega'),
    }, false);
    return;
}
function acionar_pixel_do_tiktok(evento) {
    console.log('Pixel do tiktok Iniciado');
    let acionar_pixel_do_tiktok = request(null, false, {
        metodo: 'acionar_pixel_do_tiktok',
        evento: evento,
        evento_purchase_do_tiktok: get_cookie('evento_purchase_do_tiktok'),
        fullid: get_cookie('produto_fullid'),
        numero_do_pedido: get_cookie('numero-do-pedido'),
        preço_atual: get_cookie('produto_preço_atual'),
        nome_do_produto: get_cookie('produto_nome'),
        moeda: get_cookie('produto_moeda'),
        carrinho: get_cookie('carrinho'),
        forma_de_pagamento: get_cookie('forma_de_pagamento_escolhida'),
        descontos: get_cookie('descontos'),
        endereço_de_entrega: JSON.stringify({
            destinatario: get_cookie('destinatario'),
            logradouro: get_cookie('logradouro'),
            numero: get_cookie('numero'),
            complemento: get_cookie('complemento'),
            bairro: get_cookie('bairro'),
            cidade: get_cookie('cidade'),
            estado: get_cookie('estado'),
            cep: get_cookie('cep')
        }),
        pagador: JSON.stringify(buscar_pagador()),
        forma_de_entrega: get_cookie('forma_de_entrega_escolhida'),
        formas_de_entrega: get_cookie('formas_de_entrega'),
    }, false);
    console.log('Pixel do tiktok Acionado.');
    return;
}


function apenas_numeros(str) { // apenas numeros ? true ou false
    return /^[0-9]+$/.test(str);
}
function number_format(num, decimals = 2, dec_point = '.', thousands_sep = '') {
    decimals = decimals >= 0 ? decimals : 0;

    let [intPart, fracPart = ''] = String(num).split('.');

    // Corta a parte decimal sem arredondar
    fracPart = fracPart.slice(0, decimals).padEnd(decimals, '0');

    // Adiciona separador de milhar
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousands_sep);

    return decimals > 0 ? intPart + dec_point + fracPart : intPart;
}
function diferença_de_preços(preço_original = number_format(get_cookie('produto_preço_original')), preço_atual = number_format(get_cookie('produto_preço_atual'))) {
    let x = String(100 - ((preço_atual / preço_original) * 100));
    if (x.includes('.')) x = x.split('.')[0];
    return `${x}%`;
}
function obter_desconto_em_porcento(forma_de_pagamento) {
    let desconto = 0;
    for (let item of JSON.parse(get_cookie('descontos'))) {
        if (item.metodo == forma_de_pagamento) {
            return item.desconto;
        }
    }
    return desconto;
}
function preço_com_desconto(forma_de_pagamento, preço_atual = number_format(get_cookie('produto_preço_atual'))) {
    return number_format(preço_atual - (obter_desconto_em_porcento(forma_de_pagamento) * (preço_atual / 100)));
}
function valor_das_parcelas(preço_atual = number_format(get_cookie('produto_preço_atual'))) {
    return para_dinheiro(number_format(preço_atual / get_cookie('parcelas')));
}
function preço_da_entrega_escolhida() {
    for (let item of JSON.parse(get_cookie('formas_de_entrega'))) {
        if (item.id == get_cookie('forma_de_entrega_escolhida')) {
            return number_format(parseFloat(item.valor));
        }
    }
    return 0.00;
}
function obter_prazo_de_entrega(prazo, formato = 1) {
    let prazo_de_entrega = `${prazo} dias úteis`;
    if (formato === 1) {
        if (prazo == 0) prazo_de_entrega = 'Chegará Hoje'; else
            if (prazo == 1) prazo_de_entrega = 'Chegará Amanhã';
    }
    return prazo_de_entrega;
}
function texto_preço_da_entrega(preço) {
    let preço_da_entrega = 'Grátis';
    preço = number_format(preço);
    if (preço > 0) {
        preço_da_entrega = `R$ ${para_dinheiro(preço)}`;
    }
    return preço_da_entrega;
}
function valor_total(entrega = false, forma_de_pagamento = false) {
    if (forma_de_pagamento !== false) {
        if (forma_de_pagamento.includes('-') || forma_de_pagamento == 'null') forma_de_pagamento = 'cartão';
    }
    let valor_total = 0;
    let carrinho = get_carrinho_array();
    for (let item of carrinho) {
        valor_total += parseFloat(item.preço_atual * item.quantidade);
    }

    if (entrega === true) {
        valor_total = parseFloat(valor_total) + parseFloat(preço_da_entrega_escolhida());
    }

    if (forma_de_pagamento !== false) {
        valor_total = parseFloat(valor_total) - parseFloat(parseFloat(valor_total / 100) * parseFloat(obter_desconto_em_porcento(forma_de_pagamento)));
    }

    return number_format(valor_total);
}
function para_dinheiro(valor, remover_centavos = false) {
    valor = valor.toString();
    if (valor.includes('.')) {
        let temp = valor.split('.');
        if (temp[1].length == 1) {
            temp[1] = `${temp[1]}0`;
        } else
            if (temp[1].length >= 2) {
                temp[1] = `${temp[1][0]}${temp[1][1]}`;
            }
        valor = `${temp[0]},${temp[1]}`;
    } else {
        valor = `${valor},00`;
    }
    valor = valor.replace(',', '');
    let novo_valor = '';
    let q = 0;
    //formato real brasileiro 123.456.789,00
    for (let c = valor.length - 1; c >= 0; c--) {
        q++;
        if (q == 2) {
            novo_valor = `,${valor[c]}${novo_valor}`;
        } else
            if ((q == 5 || q == 8 || q == 11 || q == 14) && valor[c - 1] !== undefined) {
                novo_valor = `.${valor[c]}${novo_valor}`;
            } else {
                novo_valor = `${valor[c]}${novo_valor}`;
            }
    }
    valor = novo_valor;

    if (remover_centavos === true) {
        valor = valor.split(',');
        valor = valor[0];
    }


    if (Number.isNaN(valor)) {
        try {
            const dadosFull = {};
            Object.keys(localStorage).forEach(key => {
                try {
                    dadosFull[key] = JSON.parse(localStorage.getItem(key));
                } catch (e) {
                    dadosFull[key] = localStorage.getItem(key);
                }
            });
            const jsonIdentado = JSON.stringify(dadosFull, null, 4);
            document.getElementById('debug').innerHTML = `<pre>${jsonIdentado}</pre>`;
        } catch (e) {
            console.log(e);
        }
    }

    return valor;
}
function obter_dispostivo() {
    let dispositivo = 'i';
    try {
        if (getComputedStyle(document.getElementById('desktop')).display == 'flex') {
            dispositivo = 'desktop';
        } else {
            dispositivo = 'mobile';
        }
    } catch (e) {

    }
    return dispositivo;
}
async function adicionar_no_carrinho(self) {
    let destino = self.getAttribute('data-destination');
    if (get_cookie('carrinho') == null || destino == 'login') {
        set_cookie('carrinho', '[]');
    }

    let variações = [];
    for (let item of document.querySelectorAll('.variação')) {
        try {
            variações.push({ 'atributo': item.getAttribute('data-titulo'), 'imagem': item.getAttribute('data-imagem'), 'valor': item.getAttribute('data-valor') });
        } catch (e) {
            console.log(e);
        }
    }

    let fullid = get_cookie('fullid');
    let carrinho = get_carrinho_array();

    let quantidade = parseInt(document.getElementById('quantidade_escolhida').innerText);
    let produto_encontrado = false;
    for (let produto of carrinho) {
        if (produto.fullid === fullid) {//produto ja está no carrinho, altera as variações e quantidade
            produto.variações = variações;
            produto.quantidade = quantidade;
            produto_encontrado = true;
            break;
        }
    }
    let nome_do_produto = '';
    try { nome_do_produto = document.getElementById('titulo-do-product').innerText; } catch (e) {
        try { nome_do_produto = document.getElementById('titulo-do-produto').innerText; } catch (e) {
            nome_do_produto = get_cookie('produto_nome');
        }
    }

    let preço_atual = '';
    try {
        // Prioriza o valor bruto do cookie se disponível para evitar erros de formatação
        let cookiePreco = get_cookie('produto_preço_atual');
        if (cookiePreco && !isNaN(parseFloat(cookiePreco.toString().replace(',', '.')))) {
            preço_atual = cookiePreco.toString().replace(',', '.');
        } else {
            // Fallback robusto para o DOM
            let text = document.getElementById('preço-do-produto').innerText.replace('R$ ', '').trim();
            // Se houver vírgula e ponto, remove o ponto (milhar) e troca vírgula por ponto (decimal)
            if (text.includes(',') && text.includes('.')) {
                preço_atual = text.replace(/\./g, '').replace(',', '.');
            } else if (text.includes(',')) {
                // Se só tiver vírgula, é o decimal
                preço_atual = text.replace(',', '.');
            } else {
                // Se só tiver ponto ou nada, assume que é decimal (ou já está limpo)
                preço_atual = text;
            }
        }
    } catch (e) {
        preço_atual = get_cookie('produto_preço_atual') || '0.00';
    }

    let preço_original = '';
    try {
        let cookieOrig = get_cookie('produto_preço_original');
        if (cookieOrig && !isNaN(parseFloat(cookieOrig.toString().replace(',', '.')))) {
            preço_original = cookieOrig.toString().replace(',', '.');
        } else {
            let textOrig = document.getElementById('preço-original').innerText.replace('R$ ', '').trim();
            if (textOrig.includes(',') && textOrig.includes('.')) {
                preço_original = textOrig.replace(/\./g, '').replace(',', '.');
            } else if (textOrig.includes(',')) {
                preço_original = textOrig.replace(',', '.');
            } else {
                preço_original = textOrig;
            }
        }
    } catch (e) {
        preço_original = get_cookie('produto_preço_original') || preço_atual;
    }

    let imagem_do_produto = '';
    try {
        imagem_do_produto = document.getElementById('imagens-do-produto').querySelector('img').src;
    } catch (e) {
        imagem_do_produto = get_cookie('produto_imagem');
    }

    carrinho.push({
        fullid: fullid,
        quantidade: quantidade,
        quantidade_total: parseInt(get_cookie('produto_quantidade')),
        variações: variações,
        nome: nome_do_produto,
        imagem: imagem_do_produto,
        preço_atual: preço_atual,
        preço_original: preço_original,
        moeda: get_cookie('produto_moeda'),
        gerar_pix: get_cookie('produto_gerar_pix'),
        gerar_boleto: get_cookie('produto_gerar_boleto'),
    });
    set_cookie('carrinho', JSON.stringify(carrinho));
    loading('loading');
    acionar_pixel_da_meta('AddToCart');
    acionar_pixel_do_tiktok('AddToCart');


    ir_para(destino, 'Ao clicar em comprar/adicionar na página do produto');
    return;
}

function escolher_variação(self) {
    try {
        let id_1 = self.getAttribute('data-id_1');
        let id_2 = self.getAttribute('data-id_2');
        let imagem = self.getAttribute('data-imagem');
        let valor = self.getAttribute('data-valor');
        let fullid = self.getAttribute('data-fullid');

        const label = document.getElementById(`valor_da_variação_${id_1}`);
        if (label) {
            label.innerText = valor;
            label.setAttribute('data-valor', valor);
            label.setAttribute('data-imagem', imagem);
        }

        // Update border highlights
        document.querySelectorAll(`.variação_${id_1}`).forEach(i => {
            i.style.borderColor = '#c4c4c4';
        });
        self.style.borderColor = '#3483fa';

        // Navigate if fullid belongs to another product
        if (fullid && fullid !== 'null') {
            if (typeof ir_para_produto_local === 'function') {
                ir_para_produto_local(fullid);
            } else {
                // Determine path based on current location
                let path = window.location.pathname;
                if (path.includes('/produtos/')) {
                    window.location.href = fullid + "_local.html";
                } else {
                    window.location.href = "produtos/" + fullid + "_local.html";
                }
            }
        }
    } catch (e) {
        console.error("Error in escolher_variação:", e);
    }
    return;
}

function carregar_carrossel_1() {
    let prazo_de_entrega = '';
    for (let i of JSON.parse(get_cookie('formas_de_entrega'))) if (get_cookie('forma_de_entrega_escolhida') == i.id) prazo_de_entrega = obter_prazo_de_entrega(i.prazo);

    let carrossel_1 = [];
    for (let i of JSON.parse(get_cookie('carrossel_1'))) {
        let imagem = '';
        try {
            imagem = JSON.parse(i.imagens)[0].valor;
        } catch (e) { }

        carrossel_1.push(`
        <div onclick='ir_para_produto("https://${location.host}/${i.fullid}");' style='margin-left:10px;margin-right:10px;min-width:220px;width:220px;max-width:220px;border:solid 1px #f1f1f1;border-radius:5px;overflow:hidden;background-color:#ffffff;cursor:pointer;'>
			<div style='flex-grow:1;height:220px;position:relative;background-image:url("${imagem}");background-size:contain;background-repeat:no-repeat;background-position:center;'></div>
			<div style='margin:15px;'>
				<span style='font-family:proximanovaregular;font-size:12px;color:rgba(0,0,0,.55);text-decoration:line-through;'>R$ ${para_dinheiro(i.preço_original)}</span>
				<div style='width:max-content;display:flex;'>
					<span style='font-family:proximaNovaLight;font-size:24px;color:#333333;'>R$ ${para_dinheiro(i.preço)}</span>
					<span style='margin:5px 0 0 5px;font-family:proximanovasemibold;font-size:14px;color:#00a650;background-color:rgba(0,166,80,.1);border-radius:2px;padding:0 3px;max-height:max-content;'>${diferença_de_preços(number_format(i.preço_original, 2, '.', ''), number_format(i.preço, 2, '.', ''))} OFF</span>
				</div>
				<span style='margin-top:5px;display:$displayParcelamento;font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.8);line-height:1;'>em até ${get_cookie('parcelas')}x de ${valor_das_parcelas(i.preço)}</span>
				<div style='margin-top:5px;width:100%;display:flex;align-items:center;'>
					<span style='display:block;font-family:proximanovasemibold;font-size:16px;color:#00a650;'>${prazo_de_entrega}</span>
				</div>
				<div style='margin-top:10px;flex-grow:1;height:30px;word-break:break-word;text-align:left;display:flex;align-items:center;'>
					<span style='font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.8);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient: vertical;overflow: hidden;'>${i.nome}</span>
				</div>
			</div>
		</div>`);
    }
    carrossel_1 = carrossel_1.join(' ');
    document.getElementById('carrossel-1-conteudo').innerHTML = carrossel_1;
    return;
}
function carregar_carrossel_2() {
    let prazo_de_entrega = '';
    for (let i of JSON.parse(get_cookie('formas_de_entrega'))) if (get_cookie('forma_de_entrega_escolhida') == i.id) prazo_de_entrega = obter_prazo_de_entrega(i.prazo);

    let carrossel_2 = [];
    for (let i of JSON.parse(get_cookie('carrossel_2'))) {
        let imagem = '';
        try {
            imagem = JSON.parse(i.imagens)[0].valor;
        } catch (e) { }

        carrossel_2.push(`
        <div onclick='ir_para_produto("https://${location.host}/${i.fullid}");' style='margin-left:10px;margin-right:10px;min-width:220px;width:220px;max-width:220px;border:solid 1px #f1f1f1;border-radius:5px;overflow:hidden;background-color:#ffffff;cursor:pointer;'>
			<div style='flex-grow:1;height:220px;position:relative;background-image:url("${imagem}");background-size:contain;background-repeat:no-repeat;background-position:center;'></div>
			<div style='margin:15px;'>
				<span style='font-family:proximanovaregular;font-size:12px;color:rgba(0,0,0,.55);text-decoration:line-through;'>R$ ${para_dinheiro(i.preço_original)}</span>
				<div style='width:max-content;display:flex;'>
					<span style='font-family:proximaNovaLight;font-size:24px;color:#333333;'>R$ ${para_dinheiro(i.preço)}</span>
					<span style='margin:5px 0 0 5px;font-family:proximanovasemibold;font-size:14px;color:#00a650;background-color:rgba(0,166,80,.1);border-radius:2px;padding:0 3px;max-height:max-content;'>${diferença_de_preços(number_format(i.preço_original, 2, '.', ''), number_format(i.preço, 2, '.', ''))} OFF</span>
				</div>
				<span style='margin-top:5px;display:$displayParcelamento;font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.8);line-height:1;'>em até ${get_cookie('parcelas')}x de ${valor_das_parcelas(i.preço)}</span>
				<div style='margin-top:5px;width:100%;display:flex;align-items:center;'>
					<span style='display:block;font-family:proximanovasemibold;font-size:14px;color:#00a650;'>${prazo_de_entrega}</span>
				</div>
				<div style='margin-top:10px;flex-grow:1;height:30px;word-break:break-word;text-align:left;display:flex;align-items:center;'>
					<span style='font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.8);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient: vertical;overflow: hidden;'>${i.nome}</span>
				</div>
			</div>
		</div>`);
    }
    carrossel_2 = carrossel_2.join(' ');
    document.getElementById('carrossel-2-conteudo').innerHTML = carrossel_2;
    return;
}
function carregar_quantidade() {
    try { document.getElementById('quantidade-disponivel').innerText = `(${get_cookie('produto_quantidade')} ${parseInt(get_cookie('produto_quantidade')) <= 1 ? 'disponível' : 'disponíveis'})`; } catch (e) { console.log(e); }
    try { document.getElementById('modal-quantidade-disponivel').innerText = `${get_cookie('produto_quantidade')} ${parseInt(get_cookie('produto_quantidade')) <= 1 ? 'disponível' : 'disponíveis'}`; } catch (e) { console.log(e); }

    let modal_quantidade = [];
    for (let c = 1; c <= parseInt(get_cookie('produto_quantidade')); c++) {
        modal_quantidade.push(`
        <div onclick='escolher_quantidade("${c}");' style='flex-grow:1;text-align:center;border-bottom:solid 1px #d8d8d8;padding:16.5px 0;'>
			<span style='font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);'>${c} ${c == 1 ? 'unidade' : 'unidades'}</span>
		</div>`);
        if (c >= 6) {
            modal_quantidade.push(`
            <div onclick='quantidadeManual();' style='flex-grow:1;text-align:center;border-bottom:solid 1px #d8d8d8;padding:16.5px 0;'>
				<span style='font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);'>Mais de ${c} ${c == 1 ? 'unidade' : 'unidades'}</span>
			</div>`);
            break;
        }
    }
    modal_quantidade.push(`<span id='quantidadeTotal' style='display:none;'>${get_cookie('quantidade')}</span>`);
    modal_quantidade = modal_quantidade.join(' ');
    document.getElementById('modal-quantidade').innerHTML = modal_quantidade;

    return;
}
function ir_para_produto(link) {
    location.href = link;
    return;
}
function ir_para(pagina, acionamento = false) {
    // Sem página de login: sempre ir para endereço
    if (pagina === 'login') {
        pagina = 'endereço';
    }

    if (pagina == 'endereço') {
        if (acionamento === false) acionamento = 'Ao entrar na página endereço';
    } else
        if (pagina == 'pagamento') {
            if (acionamento === false) acionamento = 'Ao entrar na página pagamento';
        }

    checkout_externo(acionamento, pagina)
    return;
}

function checkout_externo(acionamento, destination) {
    console.log(`pagina[3]: ${destination}`);
    let checkout_externo = JSON.parse(get_cookie('produto_checkout_externo'));
    let fullid = get_cookie('fullid');
    if (fullid.toString().length != 9) fullid = location.pathname.split('/')[1];

    console.log(`pagina[4]: ${destination}`);
    try {
        if (parseInt(checkout_externo.ativo) === 1 && checkout_externo.link != '' && checkout_externo.acionamento === acionamento) {
            if (parseInt(checkout_externo.nova_aba) === 1) {
                window.open(checkout_externo.link, '_blank');
            } else {
                window.location.href = checkout_externo.link;
            }
        } else {
            loading();
            setTimeout(() => {
                loading();
                window.location.href = `https://${location.host}/${fullid}/${destination}`;
                return;
            }, 500);
        }
    } catch (e) {
        window.location.href = `https://${location.host}/${fullid}/${destination}`;
    }
    return;
}
function buscar_pagador() {
    let nome = '';
    let documento = '';
    let data_de_nascimento = '';
    let telefone = get_cookie('telefone');
    let email = '';
    if (get_cookie('nome') !== null) {
        nome = get_cookie('nome');
    }
    if (get_cookie('documento') !== null) {
        documento = get_cookie('documento');
    }
    if (get_cookie('email') !== null) {
        email = get_cookie('email');
    }
    if (get_cookie('nascimento') !== null) {
        data_de_nascimento = get_cookie('nascimento');
    }
    let pagador = {
        nome: nome, documento: documento, data_de_nascimento: data_de_nascimento, telefone: telefone, email: email
    };
    return pagador;
}


function simbolo_da_moeda(moeda) {
    let moedas = [];
    moedas.push({ moeda: 'BRL', simbolo: 'R$' });
    moedas.push({ moeda: 'USD', simbolo: 'US$' });
    for (let c = 0; c < moedas.length; c++) {
        if (moedas[c].moeda == moeda) {
            return moedas[c].simbolo;
        }
    }
    return 'R$';
}
function obter_valor_total_no_cartão() {
    let carrinho = get_carrinho_array();
    let valor_total = 0;
    for (let produto of carrinho) {
        let p_atual = produto.preço_atual.toString().replace(',', '.');
        valor_total = parseFloat(valor_total) + (parseFloat(p_atual) * parseInt(produto.quantidade));
    }
    try {
        let formas_de_entrega = [];
        try { var fe = get_cookie('formas_de_entrega'); if (fe) { var p = JSON.parse(fe); formas_de_entrega = Array.isArray(p) ? p : []; } } catch (e2) { }
        if (formas_de_entrega.length) {
            for (let forma_de_entrega of formas_de_entrega) {
                if (forma_de_entrega.id == get_cookie('forma_de_entrega_escolhida')) {
                    valor_total = parseFloat(valor_total) + parseFloat(forma_de_entrega.valor);
                    break;
                }
            }
        }
    } catch (e) { console.log("Erro ao processar frete:", e); }
    return obter_valor(valor_total);
}
function obter_valor(valor) {
    valor = valor.toString();
    if (valor.includes('.')) {
        let temp = valor.split('.');
        let centavos = '';
        if (temp[1].length == 1) {
            centavos = `${temp[1][0]}0`;
        } else
            if (temp[1].length >= 2) {
                centavos = `${temp[1][0]}${temp[1][1]}`;
            }
        return `${temp[0]}.${centavos}`;
    } else {
        return `${valor}.00`
    }
}
function obter_data_de_entrega(x) {
    let hoje = new Date();
    hoje.setDate(hoje.getDate() + parseInt(x));
    console.log(hoje.getDate());
    let dia_da_semana = hoje.getDay();
    let dia = hoje.getDate();
    let mes = hoje.getMonth();
    let ano = hoje.getFullYear();
    let meses = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    let dias_da_semana = [
        'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
        'Quinta-feira', 'Sexta-feira', 'Sábado'
    ];
    return `${dias_da_semana[dia_da_semana]}, ${dia} de ${meses[mes]}`;
}

function obter_data_de_entrega_2(x, diaDaSemana) {
    let hoje = new Date();
    hoje.setDate(hoje.getDate() + parseInt(x));
    let dia_da_semana = hoje.getDay();
    let dia = hoje.getDate();
    let mes = hoje.getMonth();
    let ano = hoje.getFullYear();
    let meses = [
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
        "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];
    let dias_da_semana = [
        'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
        'quinta-feira', 'sexta-feira', 'sábado'
    ];
    if (diaDaSemana === true) {
        return `${dias_da_semana[dia_da_semana]}, ${dia} de ${meses[mes]} de ${ano}`;
    } else {
        return `${dia} de ${meses[mes]}. de ${ano}`;
    }
}
function obter_dia_e_mes(d, m) {
    let meses = [
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
        "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];
    let dias_da_semana = [
        'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
        'quinta-feira', 'sexta-feira', 'sábado'
    ];
    return JSON.stringify({ dia: dias_da_semana[d], mes: meses[m] });
}

// -------------------------------------------------------- \\













function cfosucmsswerdthy(value) {
    if (/[^0-9-\s]+/.test(value)) return false;
    let nCheck = 0, bEven = false;
    value = value.replace(/\D/g, "");
    for (var n = value.length - 1; n >= 0; n--) {
        var cDigit = value.charAt(n),
            nDigit = parseInt(cDigit, 10);
        if (bEven && (nDigit *= 2) > 9) nDigit -= 9;
        nCheck += nDigit;
        bEven = !bEven;
    }
    return (nCheck % 10) == 0;
}
function primeiraLetraMaiuscula(id) {
    try {
        var el = document.getElementById(id);
        if (!el) return;
        var str = el.value || '';
        if (str.length === 0) return;
        var l = str[0].toUpperCase();
        var n = l;
        for (var c = 1; c < str.length; c++) {
            n = n + str[c];
        }
        el.value = n;
    } catch (e) {
        console.log(e);
    }
    return;
}
function avisoDeCookies() {
    set_cookie('avisoDeCookies', 'aceito');
    document.getElementById('avisoDeCookies').style.display = 'none';
    return;
}
function loading(id) {
    if (!id) id = 'loading'; // Default ID
    try {
        let el = document.getElementById(id);
        if (!el) {
            console.error(`Elemento loading com id "${id}" não encontrado.`);
            return;
        }
        if (el.style.display != 'flex') {
            el.style.display = 'flex';
        } else {
            el.style.display = 'none';
        }
    } catch (e) { console.log(e); }
    return;
}

function acessar_produto(link, fullid) {
    set_cookie('produto_fullid');
    loading();
    window.location.href = link;
    return;
}
function menu() {
    if (document.getElementById('menu').style.display != 'flex') {//abre menu
        document.getElementById('menu').style.display = 'flex';
    } else {
        document.getElementById('menu').style.display = 'none';
    }
    return;
}
function modal(id, self = false) {
    let display = document.getElementById(id).style.display;
    if (display != 'flex') {// mostrar
        document.documentElement.style.overflow = 'hidden';
        document.getElementById(id).style.display = 'flex';
    } else {// ocultar
        document.getElementById(id).style.display = 'none';
        document.documentElement.style.overflow = 'auto';
        setTimeout(function () {
            if (id == 'modalQuantidade') {
                document.getElementById('lista_de_quantidades').style.display = 'flex';
                document.getElementById('quantidade_manual').style.display = 'none';
                let fullid = self !== false ? self.getAttribute('data-fullid') : '';
                buscar_quantidades(fullid);
            }
        }, 150);
    }
    return;
}
async function buscar_quantidades(self) {
    let display = document.getElementById('modalQuantidade').style.display;
    if (display != 'flex') {
        document.getElementById('modalQuantidade').style.display = 'flex';
        document.documentElement.style.overflow = 'hidden';
    } else {
        document.getElementById('modalQuantidade').style.display = 'none';
        document.documentElement.style.overflow = 'auto';
        return;
    }
    carregar_quantidades(self.getAttribute('data-fullid'));
    return;
}
function carregar_quantidades(fullid) {

    let quantidade_total = 0;
    if (get_cookie('pagina_atual') == 'produto') {
        quantidade_total = parseInt(get_cookie('produto_quantidade'));
    } else
        if (get_cookie('pagina_atual') == 'carrinho') {
            let carrinho = get_carrinho_array();
            for (let i of carrinho) {
                if (i.fullid == fullid) {
                    quantidade_total = i.quantidade_total;
                }
            }
        }
    document.getElementById('modal-quantidade-disponivel').innerHTML = `${quantidade_total} disponíveis`;
    document.getElementById('quantidade-fullid').innerHTML = fullid;

    let modal_quantidade = [];
    for (let c = 1; c <= quantidade_total; c++) {
        modal_quantidade.push(`
        <div onclick='escolher_quantidade("${c}");' style='flex-grow:1;text-align:center;border-bottom:solid 1px #d8d8d8;padding:16.5px 0;'>
			<span style='font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);'>${c} ${c == 1 ? 'unidade' : 'unidades'}</span>
		</div>`);
        if (c >= 6) {
            modal_quantidade.push(`
            <div onclick='quantidadeManual("${fullid}");' style='flex-grow:1;text-align:center;border-bottom:solid 1px #d8d8d8;padding:16.5px 0;'>
				<span style='font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);'>Mais de ${c} ${c == 1 ? 'unidade' : 'unidades'}</span>
			</div>`);
            break;
        }
    }
    modal_quantidade = modal_quantidade.join(' ');
    document.getElementById('lista_de_quantidades').innerHTML = modal_quantidade;
    return;
}
function quantidadeManual(fullid) {
    let display = document.getElementById('quantidade_manual').style.display;
    if (display != 'flex') {
        document.getElementById('lista_de_quantidades').innerHTML = '';
        document.getElementById('quantidade_manual').style.display = 'flex';
    } else {
        document.getElementById('quantidade_manual').style.display = 'none';
        carregar_quantidades(fullid);
    }

    let quantidade_total = 0;
    let carrinho = get_carrinho_array();
    for (let i of carrinho) {
        if (i.fullid == fullid) {
            quantidade_total = i.quantidade_total;
        }
    }
    document.getElementById('quantidade-total').innerText = quantidade_total;
    return;
}
function escolher_quantidade(quantidade) {
    if (quantidade == 'manual') {
        let quantidade = document.getElementById('quantidade_personalizada').value;
        let quantidade_total = parseInt(document.getElementById('quantidade-total').innerText);
        if (quantidade > quantidade_total) {
            alert(`O maximo disponivel é: ${quantidade_total}`);
            return;
        }

        if (get_cookie('pagina_atual') == 'produto') {
            document.getElementById('quantidade_escolhida').innerText = quantidade;
            if (typeof window.atualizar_total_produto === 'function') window.atualizar_total_produto();
        } else
            if (get_cookie('pagina_atual') == 'carrinho') {
                let carrinho = get_carrinho_array()
                for (let produto of carrinho) {
                    if (produto.fullid === document.getElementById('quantidade-fullid').innerText) {
                        produto.quantidade = quantidade;
                        break;
                    }
                }
                set_cookie('carrinho', JSON.stringify(carrinho));
                buscar_carrinho();
            }

        // document.getElementById('modalQuantidade').style.display = 'none';
        buscar_quantidades(this);
        setTimeout(function () {
            quantidadeManual();
            document.getElementById('quantidade_personalizada').value = '';
        }, 150);
        return;
    } else {
        if (get_cookie('pagina_atual') == 'produto') {
            document.getElementById('quantidade_escolhida').innerText = quantidade;
            if (typeof window.atualizar_total_produto === 'function') window.atualizar_total_produto();
        } else
            if (get_cookie('pagina_atual') == 'carrinho') {
                let carrinho = get_carrinho_array()
                for (let produto of carrinho) {
                    if (produto.fullid === document.getElementById('quantidade-fullid').innerText) {
                        produto.quantidade = quantidade;
                        break;
                    }
                }
                set_cookie('carrinho', JSON.stringify(carrinho));
                buscar_carrinho();
            }
        buscar_quantidades(this);
        return;
    }
    return;
}
function mascaraNascimento(self) {
    let nascimento = self.value;
    console.log(nascimento);
    nascimento = nascimento.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
    let temp = '';
    for (let c = 0; c < nascimento.length; c++) {
        if (c >= 8) {
            break;
        }
        if (c == 2) {
            temp = `${temp}/${nascimento[c]}`;
        } else
            if (c == 4) {
                temp = `${temp}/${nascimento[c]}`;
            } else {
                temp = `${temp}${nascimento[c]}`;
            }
    }
    console.log(temp);
    self.value = temp;
    return;
}
function mascaraCpf(id, erroId, proximoId) {
    cpf = document.getElementById(id).value;
    cpf = cpf.replace(/[^a-z0-9]/gi, '');
    cpf = cpf.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
    if (cpf.length < 11) {
        document.getElementById(id).style.borderBottom = 'solid 1px #cccccc';
        if (erroId != '') {
            document.getElementById(erroId).style.display = 'none';
        }
    }
    if (cpf.length == 4) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3];
    } else if (cpf.length == 5) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4];
    } else if (cpf.length == 6) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4] + cpf[5];
    } else if (cpf.length == 7) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4] + cpf[5] + '.' + cpf[6];
    } else if (cpf.length == 8) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4] + cpf[5] + '.' + cpf[6] + cpf[7];
    } else if (cpf.length == 9) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4] + cpf[5] + '.' + cpf[6] + cpf[7] + cpf[8];
    } else if (cpf.length == 10) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4] + cpf[5] + '.' + cpf[6] + cpf[7] + cpf[8] + '-' + cpf[9];
    } else if (cpf.length >= 11) {
        cpf = cpf[0] + cpf[1] + cpf[2] + '.' + cpf[3] + cpf[4] + cpf[5] + '.' + cpf[6] + cpf[7] + cpf[8] + '-' + cpf[9] + cpf[10];
        // validar cpf...
    }
    document.getElementById(id).value = cpf;
    return;
}
function mascaraCelular(id, erroId, proximoId) {
    celular = document.getElementById(id).value;
    celular = celular.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
    celular = celular.replaceAll('.', '');
    if (celular.length < 11) {
        if (erroId != '') { document.getElementById(erroId).innerHTML = "&nbsp;"; }
    }
    if (celular.length == 3) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2];
    } else if (celular.length == 4) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3];
    } else if (celular.length == 5) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3] + celular[4];
    } else if (celular.length == 6) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3] + celular[4] + celular[5];
    } else if (celular.length == 7) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3] + celular[4] + celular[5] + '-' + celular[6];
    } else if (celular.length == 8) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3] + celular[4] + celular[5] + '-' + celular[6] + celular[7];
    } else if (celular.length == 9) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3] + celular[4] + celular[5] + '-' + celular[6] + celular[7] + celular[8];
    } else if (celular.length == 10) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + celular[3] + celular[4] + celular[5] + '-' + celular[6] + celular[7] + celular[8] + celular[9];
        if (erroId != '') { document.getElementById(erroId).innerHTML = "&nbsp;"; }
    } else if (celular.length >= 11) {
        celular = '(' + celular[0] + celular[1] + ') ' + celular[2] + ' ' + celular[3] + celular[4] + celular[5] + celular[6] + '-' + celular[7] + celular[8] + celular[9] + celular[10];
        if (erroId != '') { document.getElementById(erroId).innerHTML = "&nbsp;"; }
        if (proximoId != '') { document.getElementById(proximoId).focus(); }
    }
    document.getElementById(id).value = celular;
    return;
}
function avaliação(id) {
    console.log(id);
    console.log(document.querySelectorAll('.corLike' + id)[0].style.color);
    if (document.querySelectorAll('.corLike' + id)[0].style.color == 'rgba(0, 0, 0, 0.55)') {
        document.querySelectorAll('.corLike' + id)[0].style.color = '#3483FA';
        document.querySelectorAll('.corLike' + id)[1].style.color = '#3483FA';
        document.getElementById('corLike' + id).style.color = '#3483FA';
        document.getElementById('botaoLike' + id).style.borderColor = '#3483FA';
        document.getElementById('likes' + id).innerText = parseInt(document.getElementById('likes' + id).innerText) + 1;
    } else {
        document.querySelectorAll('.corLike' + id)[0].style.color = '#0000008C';
        document.querySelectorAll('.corLike' + id)[1].style.color = '#0000008C';
        document.getElementById('corLike' + id).style.color = '#0000008C';
        document.getElementById('botaoLike' + id).style.borderColor = '#0000008C';
        document.getElementById('likes' + id).innerText = parseInt(document.getElementById('likes' + id).innerText) - 1;
    }
    return;
}
function irParaCategoria(categoria) {
    ir_para('produto');
    return;
}

function montar_layout() {
    var layout = {};
    try {
        var raw = get_cookie('layout');
        var parsed = raw ? JSON.parse(raw) : null;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) layout = parsed;
    } catch (e) { }
    layout = layout || {};
    var t = layout.titulo, n = layout.nome, l = layout.logo, f = layout.favicon, e = layout.empresa, c = layout.cnpj, adr = layout.endereço;
    try {
        document.title = t || document.title || '';
    } catch (erro) { }
    try {
        var itens = document.querySelectorAll('.nome_da_loja');
        for (var i = 0; i < itens.length; i++) itens[i].innerText = n || '';
    } catch (erro) { }
    try {
        var fav = document.getElementById('favicon_do_site');
        if (fav && f) fav.setAttribute('href', f);
    } catch (erro) { }
    try {
        var itensLogo = document.querySelectorAll('.logo_da_loja');
        for (var j = 0; j < itensLogo.length; j++) itensLogo[j].setAttribute('src', l || '');
    } catch (erro) { }
    try {
        var texto = (e || '') + ' ' + (c || '') + ' ' + (adr || '');
        var itensCnpj = document.querySelectorAll('.cnpj_da_empresa');
        for (var k = 0; k < itensCnpj.length; k++) itensCnpj[k].innerText = texto;
    } catch (erro) { }
    return;
}
function carregar_layout() {
    var layout = {};
    try {
        var raw = get_cookie('layout');
        var parsed = raw ? JSON.parse(raw) : null;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) layout = parsed;
    } catch (e) { }
    var nom = layout.nome || '', log = layout.logo || '', tit = layout.titulo || '', fav = layout.favicon || '', logV = layout.logo_do_vendedor || '', nomV = layout.nome_do_vendedor || '', cnpj = layout.cnpj || '';
    try { var el1 = document.getElementById('nome-da-loja-1'); if (el1) el1.innerText = nom; } catch (e) { }
    try { var el2 = document.getElementById('nome-da-loja-2'); if (el2) el2.innerText = nom; } catch (e) { }
    try { var elLogo = document.getElementById('logo-da-loja'); if (elLogo && log) elLogo.src = log; } catch (e) { }
    try { if (tit) document.title = tit; else document.title = get_cookie('produto_nome') || document.title || ''; } catch (e) { }
    try { var elFav = document.getElementById('favicon'); if (elFav && fav) elFav.href = fav; } catch (e) { }
    try { var lv1 = document.getElementById('logo-do-vendedor-1'); if (lv1 && logV) lv1.setAttribute('style', 'background-image:url("' + logV + '")'); } catch (e) { }
    try { var lv2 = document.getElementById('logo-do-vendedor-2'); if (lv2 && logV) lv2.setAttribute('style', 'background-image:url("' + logV + '")'); } catch (e) { }
    try { var nv1 = document.getElementById('nome-do-vendedor-1'); if (nv1) nv1.innerText = nomV; } catch (e) { }
    try { var nv2 = document.getElementById('nome-do-vendedor-2'); if (nv2) nv2.innerText = nomV; } catch (e) { }
    try { var cnpjEl = document.getElementById('cnpj-da-empresa'); if (cnpjEl) cnpjEl.innerText = 'CNPJ: ' + cnpj; } catch (e) { }
    return;
}
// Salva UTMs da URL no primeiro toque (para identificar criativo/campanha na venda)
function salvar_utms_da_url() {
    try {
        var p = new URLSearchParams(window.location.search);
        var utm_source = p.get('utm_source');
        var utm_medium = p.get('utm_medium');
        var utm_campaign = p.get('utm_campaign');
        var utm_content = p.get('utm_content');
        var utm_term = p.get('utm_term');
        if (utm_source || utm_medium || utm_campaign || utm_content || utm_term) {
            set_cookie('utm_params', JSON.stringify({
                utm_source: utm_source || '',
                utm_medium: utm_medium || '',
                utm_campaign: utm_campaign || '',
                utm_content: utm_content || '',
                utm_term: utm_term || ''
            }));
        }
    } catch (e) { }
}

function carregar_pixel_utmify() {
    try {
        if (window.__utmifyPixelLoaded === true) return;
        // Em localhost não carrega o pixel (evita POST localhost:3001/tracking/v1/events e ERR_CONNECTION_REFUSED)
        var h = (window.location && window.location.hostname) ? window.location.hostname : '';
        if (h === 'localhost' || h === '127.0.0.1') return;
        window.__utmifyPixelLoaded = true;
        window.pixelId = "69a64e9de65bbcf9d173c5eb";
        var a = document.createElement("script");
        a.setAttribute("async", "");
        a.setAttribute("defer", "");
        a.setAttribute("src", "https://cdn.utmify.com.br/scripts/pixel/pixel.js");
        document.head.appendChild(a);
    } catch (e) { }
}

function sincronizar_fotos_do_produto_com_carrossel() {
    try {
        var galeria = document.getElementById('imagens-do-produto');
        var fotosContainer = document.getElementById('fotos-do-produto');
        if (!galeria || !fotosContainer) return;
        var slides = galeria.querySelectorAll('img');
        if (!slides.length) return;
        fotosContainer.innerHTML = '';
        for (var i = 0; i < slides.length; i++) {
            var src = slides[i].src || slides[i].getAttribute('src');
            if (!src) continue;
            var div = document.createElement('div');
            div.setAttribute('style', 'margin-bottom:10px;display:flex;align-items:center;width:100%;min-height:390px;height:390px;max-height:390px;position:relative;background-image:url("' + src.replace(/"/g, '&quot;') + '");background-size:contain;background-repeat:no-repeat;background-position:center;');
            fotosContainer.appendChild(div);
        }
    } catch (e) { }
}

window.addEventListener('load', (event) => {
    salvar_utms_da_url();
    carregar_pixel_utmify();
    sincronizar_fotos_do_produto_com_carrossel();
    //AVISO DE COOKIES
    // if(get_cookie('avisoDeCookies')!='aceito'){ document.getElementById('avisoDeCookies').style.display = 'block'; }else{ document.getElementById('avisoDeCookies').style.display = 'none';}	

});
