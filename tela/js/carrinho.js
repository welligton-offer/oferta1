set_cookie('paginaAtual','carrinho');
async function buscar_carrinho(){
    let carrinho = []; try{ carrinho = JSON.parse(get_cookie('carrinho')); }catch(e){ carrinho = []; }

    try{ if(carrinho.length<=0) location.href = `https://${location.host}/${get_cookie('produto_fullid')}`; }catch(e){}

    document.getElementById('quantidade-de-produtos').innerHTML = `Produtos (${carrinho.length})`;
    let valor_total = 0;
    for(let i of carrinho){
        valor_total += parseFloat(i.preço_atual)*parseInt(i.quantidade);
    }

    try{ document.getElementById('preço-dos-produtos').innerHTML = `R$ ${para_dinheiro(valor_total)}`; }catch(e){ console.log(e); }
    try{ document.getElementById('valor-total').innerHTML = `R$ ${para_dinheiro(valor_total)}`; }catch(e){ console.log(e); }

    let itens = [];
    for(let i of carrinho){
        let variações = [];
        for(let i2 of i.variações) variações.push(`${i2.atributo}: ${i2.valor}`);
        variações = `<span style='font-size:14px;color:#a3a3a3;font-family:proximanovalight;white-space: nowrap;overflow: hidden;text-overflow: ellipsis;'>${variações.join(', ')}</span>`;
        itens.push(`
        <div style='flex-grow:1;padding:10px 15px;height:max-content;display:flex;background-color:#ffffff;'>
            <div style='margin-right:10px;min-width:64px;max-width:64px;height:64px;position:relative;background-image:url("${i.imagem}");background-size:contain;background-repeat:no-repeat;background-position:center;border-radius:6px;border:solid 1px #f7f7f7;'></div>
            <div style='width:calc(100% - 74px);display:flex;flex-flow:column;'>
                <div style='width:100%;display:flex;align-items:center;'>
                    <span style='flex-grow:1;font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);white-space: nowrap;overflow: hidden;text-overflow: ellipsis;'>${i.nome}</span>
                    <svg onclick='removerProdutoDoCarrinho("${i.fullid}");' viewBox="0 0 16 16" color="#7c7c7c" aria-hidden="true" style='min-width:18px;max-width:18px;cursor:pointer;'><path d="M6.79276 12.1996V6.20016H5.59276V12.1996H6.79276Z" fill="currentColor"></path><path d="M10.3888 6.20016V12.1996H9.18876V6.20016H10.3888Z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M5.34543 2.60056H1.98975V3.80056H2.60112V13.6979C2.60112 14.8577 3.54132 15.7979 4.70112 15.7979H11.1557C12.3155 15.7979 13.2557 14.8577 13.2557 13.6979V3.80056H13.9944V2.60056H10.6619V2.29989C10.6619 1.14009 9.72168 0.19989 8.56188 0.19989H7.44543C6.28563 0.19989 5.34543 1.14009 5.34543 2.29989V2.60056ZM6.54543 2.60056H9.46188V2.29989C9.46188 1.80283 9.05894 1.39989 8.56188 1.39989H7.44543C6.94837 1.39989 6.54543 1.80283 6.54543 2.29989V2.60056ZM3.80112 13.6979V3.80056H12.0557V13.6979C12.0557 14.1949 11.6528 14.5979 11.1557 14.5979H4.70112C4.20406 14.5979 3.80112 14.1949 3.80112 13.6979Z" fill="currentColor"></path></svg>
                </div>
                ${variações}
                <div style='margin-top:10px;display:flex;flex-grow:1;'>
                    <div onclick='buscar_quantidades(this)' data-fullid='${i.fullid}' style='margin:0 auto 0 0;width:70px;padding:0 5px 0 10px;height:30px;border:solid 1px rgba(0,0,0,.055);border-radius:4px;display:flex;align-items:center;'>
                        <span style='font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);'>${i.quantidade} un.</span>
                        <i class='material-icons' style='margin:0 0 0 auto;color:#3483fa;font-size:22px;transform:rotate(90deg);'>&#xe5cc;</i>
                    </div>
                    <div style='margin:0 0 0 auto;width:max-content;text-align:right;'>
                        <span style='margin:0 0 0 auto;display:block;font-family:proximanovaregular;font-size:14px;color:#00a650;'>-${diferença_de_preços(i.preço_original,i.preço_atual)} <span style='color:rgba(0,0,0,.55);text-decoration:line-through;'>R$ ${para_dinheiro(i.preço_original*i.quantidade)}</span></span>
                        <span style='margin:0 0 0 auto;display:block;font-family:proximanovaregular;font-size:18px;color:rgba(0,0,0,.9);'>R$ ${para_dinheiro(i.preço_atual*i.quantidade)}</span>
                    </div>
                </div>
            </div>
            <span id='quantidadeTotal${i.fullid}' style='display:none;'>${i.quantidade_total}</span>
        </div>`);
    }
    document.getElementById('produtos-no-carrinho-conteudo').innerHTML = itens.join(' ');

    try{ carregar_carrossel_1(); }catch(e){ console.log(e); }
    try{ carregar_carrossel_2(); }catch(e){ console.log(e); }
	return;
}
function obter_quantidade_total(fullid){
	let quantidade_total = 50;
	let carrinho = []; try{ carrinho = JSON.parse(get_cookie('carrinho')); }catch(e){ carrinho = []; }
	for(let produto of carrinho){
		if(produto.fullid===fullid){
			quantidade_total = produto.quantidade_total;
			break;
		}
	}
	return quantidade_total;
}
function alterar_quantidade_do_produto(fullid,quantidade){
	let carrinho = []; try{ carrinho = JSON.parse(get_cookie('carrinho')); }catch(e){ carrinho = []; }
	for(let produto of carrinho){
		if(produto.fullid===fullid){
			produto.quantidade = quantidade;
			break;
		}
	}
	set_cookie('carrinho',JSON.stringify(carrinho));
	return;
}
function removerProdutoDoCarrinho(fullid){
	loading('loading2');
	let novo_carrinho = [];
	let carrinho = []; try{ carrinho = JSON.parse(get_cookie('carrinho')); }catch(e){ carrinho = []; }
	for(let produto of carrinho){
		if(produto.fullid!=fullid){
			novo_carrinho.push(produto);
		}
	}
	set_cookie('carrinho',JSON.stringify(novo_carrinho));
	setTimeout(()=>{
		loading('loading2');
		buscar_carrinho();
	},1000);
	return;
}

function continuar_a_compra(){
    let carrinho = '[]'; 
    try{ carrinho = get_cookie('carrinho') }catch(e){ carrinho = '[]'; }
    try{
        carrinho = JSON.parse(carrinho);
    }catch(e){
        carrinho = [];
    }
    if(carrinho.length==0){
        ir_para('produto');
    }else{
        ir_para('login');
    }
    return;
}

window.addEventListener('load', (event)=>{
    set_cookie('pagina_atual','carrinho');
	montar_layout();
	carregar_layout();
    buscar_carrinho();
    
    document.getElementById('quantidade_personalizada').addEventListener('keyup', function(event){
        q = document.getElementById('quantidade_personalizada').value;
	    qt = document.getElementById('qtdpnc').innerText;
	    if(parseInt(q)>parseInt(qt)){
	    	document.getElementById('quantidade_personalizada').value = qt;
	    }
    });

	
	acionar_online();
});
