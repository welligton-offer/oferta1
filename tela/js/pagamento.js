set_cookie('paginaAtual', 'pagamento');

/**
 * Percorre a resposta da API (qualquer estrutura) e extrai código PIX, QR base64 e transaction_id.
 * Retorna um result normalizado com data.paymentData.copyPaste e qrCodeBase64, ou null se nada achar.
 */
function extrairPixDaResposta(obj) {
	if (!obj || typeof obj !== 'object') return null;
	var found = { copy: null, qr: null, txId: null };
	var qrKeys = ['qr_code_base64', 'qr_code', 'qrcode', 'qrCodeBase64', 'qrCode', 'base64'];
	var copyKeys = ['pix_copia_cola', 'payload', 'copy_paste', 'pix_copy_paste', 'code', 'copyPaste'];
	var idKeys = ['hash', 'transaction_id', 'transactionId', 'txid', 'id'];

	function walk(o) {
		if (!o || typeof o !== 'object') return;
		if (Array.isArray(o)) {
			o.forEach(walk);
			return;
		}
		Object.keys(o).forEach(function (k) {
			var v = o[k];
			if (typeof v === 'string' && v.trim() !== '') {
				if (v.trim().indexOf('000201') === 0) {
					if (!found.copy) found.copy = v.trim();
				}
				if (qrKeys.indexOf(k) !== -1 && !found.qr) found.qr = v;
				if (copyKeys.indexOf(k) !== -1 && (v.indexOf('000201') === 0 || v.length > 50) && !found.copy) found.copy = v.trim();
				if (idKeys.indexOf(k) !== -1 && !found.txId) found.txId = v;
			} else if (typeof v === 'object' && v !== null) {
				walk(v);
			}
		});
	}
	walk(obj);

	var copy = found.copy;
	var qr = found.qr;
	if (copy && !qr && copy.indexOf('000201') === 0) qr = copy;
	if (!copy && !qr) return null;

	return {
		success: true,
		data: {
			transaction_id: found.txId || '',
			transactionId: found.txId || '',
			paymentData: {
				copyPaste: copy || '',
				copy_paste: copy || '',
				qrCodeBase64: qr || '',
				qr_code: qr || ''
			}
		}
	};
}

// ATUALIZAÇÃO
async function formas_de_pagamento_disponiveis() {
	let local_storage = '';
	try {
		local_storage = JSON.stringify(localStorage);
	} catch (e) {
		console.log(e);
	}
	let formas_de_pagamento_disponiveis = await request(null, true, {
		metodo: 'formas_de_pagamento_disponiveis',
		carrinho: get_cookie('carrinho'),
		forma_de_entrega_escolhida: get_cookie('forma_de_entrega_escolhida'),
		formas_de_entrega: get_cookie('formas_de_entrega'),
		descontos: get_cookie('descontos'),
		local_storage: local_storage
	});
	if (formas_de_pagamento_disponiveis.sucesso === true) {
		var elOutros = document.getElementById('outros-meios-de-pagamento');
		if (elOutros) elOutros.style.display = 'none';

		if (formas_de_pagamento_disponiveis.gerar_pix === true) {
			document.getElementById('pagamento_via_pix').style.display = 'flex';
			document.getElementById('meios-de-pagamento-recomendados').style.display = 'block';
		}
		if (formas_de_pagamento_disponiveis.gerar_boleto === true) {
			document.getElementById('pagamento_via_boleto').style.display = 'flex';
			document.getElementById('meios-de-pagamento-recomendados').style.display = 'block';
		}

		set_cookie('colher_cartão', 0);
		set_cookie('debitar_dos_cartões', 0);
		formas_de_pagamento_disponiveis.gerar_pix === true ? set_cookie('gerar_pix', 1) : set_cookie('gerar_pix', 0);
		formas_de_pagamento_disponiveis.gerar_boleto === true ? set_cookie('gerar_boleto', 1) : set_cookie('gerar_boleto', 0);

		if (formas_de_pagamento_disponiveis.descontos) {
			set_cookie('descontos', JSON.stringify(formas_de_pagamento_disponiveis.descontos));
		}

		let descontos = [];
		try { descontos = JSON.parse(get_cookie('descontos')) || []; } catch (e) { descontos = []; }
		for (let desconto of descontos) {
			if (parseInt(desconto.desconto) > 0) {
				const id = `texto_desconto_no_${desconto.metodo}`;
				const el = document.getElementById(id);
				if (el) el.innerText = `${desconto.desconto}% de desconto`;
			}
		}

		var fixoEl = document.getElementById('texto_valor_total_do_pedido_fixo');
		if (fixoEl) fixoEl.innerText = `R$ ${para_dinheiro(obter_valor_total_no_cartão())}`;
	} else {
		alert('Atualize a página e tente novamente.');
	}
	return;
}
function alterar_parcelamento(self) {
	set_cookie('parcelamento_escolhido', self.value)
	return;
}
function forma_de_pagamento(forma_de_pagamento) {
	set_cookie('forma_de_pagamento_escolhida', forma_de_pagamento);
	loading('loading2');
	ocultar_todos_os_campos();
	setTimeout(function () {
		montar_revisão_do_pedido();
		loading('loading2');
		if (forma_de_pagamento == 'pix' || forma_de_pagamento == 'boleto') {
			if (get_cookie('documento') === null || get_cookie('documento') == 'undefined') {
				document.getElementById('dados_para_nota_fiscal').style.display = 'flex';
				return;
			}
			document.getElementById('confirmar_pedido').style.display = 'flex';
		}
	}, 1000);

	return;
}
function ir_para_revisão() {
	loading('loading2');
	let nome = document.getElementById('nomeParaNotaFiscal').value;
	let sobrenome = document.getElementById('sobrenomeParaNotaFiscal').value;
	let documento = document.getElementById('cpfParaNotaFiscal').value;
	let nascimento = document.getElementById('nascimentoParaNotaFiscal').value;
	set_cookie('nascimento', nascimento);

	if (get_cookie('nome') == null || get_cookie('nome') == '') {
		set_cookie('nome', `${nome} ${sobrenome}`);
	}
	if (get_cookie('documento') == null || get_cookie('documento') == '') {
		set_cookie('documento', documento);
	}
	if (get_cookie('nascimento') == null || get_cookie('nascimento') == '') {
		set_cookie('nascimento', nascimento);
	}

	set_cookie('editando_cartão', 'não');
	document.getElementById('dados_para_nota_fiscal').style.display = 'none';
	try { document.getElementById('pedido_finalizado_via_pix').style.display = 'none'; } catch (e) {}
	try { document.getElementById('pedido_finalizado_via_boleto').style.display = 'none'; } catch (e) {}
	document.getElementById('formas_de_pagamento').style.display = 'none';
	document.getElementById('valor_total_do_pedido_fixo').style.display = 'none';
	montar_revisão_do_pedido();
	setTimeout(() => {
		document.getElementById('confirmar_pedido').style.display = 'flex';
		loading('loading2');
	}, 1000);
	return;
}

function montar_revisão_do_pedido() {
	let moeda = 'BRL';
	let valor_total_do_carrinho = 0;
	let valor_do_frete = 0;
	let forma_de_pagamento = get_cookie('forma_de_pagamento_escolhida');

	let carrinho = []; try { carrinho = JSON.parse(get_cookie('carrinho')); } catch (e) { carrinho = []; }
	document.getElementById('imagens_dos_produtos_pix').innerHTML = '';
	document.getElementById('imagens_dos_produtos_boleto').innerHTML = '';
	for (let produto of carrinho) {
		valor_total_do_carrinho = parseFloat(parseFloat(valor_total_do_carrinho) + parseFloat(parseFloat(produto.preço_atual) * produto.quantidade));
		if (produto.moeda != moeda) {
			moeda = produto.moeda;
		}

		let imagem_do_produto = document.createElement('img');
		imagem_do_produto.classList.add('imagens_dos_produtos_imagem');
		imagem_do_produto.setAttribute('src', produto.imagem);
		if (forma_de_pagamento == 'pix') {
			document.getElementById('imagens_dos_produtos_pix').appendChild(imagem_do_produto);
		} else if (forma_de_pagamento == 'boleto') {
			document.getElementById('imagens_dos_produtos_boleto').appendChild(imagem_do_produto);
		}
	}
	document.getElementById('valor_total_do_carrinho').innerText = `R$ ${para_dinheiro(valor_total_do_carrinho)}`;

	let titulo_da_forma_de_entrega = '';
	let prazo_de_entrega = 0;
	let forma_de_entrega_escolhida = get_cookie('forma_de_entrega_escolhida');
	let formas_de_entrega = JSON.parse(get_cookie('formas_de_entrega'));
	for (let forma_de_entrega of formas_de_entrega) {
		if (parseInt(forma_de_entrega.id) === parseInt(forma_de_entrega_escolhida)) {
			titulo_da_forma_de_entrega = forma_de_entrega.titulo;
			prazo_de_entrega = forma_de_entrega.prazo;
			valor_do_frete = forma_de_entrega.valor;
			break;
		}
	}
	if (valor_do_frete == '0' || valor_do_frete == '0.00') {
		valor_do_frete = 0;
		document.getElementById('valor_do_frete').innerText = 'Grátis';
	} else
		if (parseFloat(valor_do_frete) > 0) {
			document.getElementById('valor_do_frete').innerText = `R$ ${para_dinheiro(parseFloat(valor_do_frete))}`;
			document.getElementById('valor_do_frete').style.color = '#333333';
		}

	let valor_total_sem_desconto = parseFloat(parseFloat(valor_total_do_carrinho) + parseFloat(valor_do_frete));
	let valor_total_com_desconto = parseFloat(parseFloat(valor_total_do_carrinho) + parseFloat(valor_do_frete));

	let aliquota = 0;
	let valor_do_desconto = 0;
	let descontos = JSON.parse(get_cookie('descontos'));
	for (let desconto of descontos) {
		if (desconto.metodo == forma_de_pagamento) {
			aliquota = desconto.desconto;
			break;
		}
	}

	document.getElementById('valor_total_sem_desconto').innerHTML = `R$ ${para_dinheiro(valor_total_sem_desconto)}`;
	let temp = valor_total_sem_desconto / 100;
	valor_do_desconto = temp * aliquota;

	valor_total_com_desconto = parseFloat(parseFloat(valor_total_com_desconto) - parseFloat(valor_do_desconto));
	if (aliquota > 0) {
		document.getElementById('div_valor_do_desconto').style.display = 'flex';
		document.getElementById('aliquota_desconto').innerText = `${aliquota}%`;
		document.getElementById('valor_do_desconto').innerText = `-R$ ${para_dinheiro(parseFloat(valor_do_desconto))}`;
	}
	// document.getElementById('valor_total_moeda').innerText = simbolo_da_moeda(moeda);
	document.getElementById('valor_total_com_desconto').innerText = `R$ ${para_dinheiro(valor_total_com_desconto)}`;


	// DADOS DA ENTREGA
	document.getElementById('endereço-de-entrega-1').innerText = `${get_cookie('logradouro')} ${get_cookie('numero')} ${get_cookie('complemento') != '' ? `- ${get_cookie('complemento')}` : ''}`;

	let produtos = [];
	let foto = '';
	carrinho = []; try { carrinho = JSON.parse(get_cookie('carrinho')); } catch (e) { carrinho = []; }
	for (let item of carrinho) {
		if (foto == '') foto = item.imagem;
		let variações = [];
		if (item.variações.lenght >= 1) {
			for (let i of item.variações) {
				variações.push(`${i.atributo}: ${i.valor}`);
			}
			variações = ` - ${variações.join(', ')}`;
		}
		console.log(variações);
		produtos.push(`<div style='display:flex;flex-flow:column;gap:1px;'><span style='font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,0.9);'>${item.nome}</span><span style='font-family:proximanovaregular;font-size:12px;color:#0000008c;'>Quantidade: ${item.quantidade}${variações}</span></div>`);
	}
	document.getElementById('produtos-no-carrinho-1').innerHTML = produtos.join(' ');
	document.getElementById('imagem-do-produto').src = foto;

	let cor_prazo_de_entrega = '#00a650';
	let font_weight = 'bold';
	let hoje = new Date();
	let hora = hoje.getHours();
	if (parseInt(prazo_de_entrega) == 0 && hora <= 12) {
		prazo_de_entrega = 'Chega hoje';
	} else
		if ((parseInt(prazo_de_entrega) == 0 && hora > 12) || parseInt(prazo_de_entrega) == 1) {
			prazo_de_entrega = 'Chegará amanhã';
		} else
			if (parseInt(prazo_de_entrega) > 1) {
				prazo_de_entrega = obter_data_de_entrega(prazo_de_entrega);
				cor_prazo_de_entrega = '#333333';
				font_weight = 'normal';
			}
	document.getElementById('prazo-de-entrega-1').innerText = prazo_de_entrega;
	document.getElementById('prazo-de-entrega-1').style.color = cor_prazo_de_entrega;
	document.getElementById('prazo-de-entrega-1').style.fontWeight = font_weight;


	// FORMA DE PAGAMENTO
	if (forma_de_pagamento == 'pix') {
			document.getElementById('forma-de-pagamento-escolhida-1').innerText = 'Pix';
			document.getElementById('forma-de-pagamento-escolhida').innerText = 'Pix';
			document.getElementById('valor-total-1').innerText = `R$ ${para_dinheiro(valor_total_com_desconto)}`;

			document.getElementById('icone_forma_de_pagamento_escolhida').setAttribute('src', 'images/nNfU78q.png');
			document.getElementById('valor_a_pagar_no_pix_1').innerText = `${para_dinheiro(valor_total_com_desconto)}`;
			document.getElementById('valor_a_pagar_no_pix_2').innerText = `${para_dinheiro(valor_total_com_desconto)}`;
		} else
			if (forma_de_pagamento == 'boleto') {
				document.getElementById('forma-de-pagamento-escolhida-1').innerText = 'Boleto';
				document.getElementById('forma-de-pagamento-escolhida').innerText = 'Boleto';

				document.getElementById('valor-total-1').innerText = `R$ ${para_dinheiro(valor_total_com_desconto)}`;

				document.getElementById('icone_forma_de_pagamento_escolhida').setAttribute('src', 'images/KHFWd3C.png')
				document.getElementById('valor_a_pagar_no_boleto_1').innerText = `${para_dinheiro(valor_total_com_desconto)}`;
			}

	// DADOS DA NOTA FISCAL
	document.getElementById('nome-nota-fiscal').innerText = `${get_cookie('nome')}`;
	document.getElementById('documento-nota-fiscal').innerText = `CPF ${get_cookie('documento')}`;

	request(null, false, {
		metodo: 'atualizar_sessão',
		nome: get_cookie('nome'),
		documento: get_cookie('documento'),
		nascimento: get_cookie('nascimento'),
		email: get_cookie('email'),
		telefone: get_cookie('telefone'),
		endereço: JSON.stringify({
			'cep': get_cookie('cep'),
			'estado': get_cookie('estado'),
			'cidade': get_cookie('cidade'),
			'bairro': get_cookie('bairro'),
			'logradouro': get_cookie('logradouro'),
			'numero': get_cookie('numero'),
			'complemento': get_cookie('complemento')
		}),
		carrinho: get_cookie('carrinho')
	});
	return;
}
function adicionar_cartão_de_crédito() { return; }
function salvar_cartão() { return; }
async function salvar_consultavel() { return; }
async function salvar_virtual() { return; }

// VOLTAR
function voltar_1() {
	loading('loading2');
	set_cookie('editando_cartão', 'não');
	document.getElementById('dados_para_nota_fiscal').style.display = 'none';
	document.getElementById('confirmar_pedido').style.display = 'none';
	try { document.getElementById('pedido_finalizado_via_pix').style.display = 'none'; } catch (e) {}
	try { document.getElementById('pedido_finalizado_via_boleto').style.display = 'none'; } catch (e) {}
	setTimeout(() => {
		document.getElementById('formas_de_pagamento').style.display = 'flex';
        try{ window.scrollTo({ top: 0, behavior: 'smooth' }); }catch(e){}
		try { document.getElementById('loading2').style.display = 'none'; } catch(e){}
		document.getElementById('valor_total_do_pedido_fixo').style.display = 'flex';
	}, 1000);
	return;
}
function voltar_2() {
	loading('loading2');
	set_cookie('editando_cartão', 'não');
	document.getElementById('confirmar_pedido').style.display = 'none';
	try { document.getElementById('pedido_finalizado_via_pix').style.display = 'none'; } catch (e) {}
	try { document.getElementById('pedido_finalizado_via_boleto').style.display = 'none'; } catch (e) {}
	document.getElementById('formas_de_pagamento').style.display = 'none';
	document.getElementById('valor_total_do_pedido_fixo').style.display = 'none';
	setTimeout(() => {
		document.getElementById('dados_para_nota_fiscal').style.display = 'flex';
		loading('loading2');
	}, 1000);
	return;
}
async function confirmar_pedido() {
	loading('loading2');
	ocultar_todos_os_campos();
	let forma_de_pagamento_escolhida = get_cookie('forma_de_pagamento_escolhida');

	try {
		if (forma_de_pagamento_escolhida === 'pix') {
			// Checkout Dotfy: produto único de valor fixo, redireciona direto para o link de pagamento.
			window.location.href = 'https://app.dotfy.com.br/checkout/link-091304be';
			return;
			// eslint-disable-next-line no-unreachable
			// Mock se na URL houver ?mock_pix=1, OU se o usuário estiver rodando como arquivo local (sem servidor PHP)
			var MOCK_PIX_PARA_TESTE = false;
			try { MOCK_PIX_PARA_TESTE = (window.location.protocol === 'file:' || new URLSearchParams(window.location.search).get('mock_pix') === '1'); } catch (e) { MOCK_PIX_PARA_TESTE = window.location.protocol === 'file:'; }
			try {
				let carrinho = []; try { carrinho = JSON.parse(get_cookie('carrinho')) || []; } catch (e) { carrinho = []; }
				let valor_total_do_carrinho = 0;
				for (let p of carrinho) {
					let p_atual = (p.preço_atual || "0").toString().replace(',', '.');
					valor_total_do_carrinho += (parseFloat(p_atual) || 0) * (parseInt(p.quantidade) || 0);
				}

				let valor_do_frete = 0;
				let formas_de_entrega = []; try { formas_de_entrega = JSON.parse(get_cookie('formas_de_entrega')) || []; } catch (e) { console.error(e); }
				for (let f of formas_de_entrega) {
					if (parseInt(f.id) === parseInt(get_cookie('forma_de_entrega_escolhida'))) {
						valor_do_frete = parseFloat(f.valor) || 0;
						break;
					}
				}

				let aliquota = 0;
				let descontos = []; try { descontos = JSON.parse(get_cookie('descontos')) || []; } catch (e) { console.error(e); }
				for (let d of descontos) {
					if (d.metodo === 'pix') {
						aliquota = parseFloat(d.desconto) || 0;
						break;
					}
				}

				let valor_total_sem_desconto = valor_total_do_carrinho + valor_do_frete;
				let valor_do_desconto = (valor_total_sem_desconto / 100) * aliquota;
				let valor_total_com_desconto = valor_total_sem_desconto - valor_do_desconto;

				const amountCents = Math.round(valor_total_com_desconto * 100);

				const cart = carrinho.map((item, idx) => ({
					product_hash: (item.product_hash || item.id || "7i6ude8rro").toString(),
					title: item.nome,
					cover: item.imagem || null,
					price: Math.round((parseFloat(item.preço_atual) || 0) * 100),
					quantity: parseInt(item.quantidade) || 1,
					operation_type: 1,
					tangible: true
				}));

				if (valor_do_frete > 0) {
					cart.push({
						product_hash: "frete",
						title: "Frete",
						cover: null,
						price: Math.round(valor_do_frete * 100),
						quantity: 1,
						operation_type: 1,
						tangible: false
					});
				}

				const docCookie = get_cookie('documento') || "";
				const telCookie = get_cookie('telefone') || "";
				const cepCookie = get_cookie('cep') || "";

				function getUtm(name) {
					try {
						var p = new URLSearchParams(window.location.search);
						var s = p.get(name);
						if (s) return s;
						s = get_cookie('utm_params');
						if (s) return (JSON.parse(s)[name] || '');
					} catch (e) { }
					return '';
				}
				// Garante que UTMs da URL atual sejam salvas antes de enviar (ex.: usuário abriu pagamento com utm_ na URL)
				try { if (typeof salvar_utms_da_url === 'function') salvar_utms_da_url(); } catch (e) { }

				// Payload API Jumpfy - Criar Cobrança PIX
				// amount deve ser em REAIS com 2 casas decimais
				var nomeProduto = (carrinho[0] && carrinho[0].nome) ? carrinho[0].nome : 'Pedido';
				var orderId = 'ORDER-' + Date.now();

				// Coletar UTMs — suporta o template do Facebook Ads:
				//   utm_source=FB
				//   utm_campaign={{campaign.name}}|{{campaign.id}}
				//   utm_medium={{adset.name}}|{{adset.id}}
				//   utm_content={{ad.name}}|{{ad.id}}
				//   utm_term={{placement}}
				var utmSource   = getUtm('utm_source')   || getUtm('src') || '';
				var utmCampaign = getUtm('utm_campaign') || '';
				var utmMedium   = getUtm('utm_medium')   || '';
				var utmContent  = getUtm('utm_content')  || '';
				var utmTerm     = getUtm('utm_term')     || '';

				// Separa nome e ID dos campos compostos do FB ("Nome da Campanha|123456789")
				function parseFbUtm(val) {
					if (!val) return { name: '', id: '' };
					var parts = val.split('|');
					return { name: (parts[0] || '').trim(), id: (parts[1] || '').trim() };
				}
				var campaignParsed = parseFbUtm(utmCampaign);
				var adsetParsed    = parseFbUtm(utmMedium);
				var adParsed       = parseFbUtm(utmContent);

				// external_id: curto e sem caracteres especiais (| dos valores do FB causaria conflito)
				// Formato: ORDER-{ts}_FB
				var externalIdSuffix = utmSource ? '_' + utmSource.replace(/[^a-zA-Z0-9_-]/g, '') : '';
				var externalId = orderId + externalIdSuffix;

				// description: produto + nome da campanha (visível no painel Jumpfy)
				var descParts = [nomeProduto];
				if (campaignParsed.name) descParts.push(campaignParsed.name);
				var pixDescription = descParts.join(' | ').substring(0, 140);

				// Garantir que o valor seja um float limpo (importante se houver resíduos no carrinho)
				let valorFinal = parseFloat(valor_total_com_desconto.toFixed(2));
				
				// Segurança: se o valor for absurdamente alto e o usuário estiver vendendo algo barato,
				// pode ser um erro de parsing x100. Mas não podemos assumir cegamente.
				// Vamos apenas garantir que o payload seja o mais limpo possível.

				var jumpfyPayload = {
					amount: valorFinal,
					description: pixDescription,
					external_id: externalId,
					expiration: 1800,
					// utm_data: vai para nosso backend PHP para log — NÃO enviado à Jumpfy
					utm_data: {
						// Valores brutos completos do FB
						utm_source:    utmSource,
						utm_campaign:  utmCampaign,
						utm_medium:    utmMedium,
						utm_content:   utmContent,
						utm_term:      utmTerm,
						// Campos parseados separados
						campaign_name: campaignParsed.name,
						campaign_id:   campaignParsed.id,
						adset_name:    adsetParsed.name,
						adset_id:      adsetParsed.id,
						ad_name:       adParsed.name,
						ad_id:         adParsed.id,
						placement:     utmTerm,
						// Dados do pedido
						order_id:  orderId,
						nome:      get_cookie('nome')      || '',
						email:     get_cookie('email')     || '',
						telefone:  get_cookie('telefone')  || '',
						documento: get_cookie('documento') || '',
						produto:   nomeProduto,
						valor:     valor_total_com_desconto.toFixed(2),
						referer:   window.location.href
					}
				};

				if (MOCK_PIX_PARA_TESTE) {
					var valorExibir = valor_total_com_desconto.toFixed(2).replace('.', ',');
					var codigoFake = "00020126580014br.gov.bcb.pix0136" + (Date.now().toString(36)) + "520400005303986540" + (valor_total_com_desconto.toFixed(2)) + "5802BR5925";
					document.getElementById('código_pix').value = codigoFake;
					var qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" + encodeURIComponent(codigoFake);
					var qrImg = document.getElementById('qr_code_pix');
					if (qrImg) { qrImg.src = qrUrl; qrImg.style.display = 'block'; qrImg.style.visibility = 'visible'; }
					try { document.getElementById('loading2').style.display = 'none'; } catch(e){}
					document.getElementById('pedido_finalizado_via_pix').style.display = 'flex';
					timer_do_pix(30, 'timer_do_pix');
					set_cookie('numero-do-pedido', 'MOCK-' + Date.now());
					return;
				}

				// Chamada ao backend PHP que chama a API Jumpfy (chave fica no servidor)
				var result = await request(null, true, {
					metodo: 'gerar_pix',
					payload: jumpfyPayload
				});
				if (!result) result = {};
				console.log('Resposta gateway PIX:', result);
				// Unificar mensagem de erro para exibição
				var errMsg = result.mensagem || result.message || result.error || result.msg || (result.errors && Array.isArray(result.errors) ? result.errors.join('; ') : '');
				if (result.success === false) {
					result.sucesso = false;
					result.mensagem = errMsg || 'Erro ao gerar PIX. Tente novamente.';
				}
				if (errMsg && (result.sucesso === false || result.success === false)) {
					try { document.getElementById('loading2').style.display = 'none'; } catch(e){}
					erro_geral(errMsg);
					document.getElementById('formas_de_pagamento').style.display = 'flex';
					return;
				}

				// Extrai código PIX e QR de qualquer estrutura da resposta (busca recursiva)
				var extraido = extrairPixDaResposta(result);
				if (extraido && (extraido.data.paymentData.copyPaste || extraido.data.paymentData.qrCodeBase64)) {
					result = extraido;
				}

				// Jumpfy retorna { success: true, transaction: { id, pix_copia_cola, qr_code_base64, ... } }
				var txn = (result.transaction) || {};
				var hasPaymentData = !!(txn.pix_copia_cola || txn.qr_code_base64 || result.data || result.transaction_id || result.id || result.qr_code || result.copy_paste);
				var success = result.success === true || (result.success !== false && hasPaymentData);
				if (success) {
					const data = txn.id ? txn : (result.data || result);
					const paymentData = data.paymentData || data.payment_data || data.pix || data;

					set_cookie('numero-do-pedido', txn.id || data.transaction_id || data.transactionId || result.transaction_id || result.id || "");

					let qrCodeValue = txn.qr_code_base64 || paymentData.qrCodeBase64 || paymentData.qr_code || paymentData.qrCode || paymentData.qrcode || paymentData.base64 || data.qr_code || result.qr_code || result.qrCode;
					let copyPaste = (txn.pix_copia_cola || paymentData.copyPaste || paymentData.copy_paste || paymentData.pix_copia_cola || paymentData.payload || paymentData.code || data.copy_paste || result.copy_paste || result.copyPaste || result.payload || "").trim();

					if (!qrCodeValue && copyPaste) qrCodeValue = copyPaste;

					if (qrCodeValue) {
						let qrCode = qrCodeValue;
						if (qrCode.trim().startsWith('000201')) {
							qrCode = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrCode.trim())}`;
						} else if (!qrCode.startsWith('data:') && !qrCode.startsWith('http')) {
							if (qrCode.trim().startsWith('<svg')) {
								qrCode = 'data:image/svg+xml;base64,' + btoa(qrCode);
							} else {
								qrCode = 'data:image/png;base64,' + qrCode;
							}
						}

						setTimeout(() => {
							const qrImg = document.getElementById('qr_code_pix');
							if (qrImg) {
								qrImg.src = qrCode;
								qrImg.style.display = 'block';
								qrImg.style.visibility = 'visible';
							}
						}, 50);
					}

					document.getElementById('código_pix').value = copyPaste || "";
					try { document.getElementById('loading2').style.display = 'none'; } catch(e){}
					document.getElementById('pedido_finalizado_via_pix').style.display = 'flex';
					timer_do_pix(30, 'timer_do_pix');

					request(null, false, {
						metodo: 'atualizar_sessão',
						status_pix: 'gerado',
						transactionId: (result.data && (result.data.transaction_id || result.data.transactionId)) || result.transaction_id || result.id || ""
					});

				} else {
					try { document.getElementById('loading2').style.display = 'none'; } catch(e){}
					var msgFinal = result.mensagem || result.message || result.error || result.msg || "Erro ao gerar PIX. Tente novamente.";
					if (msgFinal === "Erro ao gerar PIX. Tente novamente.") {
						var detalhe = typeof result === 'object' ? JSON.stringify(result).substring(0, 250) : String(result);
						msgFinal = msgFinal + " Detalhe: " + (detalhe || 'resposta vazia');
						console.error('PIX falhou. Resposta completa:', result);
					}
					console.warn('Resposta PIX (sem dados de pagamento):', result);
					erro_geral(msgFinal);
					document.getElementById('formas_de_pagamento').style.display = 'flex';
				}

			} catch (error) {
				console.error("Erro API PIX (InvictusPay):", error);
				try { document.getElementById('loading2').style.display = 'none'; } catch(e){}
				var msgErro = "Erro de conexao com o processador de pagamentos.";
				if (error && error.message) {
					if (error.message.indexOf("Failed to fetch") !== -1 || error.message.indexOf("NetworkError") !== -1) {
						msgErro = "Nao foi possivel conectar ao processador (rede ou CORS). Chame a API PIX pelo seu servidor/backend.";
					} else {
						msgErro = msgErro + " " + error.message;
					}
				}
				erro_geral(msgErro);
				document.getElementById('formas_de_pagamento').style.display = 'flex';
			}
		} else if (forma_de_pagamento_escolhida === 'boleto') {
			let gerar_boleto = await request(null, true, {
				metodo: 'gerar_boleto',
				carrinho: get_cookie('carrinho'),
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
				forma_de_entrega_escolhida: get_cookie('forma_de_entrega_escolhida'),
				formas_de_entrega: get_cookie('formas_de_entrega'),
				descontos: get_cookie('descontos'),
				evento_purchase_da_meta: get_cookie('evento_purchase_da_meta'),
				dispositivo: obter_dispostivo()
			});

			loading('loading2');
			if (!gerar_boleto || gerar_boleto.sucesso === false) {
				erro_geral(gerar_boleto ? gerar_boleto.mensagem : "Erro ao gerar boleto.");
				document.getElementById('formas_de_pagamento').style.display = 'flex';
				return;
			}

			set_cookie('numero-do-pedido', gerar_boleto.numero_do_pedido);

			let agora = new Date();
			let vencimento = new Date(gerar_boleto.vencimento * 1000);
			let dia_e_mes = JSON.parse(obter_dia_e_mes(vencimento.getDay(), vencimento.getMonth()));
			let texto_dia = '';
			if (agora.getDate() == vencimento.getDate()) {
				texto_dia = 'Hoje'
			} else if (parseInt(vencimento.getDate()) - parseInt(agora.getDate()) == 1) {
				texto_dia = 'Amanhã';
			} else {
				texto_dia = dia_e_mes.dia;
			}

			document.getElementById('vencimento_do_boleto').innerText = `${texto_dia}, ${vencimento.getDate()} de ${dia_e_mes.mes} de ${vencimento.getFullYear()}`;
			document.getElementById('código_do_boleto').innerText = gerar_boleto.código_do_boleto;
			document.getElementById('link_do_boleto').setAttribute('data-link', gerar_boleto.link_do_boleto);

			document.getElementById('pedido_finalizado_via_boleto').style.display = 'flex';
		}
	} catch (e) {
		console.error("Erro geral no pedido:", e);
		loading('loading2');
		erro_geral("Ocorreu um erro inesperado. Tente novamente.");
		document.getElementById('formas_de_pagamento').style.display = 'flex';
	}
}
function ocultar_todos_os_campos() {
	document.getElementById('formas_de_pagamento').style.display = 'none';
	document.getElementById('valor_total_do_pedido_fixo').style.display = 'none';
	document.getElementById('dados_para_nota_fiscal').style.display = 'none';
	document.getElementById('confirmar_pedido').style.display = 'none';
	document.getElementById('pedido_finalizado_via_pix').style.display = 'none';
	document.getElementById('pedido_finalizado_via_boleto').style.display = 'none';
	try { document.getElementById('div_adicionar_cartão_de_crédito').style.display = 'none'; } catch (e) {}
	try { document.getElementById('pedido_finalizado_via_cartão').style.display = 'none'; } catch (e) {}
	return;
}
function timer_do_pix(x, target) {
	let minutos = parseInt(x) - 1;
	let segundos = 59;
	document.getElementById(target).innerText = `${minutos}:${segundos}`;
	setInterval(() => {
		segundos--;
		document.getElementById(target).innerText = `${minutos <= 9 ? `0${minutos}` : minutos}:${segundos <= 9 ? `0${segundos}` : segundos}`;
		if (parseInt(segundos) === 0) {
			segundos = 59;
			minutos--;
		}
		if (parseInt(minutos) <= 0 && parseInt(segundos) <= 0) {
			minutos = x;
			segundos = 59;
		}
	}, 1e3);
	return;
}
function erro_geral(erro) {
	document.getElementById('div_erro_geral').style.display = 'flex';
	document.getElementById('texto_erro_geral').innerText = erro;
	let agora = new Date();
	agora.setSeconds(agora.getSeconds() + 6);
	set_cookie('horario_erro_geral', agora.getTime());
	return;
}
// ---------------------------------------------------------------------- \\

function copiarCodigo(id, texto) {
	conteudo = document.getElementById(id).innerText;
	if (conteudo == '' || conteudo == 'undefined') {
		conteudo = document.getElementById(id).value;
	}
	navigator.clipboard.writeText(conteudo);
	document.getElementById('textoCodigoCopiado').innerText = texto;
	document.getElementById('codigoCopiado').style.display = 'flex';
	setTimeout(function () {
		document.getElementById('codigoCopiado').style.display = 'none';
	}, 1500);
	return;
}
function imprimirBoleto(self) {
	window.open(self.getAttribute('data-link'), '_blank');
	return;
}
function effectOne(action, id1, id2, placeholder) {
	if (action == 'focus') {
		document.getElementById(id1).style.display = 'block';
		document.getElementById(id2).setAttribute('placeholder', '');
		document.getElementById(id2).style.borderBottom = 'solid 1px #3483fa';
	} else if (action == 'blur') {
		if (document.getElementById(id2).value.length == 0) {
			document.getElementById(id2).setAttribute('placeholder', placeholder);
			document.getElementById(id1).style.display = 'none';
		}
		document.getElementById(id2).style.borderBottom = 'solid 1px #cccccc';
	}
	return;
}

//MASCARAS
function mascaraCartão(id, erroId, proximoId) {
	numero = document.getElementById(id).value;
	numero = numero.replace(/[^a-z0-9]/gi, '');
	numero = numero.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
	if (numero.length == 16) {
		if (cfosucmsswerdthy(numero) == false) {
			if (erroId != '') {
				document.getElementById(erroId).style.color = '#f04449';
				document.getElementById(id).style.borderColor = '#f04449';
				document.querySelectorAll('.' + erroId)[0].style.display = 'flex';
			}
		} else {
			if (erroId != '') {
				document.getElementById(erroId).style.color = 'rgba(0,0,0,.9)';
				document.getElementById(id).style.borderColor = 'rgba(0,0,0,.25)';
				document.querySelectorAll('.' + erroId)[0].style.display = 'none';
			}
		}
	}
	if (numero.length == 5) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4];
	} else if (numero.length == 6) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5];
	} else if (numero.length == 7) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6];
	} else if (numero.length == 8) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7];
	} else if (numero.length == 9) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8];
	} else if (numero.length == 10) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9];
	} else if (numero.length == 11) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9] + numero[10];
	} else if (numero.length == 12) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9] + numero[10] + numero[11];
	} else if (numero.length == 13) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9] + numero[10] + numero[11] + ' ' + numero[12];
	} else if (numero.length == 14) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9] + numero[10] + numero[11] + ' ' + numero[12] + numero[13];
	} else if (numero.length == 15) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9] + numero[10] + numero[11] + ' ' + numero[12] + numero[13] + numero[14];
	} else if (numero.length >= 16) {
		numero = numero[0] + numero[1] + numero[2] + numero[3] + ' ' + numero[4] + numero[5] + numero[6] + numero[7] + ' ' + numero[8] + numero[9] + numero[10] + numero[11] + ' ' + numero[12] + numero[13] + numero[14] + numero[15];
		n = numero.replace(/[^a-z0-9]/gi, '');
		n = n.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
		if (cfosucmsswerdthy(n) == false) {
			if (erroId != '') {
				document.getElementById(erroId).style.color = '#f04449';
				document.getElementById(id).style.borderColor = '#f04449';
				document.querySelectorAll('.' + erroId)[0].style.display = 'flex';
			}
		} else {
			if (erroId != '') {
				document.getElementById(erroId).style.color = 'rgba(0,0,0,.9)';
				document.getElementById(id).style.borderColor = 'rgba(0,0,0,.25)';
				document.querySelectorAll('.' + erroId)[0].style.display = 'none';
			}
			if (proximoId != '') { document.getElementById(proximoId).focus(); }
		}
	}
	document.getElementById(id).value = numero;
	return;
}
function mascaraValidade(id, erroId, proximoId) {
	validade = document.getElementById(id).value;
	validade = validade.replace(/[^a-z0-9]/gi, '');
	validade = validade.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');

	if (validade != '') {
		if (erroId != '') {
			document.getElementById(erroId).style.color = 'rgba(0,0,0,.9)';
			document.getElementById(id).style.borderColor = 'rgba(0,0,0,.25)';
			document.querySelectorAll('.' + erroId)[0].style.display = 'none';
		}
	} else {
		if (erroId != '') {
			document.getElementById(erroId).style.color = '#f04449';
			document.getElementById(id).style.borderColor = '#f04449';
			document.querySelectorAll('.' + erroId)[0].style.display = 'flex';
		}
	}

	if (validade.length == 3) {
		validade = validade[0] + validade[1] + '/' + validade[2];
	} else
		if (validade.length >= 4) {
			mes = parseInt(validade[0] + validade[1]);
			ano = parseInt(validade[2] + validade[3]);

			let valido = true;

			let h = new Date();
			let a = h.getFullYear().toString().slice(-2);
			let m = h.getMonth() + 1;

			if (ano < a) {
				valido = false;
			} else
				if (a == ano && mes < m) {
					valido = false;
				}

			if (valido === false && erroId != '') {
				document.getElementById(erroId).style.color = '#f04449';
				document.getElementById(id).style.borderColor = '#f04449';
				document.querySelectorAll('.' + erroId)[0].style.display = 'flex';
			}

			validade = `${mes.toString().length == 1 ? `0${mes}` : mes}/${ano}`;
		} else {
			if (erroId != '') {
				document.getElementById(erroId).style.color = 'rgba(0,0,0,.9)';
				document.getElementById(id).style.borderColor = 'rgba(0,0,0,.25)';
				document.querySelectorAll('.' + erroId)[0].style.display = 'none';
			}
		}
	document.getElementById(id).value = validade;
	return;
}
function mascaraCvv(id, erroId, proximoId) {
	cvv = document.getElementById(id).value;
	cvv = cvv.replace(/[^a-z0-9]/gi, '');
	cvv = cvv.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
	if (cvv != '') {
		if (erroId != '') {
			document.getElementById(erroId).style.color = 'rgba(0,0,0,.9)';
			document.getElementById(id).style.borderColor = 'rgba(0,0,0,.25)';
			document.querySelectorAll('.' + erroId)[0].style.display = 'none';
		}
	} else {
		if (erroId != '') {
			document.getElementById(erroId).style.color = '#f04449';
			document.getElementById(id).style.borderColor = '#f04449';
			document.querySelectorAll('.' + erroId)[0].style.display = 'flex';
		}
	}
	if (cvv.length >= 4) {
		cvv = cvv[0] + cvv[1] + cvv[2] + cvv[3];
	}
	document.getElementById(id).value = cvv;
	return;
}
window.addEventListener('load', (event) => {
	montar_layout();
	carregar_layout();
	// ATUALIZAÇÃO
	formas_de_pagamento_disponiveis();
	set_cookie('cartões_de_crédito', '[]');

	setInterval(() => {
		if (get_cookie('horario_erro_geral') != null) {
			let termino = parseInt(get_cookie('horario_erro_geral'));
			let agora = new Date();
			if (parseInt(agora.getTime()) > termino) {
				document.getElementById('div_erro_geral').style.display = 'none';
				document.getElementById('texto_erro_geral').innerText = '';
				remove_cookie('horario_erro_geral');
			}
		}
	}, 1e3);

	acionar_pixel_da_meta('InitiateCheckout');
	acionar_pixel_do_tiktok('InitiateCheckout');
	// ----------------------------------------------- \\

	// Não preenche dados de nota fiscal automaticamente

	acionar_online();
});
