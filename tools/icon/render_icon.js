// SVG → PNG 1024×1024 di assets/ (dipakai @capacitor/assets). Butuh: npm i (devDependency @resvg/resvg-js)
const { Resvg } = require('@resvg/resvg-js'); const fs = require('fs'), path = require('path');
const here = __dirname, out = path.resolve(here, '../../assets');
for (const n of ['icon-only', 'icon-foreground', 'icon-background']) {
  const png = new Resvg(fs.readFileSync(path.join(here, n + '.svg')), { fitTo: { mode: 'width', value: 1024 } }).render().asPng();
  fs.writeFileSync(path.join(out, n + '.png'), png); console.log('✓ assets/' + n + '.png');
}
