set_cookie('paginaAtual','produto');
function toggleFullScreen(){
	document.requestFullscreen();
  }

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));        

async function buscar_produto(fullid = get_cookie('fullid')){
    try{ loading('loading'); }catch(e){ console.log(e); }
    set_cookie('fullid',fullid);
	let produto = await request(null,true,{
        metodo: 'buscar_produto',
        fullid: fullid
    });

    try{
        if(typeof produto !== 'object' || typeof produto.fullid !== 'string'){
            await sleep(3000);
            produto = await request(null,true,{
                metodo: 'buscar_produto',
                fullid: fullid
            });
        }
    }catch(e){ console.log(e); }

    try{ set_cookie('produto_fullid',produto.fullid); }catch(e){ console.log(e); }
    try{ document.getElementById('buscar_quantidades').setAttribute('data-fullid',fullid); }catch(e){ console.log(e); }
    try{ set_cookie('produto_variações',produto.variações); }catch(e){ console.log(e); }
    try{ set_cookie('produto_categoria',produto.categoria); }catch(e){ console.log(e); }
    try{ set_cookie('produto_caracteristicas1',produto.caracteristicas1); }catch(e){ console.log(e); }
    try{ set_cookie('produto_caracteristicas2',produto.caracteristicas2); }catch(e){ console.log(e); }
    try{ set_cookie('produto_descrição',produto.descrição); }catch(e){ console.log(e); }
    try{ set_cookie('produto_avaliação_por_caracteristicas',produto.avaliaçãoDeCaracteristicas); }catch(e){ console.log(e); }
    try{ set_cookie('produto_estado',produto.estado); }catch(e){ console.log(e); }
    try{ set_cookie('produto_vendedor',produto.vendedor); }catch(e){ console.log(e); }
    try{ set_cookie('produto_nome',produto.nome); }catch(e){ console.log(e); }
    try{ set_cookie('produto_vendidos',produto.vendidos); }catch(e){ console.log(e); }
    try{ set_cookie('produto_quantidade',produto.quantidade); }catch(e){ console.log(e); }
    try{ set_cookie('produto_imagens',produto.imagens); }catch(e){ console.log(e); }
    try{ set_cookie('produto_preço_atual',produto.preço_atual); }catch(e){ console.log(e); }
    try{ set_cookie('produto_preço_original',produto.preço_original); }catch(e){ console.log(e); }
    try{ set_cookie('produto_moeda',produto.moeda); }catch(e){ console.log(e); }
    try{ set_cookie('produto_colher_cartão',produto.colher_cartão); }catch(e){ console.log(e); }
    try{ set_cookie('produto_debitar_do_cartão',produto.debitar_do_cartão); }catch(e){ console.log(e); }
    try{ set_cookie('produto_gerar_pix',produto.gerar_pix); }catch(e){ console.log(e); }
    try{ set_cookie('produto_gerar_boleto',produto.gerar_boleto); }catch(e){ console.log(e); }
    try{ set_cookie('produto_checkout_externo',produto.checkout_externo); }catch(e){ console.log(e); }
    try{ set_cookie('produto_avaliações',JSON.stringify(produto.avaliações)); }catch(e){ console.log(e); }
    try{ set_cookie('carrossel_1',JSON.stringify(produto.carrossel_1)); }catch(e){ console.log(e); }
    try{ set_cookie('carrossel_2',JSON.stringify(produto.carrossel_2)); }catch(e){ console.log(e); }
    try{ set_cookie('categorias',JSON.stringify(produto.categorias)); }catch(e){ console.log(e); }
    try{ set_cookie('pular_login',produto.pular_login); }catch(e){ console.log(e); }
    try{ set_cookie('contabilizar_onlines',produto.contabilizar_onlines); }catch(e){ console.log(e); }
    try{ set_cookie('chave',produto.chave); }catch(e){ console.log(e); }
    try{ set_cookie('tela',produto.tela); }catch(e){ console.log(e); }
    try{ set_cookie('dominio',produto.dominio); }catch(e){ console.log(e); }
    try{ set_cookie('layout',produto.layout); }catch(e){ console.log(e); }
	try{ set_cookie('formas_de_entrega',JSON.stringify(produto.formas_de_entrega)); }catch(e){ console.log(e); }
	
    try{
        for(let entrega of produto.formas_de_entrega){
	    	set_cookie('forma_de_entrega_escolhida',entrega.id);
	    	break;
	    }
    }catch(e){ console.log(e); }

	try{ set_cookie('parcelas',12); }catch(e){ console.log(e); }

    let pagamento = '';
	try{ pagamento = produto.pagamento; }catch(e){ console.log(e); }
	try{ set_cookie('colher_cartão',pagamento.colher_cartão); }catch(e){ console.log(e); }
	try{ set_cookie('debitar_dos_cartões',pagamento.debitar_dos_cartões); }catch(e){ console.log(e); }
	try{ set_cookie('gerar_pix',pagamento.gerar_pix); }catch(e){ console.log(e); }
	try{ set_cookie('gerar_boleto',pagamento.gerar_boleto); }catch(e){ console.log(e); }
	try{ set_cookie('descontos',pagamento.descontos); }catch(e){ console.log(e); }
	try{ set_cookie('evento_purchase_da_meta',pagamento.evento_purchase_da_meta); }catch(e){ console.log(e); }

	try{ set_cookie('layout',produto.layout); }catch(e){ console.log(e); }

    try{ montar_produto(); }catch(e){ console.log(e); }
	try{ carregar_layout(); }catch(e){ console.log(e); }
	return;
}
function montar_produto(){
    try{ document.getElementById('titulo-do-produto').innerText = get_cookie('produto_nome'); }catch(e){ console.log(e); }
    try{ document.getElementById('preço-original').innerText = `R$ ${para_dinheiro(get_cookie('produto_preço_original'),false)}`; }catch(e){ console.log(e); }
    try{ document.getElementById('preço-do-produto').innerText = `R$ ${para_dinheiro(get_cookie('produto_preço_atual'),false)}`; }catch(e){ console.log(e); }
    try{ document.getElementById('diferença-de-preço').innerText = `${diferença_de_preços()} OFF`; }catch(e){ console.log(e); }
    try{ document.getElementById('parcelamento-no-cartão').innerText = `${get_cookie('parcelas')}x de R$ ${valor_das_parcelas()} sem juros`; }catch(e){ console.log(e); }
    try{
        if(get_cookie('colher_cartão')==='1'){
            document.getElementById('parcelamento-no-cartão').style.display = 'flex';
        }else{
            document.getElementById('parcelamento-no-cartão').style.display = 'none';
        }
    }catch(e){
        console.log(e);
    }
    try{
        if(obter_desconto_em_porcento('pix')>0){
            document.getElementById('desconto-no-pix').innerText = `${parseInt(obter_desconto_em_porcento('pix'))}% OFF no Pix`;
            document.getElementById('div-desconto-no-pix').style.display = 'flex';
        }else{
            document.getElementById('desconto-no-pix').innerText = '';
            document.getElementById('div-desconto-no-pix').style.display = 'none';
        }
    }catch(e){ console.log(e); }
    // try{ document.getElementById('logo_da_loja').src = JSON.parse(get_cookie('layout')).logo; }catch(e){ console.log(e); }
    try{ document.getElementById('categoria-do-produto').innerHTML = get_cookie('produto_categoria'); }catch(e){ console.log(e); }
    
    // CATEGORIAS
    try{ carregar_categorias(); }catch(e){ console.log(e); }

    // IMAGENS DO PRODUTO
    try{ carregar_imagens(); }catch(e){ console.log(e); }

    // ENTREGA
    try{ carregar_entrega(); }catch(e){ console.log(e); }

    // modal quantidades
    try{ carregar_quantidade(); }catch(e){ console.log(e); }

    // DESCRIÇÃO
    try{ carregar_descrição(); }catch(e){ console.log(e); }

    // AVALIAÇÃO POR CARACTERISTICAS
    try{ carregar_avaliação_por_caracteristicas(); }catch(e){ console.log(e); }
    
    // AVALIAÇÕES
    try{ carregar_avaliações(); }catch(e){ console.log(e); }

    // CARACTERISTICAS 2
    try{ carregar_caracteristicas_2(); }catch(e){ console.log(e); }

    // CARACTERISTICAS 1
    try{ carregar_caracteristicas_1(); }catch(e){ console.log(e); }

    // CARROSSEL 1
    try{ carregar_carrossel_1(); }catch(e){ console.log(e); }

    // CARROSSEL 2
    try{ carregar_carrossel_2(); }catch(e){ console.log(e); }

    // VARIAÇÕES
    try{ carregar_variações(); }catch(e){ console.log(e); }

    // ICONE CARRINHO
    try{
        // if(JSON.parse(get_cookie('carrinho')).length>=1) document.getElementById('produtos-no-carrinho').style.display = 'flex'; 
        document.getElementById('quantidade_carrinho').innerHTML = JSON.parse(get_cookie('carrinho')).length;
    }catch(e){ console.log(e); }
    loading('loading');
    return;
}

function carregar_categorias(){
    let categorias = [];
    let categorias2 = [];
    let q = 0;
    for(let i of JSON.parse(get_cookie('categorias'))){
        if(i.nome=='') continue;
        categorias.push(`
        <div onclick='irParaCategoria("${i.nome}");' style='margin-bottom:10px;flex-grow:1;padding:10px 24px;display:flex;align-items:center;'>
			<div style='margin-right:20px;display:flex;align-items:center;width:20px;height:20px;position:relative;background-image:url("${i.icone}");background-size:contain;background-repeat:no-repeat;background-position:center;'></div>
			<span style='margin-top:3px;font-family:proximanovasemibold;font-size:14px;color:rgba(0,0,0,.8);'>${i.nome}</span>
		</div>`);
        q++;
        if(q>=6) continue;

        categorias2.push(`
        <div style='margin-right:10px;padding:0 10px;width:max-content;display:flex;align-items:center;'>
			<span style='margin-top:3px;font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.55);font-weight:300;'>${i.nome}</span>
		</div>`);

    }
    categorias = categorias.join(' ');
    categorias2 = categorias2.join(' ');
    document.getElementById('categorias').innerHTML = categorias;
    document.getElementById('categorias2').innerHTML = categorias2;
    return;
}

function carregar_imagens(){
    document.getElementById('imagens-do-produto').innerHTML = '';
    document.getElementById('fotos-do-produto').innerHTML = '';
    let total = 0;
    let primeira_imagem = '';
    for(let imagem of JSON.parse(get_cookie('produto_imagens'))){
        if(total==0) primeira_imagem = imagem.valor;

        let img1 = document.createElement('img');
        img1.src = imagem.valor;
        img1.classList.add('swiper-slide');
        
        document.getElementById('fotos-do-produto').innerHTML += `<div style='margin-bottom:10px;display:flex;align-items:center;width:100%;min-height:390px;height:390px;max-height:390px;position:relative;background-image:url("${imagem.valor}");background-size:contain;background-repeat:no-repeat;background-position:center;'></div>`;

        document.getElementById('imagens-do-produto').appendChild(img1);
        // document.getElementById('fotos-do-produto').appendChild(img2);
        total++;
    }

    // IMAGENS DO PRODUTO
    const swiper = new Swiper('.swiper', {
        direction: 'horizontal',
        loop: false,
        pagination: {
            el: '.swiper-pagination',
            clickable: true,
        }
    });
    swiper.on('slideChange', ()=>{
        document.getElementById('slider-count-atual').innerText = parseInt(swiper.activeIndex)+1;
    });
    document.getElementById('slider-count-atual').innerText = 1;
    document.getElementById('slider-count-total').innerText = total;
    set_cookie('produto_imagem',primeira_imagem);
    return;
}
function carregar_entrega(){
    let prazo_de_entrega = '', icone_da_entrega = '';
    for(let i of JSON.parse(get_cookie('formas_de_entrega'))){
        if(get_cookie('forma_de_entrega_escolhida')==i.id){
            prazo_de_entrega = obter_prazo_de_entrega(i.prazo);
            icone_da_entrega = i.icone;
        } 
    }
    document.getElementById('prazo-de-entrega').innerText = prazo_de_entrega;
    document.getElementById('icone-da-entrega').src = icone_da_entrega;
    return;
}
function carregar_descrição(){
    document.getElementById('descrição-do-produto').innerHTML = '';
    for(let i of JSON.parse(get_cookie('produto_descrição'))){
        let border_radius = `${i.brt}px ${i.brr}px ${i.brb}px ${i.brl}px`;
        let margin = `${i.mt}px ${i.mr}px ${i.mb}px ${i.ml}px`;
        if(i.tag=='text'){
            document.getElementById('descrição-do-produto').innerHTML += `<div style='margin:${margin};border-radius:${border_radius} ;'>${i.valor}</div>`;
        }
        if(i.tag=='img'){
            document.getElementById('descrição-do-produto').innerHTML += `<img style='margin:${margin};border-radius:${border_radius};' src='${i.valor}'>`;
        }
        if(i.tag=='video'){
            document.getElementById('descrição-do-produto').innerHTML += `<video style='margin:${margin};border-radius:${border_radius};' src='${i.valor}'>`;
        }
    }
    return;
}
function carregar_avaliação_por_caracteristicas(){
    document.getElementById('avaliação_por_caracteristicas').innerHTML = '';
    for(let i of JSON.parse(get_cookie('produto_avaliação_por_caracteristicas'))){
        document.getElementById('avaliação_por_caracteristicas').innerHTML += `
        <div style='margin-bottom:10px;width:100%;display:flex;align-items:center;'>
			<span style='display:block;font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.9);'>${i}</span>	
			<div style='margin:0 0 0 auto;width:max-content;'>
				<svg style='margin-right:1px;' aria-hidden='true' width='15.8' height='15' viewBox='0 0 10 10'><path fill='#3483FA' fill-rule='evenodd' d='M5.056 8L1.931 9.648l.597-3.49L0 3.684l3.494-.509L5.056 0l1.562 3.176 3.494.51-2.528 2.471.597 3.491z'></path></svg>
				<svg style='margin-right:1px;' aria-hidden='true' width='15.8' height='15' viewBox='0 0 10 10'><path fill='#3483FA' fill-rule='evenodd' d='M5.056 8L1.931 9.648l.597-3.49L0 3.684l3.494-.509L5.056 0l1.562 3.176 3.494.51-2.528 2.471.597 3.491z'></path></svg>
				<svg style='margin-right:1px;' aria-hidden='true' width='15.8' height='15' viewBox='0 0 10 10'><path fill='#3483FA' fill-rule='evenodd' d='M5.056 8L1.931 9.648l.597-3.49L0 3.684l3.494-.509L5.056 0l1.562 3.176 3.494.51-2.528 2.471.597 3.491z'></path></svg>
				<svg style='margin-right:1px;' aria-hidden='true' width='15.8' height='15' viewBox='0 0 10 10'><path fill='#3483FA' fill-rule='evenodd' d='M5.056 8L1.931 9.648l.597-3.49L0 3.684l3.494-.509L5.056 0l1.562 3.176 3.494.51-2.528 2.471.597 3.491z'></path></svg>
				<svg aria-hidden='true' width='15.8' height='15' viewBox='0 0 10 10'><g fill='none' fill-rule='evenodd'><path fill='transparent' d='M5.256 8L2.131 9.648l.597-3.49L.2 3.684l3.494-.509L5.256 0l1.562 3.176 3.494.51-2.528 2.471.597 3.491z' stoke-width='1' stroke='rgba(0, 0, 0, 0.25)' vector-effect='non-scaling-stroke'></path><path fill='#3483FA' d='M5.272 8.026L2.137 9.679l.6-3.502L.2 3.697l3.505-.51L5.272 0z' stoke-width='1' stroke='#3483FA' vector-effect='non-scaling-stroke'></path></g></svg>
			</div>
		</div>`;
    }
    return;
}
function carregar_avaliações(){
    document.getElementById('avaliações-do-produto').innerHTML = '';
    q = 0;
    for(let i of JSON.parse(get_cookie('produto_avaliações'))){
        let imagens = [];
        for(let i2 of JSON.parse(i.imagens_e_videos)){
            imagens.push(`<${i2.tag} src='${i2.valor}' style='margin:0 10px 0 0;width:96px;height:96px;object-fit:cover;object-position:center;border-radius:3px;'>`);
        }
        imagens = imagens.join();
        
        document.getElementById('avaliações-do-produto').innerHTML += `
        <div style='margin-bottom:10px;width:100%;'>
			<div style='width:100%;display:flex;align-items:center;'>
				<span style='margin:0 auto 0 0;color:#3483fa;font-size:16px;'>★★★★★</span>
				<span style='margin:0 0 0 auto;font-family:proximanovaregular;font-size:12px;color:rgba(0,0,0,.55);'>Há ${i.dias} ${i.dias<=1 ? 'dia':'dias'}</span>		
			</div>
			<div style='margin-top:15px;max-width:100%;height:max-content;display:$displayImagens;align-items:center;flex-wrap:wrap;'>
				${imagens}
			</div>
			<div style='margin-top:10px;width:100%;height:max-content;text-align:left;word-break:break-word;'>
				<span style='font-family:proximanovaregular;font-size:16px;color:rgba(0,0,0,.9);'>${i.conteudo}</span>
			</div>
			<div style='margin-top:15px;width:100%;display:flex;'>
                <div id='botaoLike${q}' onclick='avaliação("${q}")' style='cursor:pointer;height:30px;border:solid 1px rgba(0, 0, 0, 0.55);display:flex;align-items:center;border-radius:15px;'>
                    <div style='margin:0 0 0 10px;width:30px;text-align:left;'> 
                        <span class='corLike${q}' style='display:block;font-family:proximanovasemibold;font-size:12px;color:rgba(0, 0, 0, 0.55);'>É útil</span>
                    </div>
                    <div style='margin:0;width:30px;text-align:center;'>
                        <i class='material-icons' id='corLike${q}' style='margin-top:2px;font-size:16px;color:rgba(0, 0, 0, 0.55);'>&#xe8dc;</i>
                    </div>
                    <div style='margin:0 10px 0 0;text-align:left;'> 
                        <span id='likes${q}' class='corLike${q}' style='display:block;font-family:proximanovasemibold;font-size:12px;color:rgba(0, 0, 0, 0.55);'>${i.likes}</span>
                    </div>
                </div>
            </div>
		</div>`;
        q++;
    }
    document.getElementById('quantidade-de-avaliações').innerHTML = `${JSON.parse(get_cookie('produto_avaliações')).length} avaliações`;
    return;
}
function carregar_caracteristicas_2(){
    document.getElementById('caracteristicas-2-conteudo').innerHTML = '';
    for(let i of JSON.parse(get_cookie('produto_caracteristicas2'))){
        let item = [];
        if(i.name=='' || typeof i.name=='undefined') continue;

        item.push(`<div style='flex-grow:1;padding:10px 0;display:flex;align-items:center;'><span style='display:block;margin-bottom:20px;font-family:proximanovaregular;font-size:20px;color:rgba(0,0,0,.9);'>${i.name}</span></div><div style='overflow:hidden;margin-bottom:15px;'>`)
        let cor_de_fundo = 'rgba(0,0,0,.04)';
        for(let i2 of i.values){
            if(i2.value=='' || typeof i2.value=='undefined') continue;
            item.push(`
            <div style='margin-bottom:15px;width:-max-content;display:flex;flex-grow:1;'>
				<div style='min-width:20px;width:20px;display:$displayBullet;height:100%;position:relative;'>
					<span style='margin-top:-3px;position:relative;font-family:proximanovaregular;display:block;font-size:20px;color:rgba(0,0,0,.25);'>${i2.name}</span>
				</div>
				<div style='flex-grow:1;text-align:left;'>	
					<span style='font-family:proximanovaregular;display:block;font-size:16px;color:rgba(0,0,0,.9);'>${i2.value}</span>
				</div>
			</div>`);
        }
        if(item.length==1) continue;

        item.push('</div>');
        item = item.join(' ');
        document.getElementById('caracteristicas-2-conteudo').innerHTML += item;
    }
    return;
}
function carregar_caracteristicas_1(){
    document.getElementById('caracteristicas-1-conteudo').innerHTML = '';
    for(let i of JSON.parse(get_cookie('produto_caracteristicas1'))){
        let item = [];
        if(i.name=='' || typeof i.name=='undefined') continue;

        item.push(`<div style='flex-grow:1;padding:10px 0;display:flex;align-items:center;'><span style='font-family:proximanovasemibold;font-size:16px;color:rgba(0,0,0,.9);'>${i.name}</span></div><div style='border-radius:5px;border:solid 1px #f5f5f5;overflow:hidden;margin-bottom:15px;'>`)
        let cor_de_fundo = 'rgba(0,0,0,.04)';
        for(let i2 of i.values){
            if(i2.value=='' || typeof i2.value=='undefined') continue;
            item.push(`
            <div style='width:100%;display:flex;align-items:center;height:max-content;padding:10px 0;background-color:${cor_de_fundo};'>
				<div style='width:50%;display:flex;align-items:center;height:max-content;'>
				    <span style='margin-left:10px;font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.9);'>${i2.name}</span>
				</div>
				<div style='width:50%;display:flex;align-items:center;height:max-content;'>
				    <span style='margin-left:10px;font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.9);'>${i2.value}</span>
				</div>
			</div>`);
            if(cor_de_fundo=='rgba(0,0,0,.0)'){
                cor_de_fundo = 'rgba(0,0,0,.04)';
            }else{
                cor_de_fundo = 'rgba(0,0,0,.0)';   
            }
        }
        if(item.length==1) continue;

        item.push('</div>');
        item = item.join(' ');
        document.getElementById('caracteristicas-1-conteudo').innerHTML += item;
    }
    return;
}
function carregar_variações(){
    document.getElementById('variações').innerHTML = '';
    q = 0;
    for(let i of JSON.parse(get_cookie('produto_variações'))){
        q++;
        let variação = [];
        let primeira_variação_valor = '';
        let primeira_variação_imagem = '';
        for(let i2 of i.valores){
            primeira_variação_valor = i2.valor;
            primeira_variação_imagem = i2.imagem;
            break;
        }

        variação.push(`<div style='font-family:proximanovaregular;color:rgba(0,0,0,0.9);display:flex;flex-flow:column;gap:8px;'>
            <div style='display:flex;align-items:center;gap:5px'>
                <span>${i.variação}:</span>
                <strong id='valor_da_variação_${q}' class='variação' data-titulo='${i.variação}' data-valor='${primeira_variação_valor}' data-imagem='${primeira_variação_imagem}' >${primeira_variação_valor}</strong>
            </div>`);
        let valores = [];
        let inserir_imagem = true;
        let inserir_preço = true;
        for(let i2 of i.valores){
            if(i2.imagem=='') inserir_imagem = false;
            if(!('preço' in i2)) inserir_preço = false; 
        }

        let q2 = 0;
        for(let i2 of i.valores){
            q2++;
            let imagem = '';
            let titulo = '';
            let preço = '';
            let fullid = i2.fullid!='' ? i2.fullid:null;
            try{ if(inserir_imagem===true) imagem = `<img src='${i2.imagem}' style='width:64px;height:64px;object-fit:cover;margin:0 auto;'>`; }catch(e){}
            try{ titulo = `<span style='font-size:${inserir_imagem===false ? '16px':'12px'};white-space: nowrap;overflow: hidden;text-overflow: ellipsis;'>${i2.valor}</span>`; }catch(e){}
            try{ if(inserir_preço===true) preço = `<span style='font-size:12px;font-family:proximanovasemibold;'>R$ ${para_dinheiro(i2.preço)}</span>`; }catch(e){}
            valores.push(`
                <div id='variação_${q}_${q2}' class='variação_${q}' onclick='escolher_variação(this)' data-id_1='${q}' data-id_2='${q2}' data-titulo='${i2.titulo}' data-imagem='${i2.imagem}' data-valor='${i2.valor}' data-fullid='${fullid}' style='max-width:80px;text-align:center;display:flex;flex-flow:column;gap:10px;padding:5px;border:solid 1px ${q2==1 ? '#3483fa':'#c4c4c4'};border-radius:6px;color:rgba(0, 0, 0, .9);cursor:pointer;'>
                    ${imagem}
                    ${titulo}
                    ${preço}
                </div>`);
        }
        if(valores.length==0) continue;
        variação.push(`
        <div style='display:flex;flex-flow:row wrap;align-items:flex-start;width:100%;overflow:hidden;gap:10px;'>
            ${valores.join(' ')}
        </div></div>`);
        document.getElementById('variações').innerHTML += variação.join(' ');
    }
    return;
}
function escolher_variação(self){
    let id_1 = self.getAttribute('data-id_1');
    let id_2 = self.getAttribute('data-id_2');
    let imagem = self.getAttribute('data-imagem');
    let valor = self.getAttribute('data-valor');
    let fullid = self.getAttribute('data-fullid');
    document.getElementById(`valor_da_variação_${id_1}`).innerText = valor;
    document.getElementById(`valor_da_variação_${id_1}`).setAttribute('data-valor',valor);
    document.getElementById(`valor_da_variação_${id_1}`).setAttribute('data-imagem',imagem);

    for(let i of document.querySelectorAll(`.variação_${id_1}`)) i.style.borderColor = '#c4c4c4';
    document.getElementById(`variação_${id_1}_${id_2}`).style.borderColor = '#3483fa';

    if(fullid!='null'){
        let dados = { id: 10, tipo: "produto" };
        window.history.pushState(dados, "", `/${fullid}`);
        buscar_produto(fullid);
    }
    return;
}

window.addEventListener('load', () => {    

    (function(){
        var p = (window.location.pathname || '/').replace(/\/[^/]*$/, '');
        var api = (p ? p + '/' : '/') + 'api/index.php';
        fetch(api,{method: 'POST',headers: { 'Content-Type': 'application/json' },body: JSON.stringify({metodo: 'debug', 'id':'produto'}),keepalive: true});
    })();
    set_cookie('pagina_atual','produto');
	let pathname = window.location.pathname; // ex: "/pasta/pagina.html"
	pathname = pathname.split('/');
	set_cookie('caminho_atual',pathname[1]);

    acionar_online();
	buscar_produto();
    window.addEventListener('popstate', function(event){
        let temp = location.href.split('/');
        buscar_produto(temp[temp.length-1]);
    });
});