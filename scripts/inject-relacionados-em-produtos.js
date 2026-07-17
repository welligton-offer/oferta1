/**
 * Adiciona produtos-data.js e produtos-relacionados.js em todas as páginas
 * produtos/*_local.html para que a seção "Produtos relacionados" seja preenchida dinamicamente.
 */
var fs = require('fs');
var path = require('path');
var produtosDir = path.join(__dirname, '..', 'produtos');
var injection = '<script type="text/javascript" src="../tela/js/produtos-data.js"></script>\n\t<script type="text/javascript" src="../tela/js/produtos-relacionados.js"></script>';
var marker = 'src="../tela/js/js.js"></script>';
var markerAlt = 'src=\'../tela/js/js.js\'></script>';

var files = fs.readdirSync(produtosDir).filter(function(f) { return f.endsWith('_local.html'); });
var count = 0;
files.forEach(function(f) {
  var filePath = path.join(produtosDir, f);
  var html = fs.readFileSync(filePath, 'utf8');
  if (html.indexOf('produtos-data.js') >= 0) return;
  var idx = html.indexOf(marker);
  if (idx === -1) idx = html.indexOf(markerAlt);
  if (idx === -1) return;
  var end = html.indexOf('</script>', idx) + '</script>'.length;
  var newHtml = html.slice(0, end) + '\n\t' + injection + html.slice(end);
  fs.writeFileSync(filePath, newHtml);
  count++;
});
console.log('Injected scripts in ' + count + ' product pages.');
