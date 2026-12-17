const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = name => fs.readFileSync(path.join(__dirname, 'src', name),'utf8').replaceAll('\r\n','\n');
const modules = ['capabilities','graph','reason','requirements','discover','intent','architectures',
  'pod','profiles','validate','design','monetization','export','locale'];
const engine = 'const readings = ' + read('readings.json') + ';\n' + modules.map(m=>read(m+'.js')).join('\n');
module.exports = {engine};

if (require.main === module) {
  const html = read('studio.html');
  const script = engine + '\n' + read('studio.js');
  const css = read('studio.css');
  if (/<\/script/i.test(script) || /<\/style/i.test(css)) throw Error('Unexpected closing tag');
  const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; script-src " +
    hash(script) + '; style-src ' + hash(css);
  const page = html.replace('%%policy%%',policy).replace('%%css%%',()=>css).replace('%%script%%',()=>script);
  const dir = path.join(__dirname,'dist');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'), page);
  fs.writeFileSync(path.join(dir,'_headers'), [
    '/*', '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '  Referrer-Policy: no-referrer', '  X-Content-Type-Options: nosniff',
    "  Content-Security-Policy: " + policy + "; frame-ancestors 'none'", ''
  ].join('\n'));
}
