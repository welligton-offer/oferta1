/**
 * Preenche a seção "Produtos relacionados" com todos os produtos do catálogo,
 * exceto o produto atual, em todas as páginas de produto (site_local e produtos/*_local.html).
 * Depende de: window.PRODUTOS_RELACIONADOS (carregar produtos-data.js antes) e ir_para_produto_local.
 */
(function() {
  var MAX_RELACIONADOS = 12;
  var displayParcelamento = 'flex';
  var IDs_INDISPONIVEIS = ['176910156','501858373','516936736','549915049','717083927','723392662','726439548','726067993','731287154','732257485','739927116','751851851','757257719','759804111','761070685','771525239','773308259','771907941','773443183','773496732','773816104','777424343','777424731','784102415','777425699','784520720','786866080','787408571','790377456','792127368','793118065','805847317','953547641','970145308'];

  function getProdutoAtualId() {
    var el = document.getElementById('fullid-do-link');
    return el ? (el.textContent || '').trim() : '';
  }

  function isPaginaProduto() {
    var path = (window.location.pathname || '').toLowerCase();
    return path.indexOf('produtos') >= 0;
  }

  function baseUrlImagens() {
    return isPaginaProduto() ? '../' : '';
  }

  function escapeHtml(s) {
    if (!s) return '';
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function renderizarRelacionados() {
    var lista = window.PRODUTOS_RELACIONADOS;
    if (!lista || !Array.isArray(lista)) return;

    var atualId = getProdutoAtualId();
    var outros = lista.filter(function(p) {
      return p.id !== atualId && IDs_INDISPONIVEIS.indexOf(p.id) === -1;
    });
    if (outros.length === 0) return;

    var shuffle = function(arr) {
      var i, j, t;
      for (i = arr.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    outros = shuffle(outros);
    var primeiroLote = outros.slice(0, MAX_RELACIONADOS);
    var segundoLote = outros.slice(MAX_RELACIONADOS, MAX_RELACIONADOS * 2);

    var base = baseUrlImagens();

    function renderizarEm(container, lote) {
      if (!container || !lote.length) return;
      container.innerHTML = '';
      lote.forEach(function(p) {
      var imgUrl = (p.img && p.img.indexOf('http') !== 0) ? (base + p.img) : p.img;
      var parcelamentoHtml = p.parcelamento
        ? '<span style="margin-top:5px;display:' + displayParcelamento + ';font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.8);line-height:1;">' + escapeHtml(p.parcelamento) + '</span>'
        : '';
      var descontoHtml = p.desconto
        ? '<span style="margin:5px 0 0 5px;font-family:proximanovasemibold;font-size:14px;color:#00a650;background-color:rgba(0,166,80,.1);border-radius:2px;padding:0 3px;max-height:max-content;">' + escapeHtml(p.desconto) + '</span>'
        : '';
      var precoAntigoHtml = p.precoAntigo
        ? '<span style="font-family:proximanovaregular;font-size:12px;color:rgba(0,0,0,.55);text-decoration:line-through;">' + escapeHtml(p.precoAntigo) + '</span>'
        : '';

      var card = document.createElement('div');
      card.setAttribute('onclick', "ir_para_produto_local('" + p.id + "');");
      card.setAttribute('style', 'margin-left:10px;margin-right:10px;min-width:220px;width:220px;max-width:220px;border:solid 1px #f1f1f1;border-radius:5px;overflow:hidden;background-color:#ffffff;cursor:pointer;');
      card.innerHTML =
        '<div style="flex-grow:1;height:220px;position:relative;background-image:url(&quot;' + escapeHtml(imgUrl) + '&quot;);background-size:contain;background-repeat:no-repeat;background-position:center;"></div>' +
        '<div style="margin:15px;">' +
          precoAntigoHtml +
          '<div style="width:max-content;display:flex;">' +
            '<span style="font-family:proximaNovaLight;font-size:24px;color:#333333;">' + escapeHtml(p.preco) + '</span>' +
            descontoHtml +
          '</div>' +
          parcelamentoHtml +
          '<div style="margin-top:5px;width:100%;display:flex;align-items:center;">' +
            '<span style="display:block;font-family:proximanovasemibold;font-size:16px;color:#00a650;">3 dias úteis</span>' +
          '</div>' +
          '<div style="margin-top:10px;flex-grow:1;height:30px;word-break:break-word;text-align:left;display:flex;align-items:center;">' +
            '<span style="font-family:proximanovaregular;font-size:14px;color:rgba(0,0,0,.8);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient: vertical;overflow: hidden;">' + escapeHtml(p.titulo) + '</span>' +
          '</div>' +
        '</div>';
      container.appendChild(card);
      });
    }

    var container1 = document.getElementById('carrossel-1-conteudo');
    if (container1) renderizarEm(container1, primeiroLote);

    var container2 = document.getElementById('carrossel-2-conteudo');
    if (container2) renderizarEm(container2, segundoLote);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderizarRelacionados);
  } else {
    renderizarRelacionados();
  }
})();
