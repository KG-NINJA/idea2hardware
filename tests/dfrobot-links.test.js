const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('./engine');

const product = {
  manufacturer:'DFRobot', sku:'SYN-100', eligible:true, issued:true, reviewed:true,
  url:'https://www.dfrobot.com/product-12345.html?fixture=synthetic'
};
const program = {id:'dfrobot-sku',partner:'dfrobot',type:'affiliate',active:true,approved:true,reviewed:true,products:[product]};
const exact = {role:'Sensor',part:{manufacturer:'DFRobot',sku:'SYN-100'}};

test('DFRobot ships inactive without any URLs and leaves Seeed/Atlas unchanged',()=>{
  const config = app.monetization.procurementPrograms.find(p => p.partner==='dfrobot');
  assert.equal(config.active,false);
  assert.equal(config.approved,false);
  assert.equal(config.reviewed,false);
  assert.equal(config.products.length,0);
  assert.deepEqual(Array.from(app.procurementLinksFor({bom:[exact,{role:'Microcontroller board',part:null}]}),p=>p.id),['seeed-xiao-selector']);
  assert.equal(app.digitalResourcesFor({brief:{voice:true}}).length,1);
  assert.equal(app.digitalResourcesFor({brief:{voice:false}}).length,0);
});

test('reviewed static link requires exact maker and SKU and does not duplicate rows',()=>{
  const links = app.dfrobotLinksFor(program,[exact,exact]);
  assert.equal(links.length,1);
  assert.equal(links[0].url,product.url);
  assert.deepEqual(Array.from(links[0].roles),['Sensor']);
  assert.match(links[0].copy.ja.action,/広告リンク/);
  assert.match(links[0].copy.en.action,/affiliate link/);
  for (const row of [{role:'Sensor',part:null},{role:'Sensor',part:{manufacturer:'Other',sku:'SYN-100'}},
      {role:'Sensor',part:{manufacturer:'DFRobot',sku:'SYN-101'}}]) {
    assert.equal(app.dfrobotLinksFor(program,[row]).length,0);
  }
});

test('inactive, unapproved, unreviewed, unissued, ineligible or non-product links are rejected',()=>{
  for (const field of ['active','approved','reviewed']) {
    assert.equal(app.dfrobotLinksFor({...program,[field]:false},[exact]).length,0,field);
  }
  const rejected = [
    {issued:false},{eligible:false},{reviewed:false},
    {url:'https://evil.example/product-12345.html?fixture=synthetic'},
    {url:'https://www.dfrobot.com/category-1.html?fixture=synthetic'},
    {url:'https://www.dfrobot.com/product-12345.html'},
    {url:'https://www.dfrobot.com/product-12345.html?fixture={idea}'}
  ];
  for (const edits of rejected) {
    assert.equal(app.dfrobotLinksFor({...program,products:[{...product,...edits}]},[exact]).length,0,JSON.stringify(edits));
  }
});

test('site integration shows only a matched exact-SKU link, never a generic export URL',()=>{
  const programs = app.monetization.procurementPrograms;
  const idx = programs.findIndex(p=>p.partner==='dfrobot');
  const original = programs[idx];
  try {
    programs[idx] = program;
    assert.equal(app.procurementLinksFor({bom:[{role:'Sensor',part:null}]}).length,0);
    assert.equal(app.procurementLinksFor({bom:[exact]})[0].url,product.url);
    assert.ok(!app.activeMonetizationLinks().some(x=>x.url===product.url));
    assert.ok(!app.supportFooter({bom:[exact]}).join(' ').includes(product.url));
  } finally {
    programs[idx] = original;
  }
});
