var fs = require('fs');
var path = require('path');
var file = path.join(__dirname, '..', 'site_local.html');
var html = fs.readFileSync(file, 'utf8');
var start = html.indexOf('<!-- Produtos relacionados preenchidos por produtos-relacionados.js -->');
var end = html.indexOf('    </div>\n\n    <div id="caracteristicas-1"');
if (start === -1 || end === -1) {
  console.log('Markers not found', { start: start !== -1, end: end !== -1 });
  process.exit(1);
}
var before = html.slice(0, start + '<!-- Produtos relacionados preenchidos por produtos-relacionados.js -->'.length);
var after = html.slice(end);
var newHtml = before + '\n        </div>\n    ' + after;
fs.writeFileSync(file, newHtml);
console.log('Removed static cards from site_local.html');
