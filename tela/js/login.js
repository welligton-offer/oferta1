set_cookie('paginaAtual','login');
function criarConta(){
	document.getElementById('campoEscolha').style.display = 'none';
	document.getElementById('campoEntrar').style.display = 'none';
	document.getElementById('campoCriarConta').style.display = 'block';
	return;
	}
function entrar(){
	document.getElementById('campoEscolha').style.display = 'none';
	document.getElementById('campoCriarConta').style.display = 'none';
	document.getElementById('campoEntrar').style.display = 'block';
	return;
	}
function continuarLogin(){
	login = document.getElementById('loginEntrar').value;
	//verificação
	if(login.length<3){ 
		document.getElementById('erroLoginEntrar').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroLoginEntrar').style.display = 'none';
		},1500);
		return;
	}

	document.getElementById('loginDoUsuario').innerText = login;
	
	document.getElementById('tituloEntrar1').style.display = 'none';
	document.getElementById('campoLoginUsuario1').style.display = 'none';
	document.getElementById('botoesLogin1').style.display = 'none';

	document.getElementById('tituloEntrar2').style.display = 'block';
	document.getElementById('campoLoginUsuario2').style.display = 'flex';
	document.getElementById('campoSenhaUsuario').style.display = 'block';
	document.getElementById('botoesLogin2').style.display = 'block';
	return;
	}
function voltarParaLogin(){
	document.getElementById('loginEntrar').value = '';

	document.getElementById('tituloEntrar1').style.display = 'block';
	document.getElementById('campoLoginUsuario1').style.display = 'flex';
	document.getElementById('botoesLogin1').style.display = 'block';

	document.getElementById('tituloEntrar2').style.display = 'none';
	document.getElementById('campoLoginUsuario2').style.display = 'none';
	document.getElementById('campoSenhaUsuario').style.display = 'none';
	document.getElementById('botoesLogin2').style.display = 'none';
	return;
	}
function acessar(){
	login = document.getElementById('loginEntrar').value;
	if(login.length<3){ 
		voltarParaLogin();
		document.getElementById('erroLoginEntrar').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroLoginEntrar').style.display = 'none';
			},1500);
		return;
	}
	senha = document.getElementById('senhaEntrar').value;
	if(senha.length<6){
		document.getElementById('erroSenhaEntrar').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroSenhaEntrar').style.display = 'none';
			},1500);
		return;
		}
	loading('loading2');
	if(login.includes('@')){
		set_cookie('email',login);
	}
    request(null,false,{metodo: 'login',login: login,senha: senha},false);
	setTimeout(function(){
		ir_para('endereço');
	},1000);
	return;
	}
async function criarMinhaConta(){
	email = document.getElementById('emailCadastro').value;
	if(!email.includes('@') && !email.includes('.')){ 
		document.getElementById('erroEmailCadastro').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroEmailCadastro').style.display = 'none';
			},1500);
		return;
		}
	nome = document.getElementById('nomeCadastro').value;
	if(!nome.includes(' ')){ 
		document.getElementById('erroNomeCadastro').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroNomeCadastro').style.display = 'none';
			},1500);
		return;
		}
	telefone = document.getElementById('telefoneCadastro').value;
	if(!telefone.includes(' ') && !telefone.includes('-')){ 
		document.getElementById('erroTelefoneCadastro').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroTelefoneCadastro').style.display = 'none';
			},1500);
		return;
		}
	senha = document.getElementById('senhaCadastro').value;
	if(senha.length<6){ 
		document.getElementById('erroSenhaCadastro').style.display = 'flex';
		setTimeout(function(){
			document.getElementById('erroSenhaCadastro').style.display = 'none';
			},1500);
		return;
		}
	loading('loading2');
	set_cookie('email',email);
	set_cookie('nome',nome);
	set_cookie('telefone',telefone);

    request(null,false,{metodo: 'login',login: login,senha: senha},false);
	setTimeout(function(){
		ir_para('endereço');
	},1000);
	return;
	}
if(parseInt(get_cookie('pular_login'))===1){
	ir_para('endereço');
}
window.addEventListener('load', (event)=>{
	montar_layout();
    carregar_layout();
	acionar_online();
});
