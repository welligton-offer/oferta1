/**
 * Extrai dados dos cards "produtos relacionados" de cada *_local.html em produtos/
 * e gera tela/js/produtos-data.js para uso no carrossel dinâmico.
 */
const fs = require('fs');
const path = require('path');

const produtosDir = path.join(__dirname, '..', 'produtos');
const outFile = path.join(__dirname, '..', 'tela', 'js', 'produtos-data.js');

// Lista de IDs que têm página (produto_XXX_local.html ou XXX_local.html)
const files = fs.readdirSync(produtosDir).filter(f => f.endsWith('_local.html'));
const idsComPagina = new Set();
files.forEach(f => {
  const id = f.replace(/_local\.html$/, '').replace(/^produto_/, '');
  idsComPagina.add(id);
});

const map = {}; // id -> { id, img, precoAntigo, preco, desconto, parcelamento, titulo }

function extractCards(html, fileId) {
  const start = html.indexOf('id="carrossel-1-conteudo"');
  if (start === -1) return;
  let pos = html.indexOf('<div onclick="ir_para_produto_local', start);
  const endMarker = '</div>\n\t\t</div> ';
  while (pos !== -1) {
    const end = html.indexOf(endMarker, pos);
    if (end === -1) break;
    const block = html.slice(pos, end + endMarker.length);
    const idMatch = block.match(/ir_para_produto_local\(&quot;(\d+)&quot;\)/);
    const imgMatch = block.match(/background-image:url\(&quot;([^"]+)&quot;\)/);
    const precoAntigoMatch = block.match(/line-through;">(R\$[^<]+)</);
    const precoMatch = block.match(/proximaNovaLight[^>]*>([^<]+)</);
    const descontoMatch = block.match(/max-height:max-content;">([^<]+)<\/span>/);
    const parcelamentoMatch = block.match(/line-height:1;">([^<]*)</);
    const tituloMatch = block.match(/-webkit-line-clamp:2[^>]*>([^<]+)</);
    if (idMatch && imgMatch) {
      const id = idMatch[1];
      const entry = {
        id,
        img: imgMatch[1].replace(/^\.\.\//, ''),
        precoAntigo: precoAntigoMatch ? precoAntigoMatch[1].trim() : '',
        preco: precoMatch ? precoMatch[1].trim() : '',
        desconto: descontoMatch ? descontoMatch[1].trim() : '',
        parcelamento: parcelamentoMatch ? parcelamentoMatch[1].trim() : '',
        titulo: tituloMatch ? tituloMatch[1].trim() : ''
      };
      if (!map[id] || fileId === id) map[id] = entry;
    }
    pos = html.indexOf('<div onclick="ir_para_produto_local', end);
  }
}

files.forEach(f => {
  const filePath = path.join(produtosDir, f);
  const html = fs.readFileSync(filePath, 'utf8');
  const fileId = f.replace(/_local\.html$/, '').replace(/^produto_/, '');
  extractCards(html, fileId);
});

// Ordenar por ID e manter só os que têm página
const idsOrdenados = Array.from(idsComPagina).sort();
const lista = idsOrdenados.map(id => map[id] || {
  id,
  img: 'images/kug1s6c.jpg',
  precoAntigo: 'R$ 0,00',
  preco: 'R$ 0,00',
  desconto: '',
  parcelamento: '',
  titulo: 'Produto ' + id
}).filter(Boolean);

const js = 'window.PRODUTOS_RELACIONADOS = ' + JSON.stringify(lista) + ';\n';
fs.writeFileSync(outFile, js, 'utf8');
console.log('Gerado ' + outFile + ' com ' + lista.length + ' produtos.');
