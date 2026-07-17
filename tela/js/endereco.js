set_cookie('paginaAtual', 'endere\u00E7o');

// API ViaCEP: https://viacep.com.br/ws/{CEP}/json/
// Retorna: cep, logradouro, complemento, bairro, localidade, uf, etc.
function mostrarErroCep(mostrar, mensagem) {
	var el = document.getElementById('errocep');
	var txt = document.getElementById('texto_erro_cep');
	if (el) el.style.display = mostrar ? 'flex' : 'none';
	if (txt) txt.innerText = mensagem || 'CEP inv\u00E1lido';
}

async function buscarEnderecoPorCep(cepDigits) {
	if (!cepDigits || cepDigits.length !== 8) return false;
	var logradouroEl = document.getElementById('logradouro');
	var bairroEl = document.getElementById('bairro');
	var cidadeEl = document.getElementById('cidade');
	var estadoEl = document.getElementById('estado');
	var numeroEl = document.getElementById('numero');
	if (!logradouroEl || !bairroEl || !cidadeEl || !estadoEl) return false;

	mostrarErroCep(false);
	try {
		console.log('Consultando CEP:', cepDigits);
		var response = await fetch('https://viacep.com.br/ws/' + cepDigits + '/json/');
		var data = await response.json();
		console.log('Resultado ViaCEP:', data);

		if (data.erro) {
			mostrarErroCep(true, 'CEP n\u00E3o encontrado');
			return false;
		}
		logradouroEl.value = data.logradouro || '';
		bairroEl.value = data.bairro || '';
		cidadeEl.value = data.localidade || '';
		estadoEl.value = data.uf || '';
		if (numeroEl) numeroEl.focus();
		return true;
	} catch (e) {
		console.error('Erro ao consultar ViaCEP:', e);
		mostrarErroCep(true, 'Erro ao buscar CEP. Tente novamente.');
		return false;
	}
}

function buscarCepAoBlur() {
	var cepEl = document.getElementById('cep');
	if (!cepEl) return;
	var cep = (cepEl.value || '').replace(/\D/g, '');
	if (cep.length === 8) buscarEnderecoPorCep(cep);
}

async function mascarar_cep(self) {
	var conteudo = self.value;
	conteudo = conteudo.replace(/[^a-z0-9]/gi, '');
	conteudo = conteudo.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
	var cep = '';
	for (var c = 0; c < conteudo.length; c++) {
		if (c === 5) cep += '-' + conteudo[c];
		else cep += conteudo[c];
		if (c >= 7) break;
	}
	if (cep.length === 9) {
		await buscarEnderecoPorCep(cep.replace('-', ''));
	}
	self.value = cep;
}

function esconderLoadingEndereco() {
	try {
		var el2 = document.getElementById('loading2');
		if (el2) el2.style.display = 'none';
		var el1 = document.getElementById('loading');
		if (el1) el1.style.display = 'none';
	} catch (e) { }
}

function continuar() {
	var nome, documento, cep, estado, cidade, bairro, logradouro, numero, telefone, complemento;
	try {
		nome = document.getElementById('destinatario').value;
		if (!nome || !nome.includes(' ')) {
			alert('Por favor, informe seu nome completo.');
			document.getElementById('errodestinatario').style.display = 'flex';
			setTimeout(function () { document.getElementById('errodestinatario').style.display = 'none'; }, 1500);
			document.getElementById('destinatario').focus();
			return;
		}
		documento = document.getElementById('documento').value;
		if (!documento || !documento.includes('.') || !documento.includes('-')) {
			alert('Por favor, informe um CPF válido.');
			document.getElementById('errodocumento').style.display = 'flex';
			setTimeout(function () { document.getElementById('errodocumento').style.display = 'none'; }, 1500);
			document.getElementById('documento').focus();
			return;
		}
		cep = document.getElementById('cep').value; 
		if (!cep || cep.length < 8) { 
			alert('Por favor, informe um CEP válido.');
			document.getElementById('errocep').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('errocep').style.display = 'none'; }, 1500); 
			document.getElementById('cep').focus();
			return; 
		}
		estado = document.getElementById('estado').value; 
		if (!estado || estado === 'Selecione') { 
			alert('Por favor, selecione seu estado.');
			document.getElementById('erroestado').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('erroestado').style.display = 'none'; }, 1500); 
			document.getElementById('estado').focus();
			return; 
		}
		cidade = document.getElementById('cidade').value; 
		if (!cidade || cidade.length < 2) { 
			alert('Por favor, informe sua cidade.');
			document.getElementById('errocidade').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('errocidade').style.display = 'none'; }, 1500); 
			document.getElementById('cidade').focus();
			return; 
		}
		bairro = document.getElementById('bairro').value; 
		if (!bairro || bairro.length < 2) { 
			alert('Por favor, informe seu bairro.');
			document.getElementById('errobairro').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('errobairro').style.display = 'none'; }, 1500); 
			document.getElementById('bairro').focus();
			return; 
		}
		logradouro = document.getElementById('logradouro').value; 
		if (!logradouro || logradouro.length < 2) { 
			alert('Por favor, informe sua rua ou avenida.');
			document.getElementById('errologradouro').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('errologradouro').style.display = 'none'; }, 1500); 
			document.getElementById('logradouro').focus();
			return; 
		}
		numero = document.getElementById('numero').value; 
		if (!numero || numero.length < 1) { 
			alert('Por favor, informe o número.');
			document.getElementById('erronumero').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('erronumero').style.display = 'none'; }, 1500); 
			document.getElementById('numero').focus();
			return; 
		}
		telefone = document.getElementById('telefone').value; 
		if (!telefone || telefone.length < 8) { 
			alert('Por favor, informe seu telefone de contato.');
			document.getElementById('errotelefone').style.display = 'flex'; 
			setTimeout(function () { document.getElementById('errotelefone').style.display = 'none'; }, 1500); 
			document.getElementById('telefone').focus();
			return; 
		}
		complemento = document.getElementById('complemento') ? document.getElementById('complemento').value : '';
	} catch (e) {
		console.error('continuar valida??o:', e);
		return;
	}

	try { if (typeof loading === 'function') loading('loading2'); } catch (e) { }
	try {
		set_cookie('destinatario', nome);
		if (get_cookie('nome') == null || get_cookie('nome') == '') set_cookie('nome', nome);
		set_cookie('documento', documento);
		set_cookie('nascimento', '');
		set_cookie('cep', cep);
		set_cookie('estado', estado);
		set_cookie('cidade', cidade);
		set_cookie('bairro', bairro);
		set_cookie('logradouro', logradouro);
		set_cookie('numero', numero);
		set_cookie('complemento', complemento);
		set_cookie('telefone', telefone);
	} catch (e) {
		console.error('continuar cookies:', e);
	}

	var elEndereco = null, elFormas = null, elEnvioPara = null;
	try {
		elEndereco = document.getElementById('enderecoParaEntrega');
		elFormas = document.getElementById('formasDeEntrega');
		elEnvioPara = document.getElementById('envioPara');
		if (elEndereco) elEndereco.style.display = 'none';
		if (elFormas) elFormas.style.display = 'flex';
		if (elEnvioPara) elEnvioPara.innerText = (logradouro || '') + ', ' + (numero || '');
	} catch (e) {
		console.error('continuar UI:', e);
	}

	esconderLoadingEndereco();
	setTimeout(esconderLoadingEndereco, 100);
	setTimeout(esconderLoadingEndereco, 500);
	setTimeout(esconderLoadingEndereco, 1500);
	return;
}
function selecionarFormaDeEntrega(id) {
	try {
		var icones = document.querySelectorAll('.iconeSelecionar');
		for (var i = 0; i < icones.length; i++) {
			icones[i].innerHTML = "&#xe836;";
			icones[i].style.color = '#ededed';
		}
		var elIcone = document.getElementById('iconeSelecionar' + id);
		if (elIcone) { elIcone.innerHTML = "&#xe837;"; elIcone.style.color = '#3483fa'; }
		var elValor = document.getElementById('valorDaEntrega');
		var elValorId = document.getElementById('valorDaEntrega' + id);
		if (elValor && elValorId) { elValor.innerText = elValorId.innerText; elValor.style.color = elValorId.style.color; }
		set_cookie('forma_de_entrega_escolhida', id);
	} catch (e) { }
	return;
}
function pagar() {
	try {
		var el = document.getElementById('loading2');
		if (el) el.style.display = 'flex'; // mostra spinner de forma explícita (não toggle)
	} catch (e) {}
	setTimeout(function () {
		window.location.href = 'pagamento_local.html'; // navega diretamente para o arquivo local
	}, 500);
	return;
}
async function mascaraCep(id, pais) {
	var cepEl = document.getElementById(id);
	if (!cepEl) return;
	var cep = cepEl.value.replace(/[^0-9]/g, '');
	if (cep.length >= 6) {
		cep = cep.slice(0, 5) + (cep.length > 5 ? '-' + cep.slice(5, 8) : '');
	}
	cepEl.value = cep;
	var cepDigits = cep.replace(/\D/g, '');
	if (cepDigits.length === 8) {
		await buscarEnderecoPorCep(cepDigits);
	}
}


function carregar_formas_de_entrega() {
	var container = document.getElementById('formas-de-entrega');
	if (!container) return;
	var dias_da_semana = ['domingo', 'segunda-feira', 'ter\u00E7a-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 's\u00E1bado'];
	var meses = ['janeiro', 'fevereiro', 'mar\u00E7o', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
	var q = 0;
	var id = '1';
	var formasCookie = get_cookie('formas_de_entrega');
	var formas = [];
	try {
		formas = formasCookie ? JSON.parse(formasCookie) : [];
	} catch (e) { formas = []; }
	if (!Array.isArray(formas) || formas.length === 0) {
		formas = [
			{ id: '1', prazo: 5, valor: '0.00', titulo: 'Envio padr\u00E3o' },
			{ id: '2', prazo: 1, valor: '16.90', titulo: 'Envio r\u00E1pido' }
		];
		try { set_cookie('formas_de_entrega', JSON.stringify(formas)); } catch (e2) { }
	}
	container.innerHTML = '';
	for (var i = 0; i < formas.length; i++) {
		var item = formas[i];
		let icone = '&#xe836';
		let cor_do_icone = '#ededed';
		if (q == 0) {
			icone = '&#xe837;';
			cor_do_icone = '#3483fa';
			id = item.id;
		}
		let valor = 'Gr\u00E1tis';
		let cor_do_valor = '#00a650';
		if (item.valor != '0.00') {
			valor = `R$ ${para_dinheiro(item.valor)}`;
			cor_do_valor = 'rgba(0,0,0,.9)';
		}
		let prazo_de_entrega = '';
		let fonte_do_texto = 'proximanovaregular';
		let cor_do_texto = 'rgba(0,0,0,.9)';
		let data = new Date();
		data.setDate(data.getDate() + parseInt(item.prazo));
		if (parseInt(item.prazo) === 0) {
			prazo_de_entrega = 'Chegar\u00E1 hoje';
			fonte_do_texto = 'proximanovasemibold';
			cor_do_texto = '#00a650';
		} else
			if (parseInt(item.prazo) === 1) {
				prazo_de_entrega = 'Chegar\u00E1 amanh\u00E3';
				fonte_do_texto = 'proximanovasemibold';
				cor_do_texto = '#00a650';
			} else {
				prazo_de_entrega = 'Chegar\u00E1 ' + dias_da_semana[data.getDay()] + ' ' + data.getDate() + ' de ' + meses[data.getMonth()];
			}
		container.innerHTML += `
        <div onclick='selecionarFormaDeEntrega("${item.id}");' style='flex-grow:1;padding:15px;display:flex;align-items:center;'>
	    	<i id='iconeSelecionar${item.id}' class='material-icons iconeSelecionar' style='margin-right:10px;font-size:18px;color:${cor_do_icone};'>${icone}</i>
	    	<span style='margin:0 auto 0 0;font-family:${fonte_do_texto};color:${cor_do_texto};font-size:16px;'>${prazo_de_entrega}</span>
	    	<span id='valorDaEntrega${item.id}' style='margin:0 0 0 auto;font-family:proximanovaregular;font-size:16px;color:${cor_do_valor};'>${valor}</span>
	    	<span id='prazoDaEntrega${item.id}' style='display:none;'>${prazo_de_entrega}</span>
	    </div>`;
		q++;
	}
	setTimeout(() => {
		try { selecionarFormaDeEntrega(id); } catch (e3) { }
	}, 500);
	return;
}
window.addEventListener('load', (event) => {

	montar_layout();
	carregar_layout();
	carregar_formas_de_entrega();

	// N?o preenche endere?o automaticamente (dados n?o s?o persistidos entre sess?es)
	if (get_cookie('mostrar_formas_de_entrega') == 'sim') {
		set_cookie('mostrar_formas_de_entrega', 'nao');
		document.getElementById('enderecoParaEntrega').style.display = 'none';
		document.getElementById('formasDeEntrega').style.display = 'flex';
	}

	acionar_online();
});
