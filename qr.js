const fs = require('fs');
const path = require('path');
const npm = process.env.PATH.split(path.delimiter)
  .map(dir => path.join(dir, 'npm')).find(file => fs.existsSync(file));
if (!npm) throw Error('npm is required for its bundled QR encoder.');
const root = path.dirname(path.dirname(fs.realpathSync(npm)));
const QR = require(path.join(root, 'node_modules/qrcode-terminal/vendor/QRCode'));
const code = new QR(-1, 0); // medium correction
code.addData(require('fs').readFileSync(0).toString('latin1'));
code.make();
const size = code.moduleCount + 8;
let drawing = '';
code.modules.forEach((row,y)=>row.forEach((dark,x)=>{
  if(dark) drawing += `M${x+4} ${y+4}h1v1h-1z`;
}));
process.stdout.write(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${drawing}"/></svg>`);
