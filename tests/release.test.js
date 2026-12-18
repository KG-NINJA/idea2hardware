const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const app = require('./engine');
const {ideasJA,methodsJA,voiceExample} = vm.runInContext('({ideasJA,methodsJA,voiceExample})',app);

test('both languages use the complete reference graph',()=>{
  const g=app.knowledgeGraph;
  assert.equal(Object.keys(g.nodes).length,136);
  assert.equal(g.edges.length,170);
  assert.equal(Object.keys(g.sources).length,22);
  assert.equal(Object.keys(app.applications).length,10);
  assert.equal(app.discoveryPaths.length,19);
  for (const p of app.discoveryPaths) assert.equal(methodsJA[p.id].length,6);
  assert.deepEqual(Object.keys(ideasJA),Object.keys(app.applications));
  for (const ref of Object.values(app.readings)) {
    const url = new URL(ref.url);
    assert.equal(url.protocol,'https:');
    assert.ok(!url.username && !url.password && !url.search);
  }
});

test('audio recording restrictions allow only unstored live analysis with consent',()=>{
  for (const ban of ['No audio recordings','Without audio recording','No camera or audio recordings']) {
    const b=app.discover('Where does this sound come from? '+ban,app.capabilities);
    assert.ok(b.requirements.excluded.includes('recording'));
    const choices=app.architectures(b);
    assert.equal(choices.length,2);
    assert.ok(choices.every(a=>a.privacy.includes('no storage')));
  }
  for(const ban of ['No audio capture','No audio recording or capture','Without audio recordings and capture']) {
    const denied=app.discover('Where does this sound come from? '+ban,app.capabilities);
    assert.ok(denied.requirements.excluded.includes('audio'));
    assert.equal(app.architectures(denied).length,0);
  }
});

test('a requested Bluetooth phone alert needs no cloud, but does require radio permission',()=>{
  for (const idea of ['Notify my phone via Bluetooth if the door opens. No cloud.',
    'ドアが開いたらBluetoothでスマホに通知を送信。クラウドなし。']) {
    const b=app.discover(idea,app.capabilities);
    assert.ok(b.requirements.privacy.includes('No cloud'));
    const choices=app.architectures(b);
    assert.ok(choices.length);
    assert.ok(choices.every(a=>a.connectivity==='Local Bluetooth' && a.flow[3].includes('Wireless')));
    const blocked=app.discover(idea+' No wireless.',app.capabilities);
    assert.equal(app.architectures(blocked).length,0);
  }
});

test('local Bluetooth is present throughout a design or blocked if unsupported',()=>{
  for (const text of ['Send temperature via Bluetooth. No cloud.','クラウドなしで温度をBluetoothで送信']) {
    const b=app.discover(text,app.capabilities);
    const [a]=app.architectures(b);
    assert.equal(a.connectivity,'Local Bluetooth');
    assert.ok(a.flow[3].includes('Wireless'));
    assert.ok(app.design(b,a).bom.some(row=>row.role==='Wireless'));
  }
  for (const text of ['Notify my phone via Wi-Fi if the door opens. Bluetooth for setup only. No cloud.',
    'AI voice assistant, no cloud, notify my phone via Bluetooth.']) {
    const b=app.discover(text,app.capabilities);
    assert.ok(b.requirements.conflicts.length);
    assert.equal(app.architectures(b).length,0);
  }
});

test('watering advice observes soil, not automatic irrigation',()=>{
  for(const text of [ideasJA.soil[1],'いつ水やりすればいい？','水やりの時期を知りたい']) {
    const b=app.discover(text,app.capabilities);
    const [a]=app.architectures(b);
    assert.equal(a.id,'moisture');
    assert.ok(!a.capabilities.includes('actuation'));
    assert.ok(!app.design(b,a).bom.some(row=>row.role==='Movement'));
  }
  for(const text of ['植物に自動で水やりして','植物に自動で水やりし、いつ水やりしたか知らせて。']) {
    const automatic=app.discover(text,app.capabilities);
    assert.ok(automatic.requirements.outputs.includes('Movement'));
  }
  const history=app.discover('いつ水やりしたか知らせて。',app.capabilities);
  assert.ok(!history.requirements.outputs.includes('Movement'));
});

test('measure battery level only when requested, not for every battery-powered display',()=>{
  for (const idea of ['電池の残量を表示したい','Display battery level','Battery powered display']) {
    const b=app.discover(idea,app.capabilities);
    const options=app.architectures(b);
    assert.equal(options.length,2);
    for(const a of options) {
      const d=app.design(b,a);
      assert.equal(d.bom.some(row=>row.role==='Power measurement module'),idea!=='Battery powered display');
    }
  }
});

test('observation signals go to the controller and indicators receive its output',()=>{
  for(const idea of ['水漏れを知らせて','Tell me when the door opens','電池の残量を表示したい']) {
    const b=app.discover(idea,app.capabilities);
    const options=app.architectures(b);
    assert.ok(options.length);
    for(const a of options) {
      const d=app.design(b,a);
      assert.ok(d.wiring.some(w=>w.to===a.controller && w.from===w.signal));
      assert.ok(d.wiring.some(w=>w.from===a.controller && w.to.startsWith('Visual feedback')));
      assert.ok(d.wiring.every(w=>w.gpio===null));
    }
  }
});

test('event classification can complement but never establish a bearing',()=>{
  const direction='Where does this sound come from?';
  for (const text of [direction,direction+' Tell me when the washer is done.']) {
    const b=app.discover(text,app.capabilities);
    const edges=b.discovery.graph.edges.filter(e=>e.path==='classify');
    assert.equal(edges.filter(e=>e.type==='complements').length,2);
    assert.ok(!edges.some(e=>[e.from,e.to].includes('goal:direction')));
    const classifier=app.architectures(b).find(a=>a.id==='classify');
    assert.equal(classifier?.goal,text===direction ? undefined : app.applications.cycle[0]);
  }
});

test('Japanese examples lead to relevant, sourced and unapproved suggestions',()=>{
  for(const [key,[,text]] of Object.entries(ideasJA)) {
    const b=app.discover(text,app.capabilities);
    assert.equal(b.discovery.goals[0],app.applications[key][0]);
    const choices = app.architectures(b);
    assert.ok(choices.length);
    for (const a of choices) {
      const d=app.design(b,a,new Date().toISOString());
      assert.equal(d.validation.status,'blocked');
      assert.ok(d.references.length && d.references.every(r=>r.url.startsWith('https://')));
      assert.ok(d.bom.every(r=>r.part===null));
      assert.equal(d.procurement.length,0);
      assert.match(app.markdown(d),/BLOCKED/);
      assert.equal(JSON.parse(JSON.stringify(d)).brief.requirements.functionality,text);
    }
  }
});

test('all Voice Pod variants retain unknown speaker, amplifier, GPIO and approval',()=>{
  const b=app.discover(voiceExample,app.capabilities);
  const variants=app.podOptions(b);
  assert.equal(variants.length,3);
  for (const a of variants) {
    const d=app.design(b,a,new Date().toISOString());
    assert.equal(d.power.ampW,null);
    assert.equal(d.power.speakerW,null);
    assert.equal(d.validation.status,'blocked');
    assert.equal(d.approval.state,'pending');
    assert.ok(d.wiring.every(w=>w.gpio===null));
    assert.match(app.markdown(d),/Speaker — blocked/);
    assert.ok(d.references.every(r=>r.id===(a.profile==='C'?'array':'kit')));
  }
});

test('Japanese safety signals and unknowns block construction',()=>{
  const b=app.discover('高電圧、大電流、電池、発熱、可動部の温度を表示',app.capabilities);
  for(const h of ['High voltage','High current','Battery','Thermal','Moving machinery']) assert.ok(b.hazards.includes(h));
  for(const a of app.architectures(b)) assert.equal(app.design(b,a,new Date().toISOString()).validation.status,'blocked');
});

test('a missing model leaves the default local engine available',async ()=>{
  assert.equal(await app.installedModel(),false);
  const b=await app.analyze('音の方向を知りたい',true);
  assert.equal(app.architectures(b).length,2);
});

test('optional support monetization is disclosed and cannot leak ideas',()=>{
  const links=app.activeMonetizationLinks().filter(link=>link.type==='donation');
  assert.equal(links.map(link=>link.type).join(','),'donation');
  assert.equal(links.map(link=>link.url).join(','),'https://buymeacoffee.com/kgninja');
  for(const link of links) {
    const url=new URL(link.url);
    assert.equal(url.protocol,'https:');
    assert.ok(!url.hash && !url.username && !url.password);
    for(const copy of Object.values(link.copy)) {
      assert.ok(copy.body.includes('optional') || copy.body.includes('任意'));
      assert.ok(copy.body.includes('not sent') || copy.body.includes('送信されません'));
    }
  }
  const b=app.discover(ideasJA.approach[1],app.capabilities);
  const d=app.design(b,app.architectures(b)[0]);
  const out=app.markdown(d);
  assert.match(out,/Project support: \[Support Idea2Hardware\]\(https:\/\/buymeacoffee\.com\/kgninja\)/);
  assert.match(out,/affiliate procurement links are active|optional sponsored links/);
});

test('affiliate slots stay hidden until a reviewed direct program is configured',()=>{
  const b=app.discover(ideasJA.comfort[1],app.capabilities);
  const generated=app.design(b,app.architectures(b)[0]);
  const d={...generated,bom:[{...generated.bom[0],role:'Test-only role'}]};
  assert.equal(app.procurementLinksFor(d).length,0);
  app.monetization.procurementPrograms.push({
    id:'reviewed-example',type:'affiliate',active:true,reviewed:false,url:'https://raw.githubusercontent.com/?tag=fixed-20',
    roles:[d.bom[0].role],copy:{ja:{action:'販売店で確認'},en:{action:'Check supplier'}}
  });
  assert.equal(app.procurementLinksFor(d).length,0);
  app.monetization.procurementPrograms.at(-1).reviewed=true;
  const [match]=app.procurementLinksFor(d);
  assert.equal(match.id,'reviewed-example');
  assert.equal(match.url,'https://raw.githubusercontent.com/?tag=fixed-20');
  assert.ok(!match.url.includes(ideasJA.comfort[1]));
  assert.deepEqual(Array.from(match.roles),[d.bom[0].role]);
  app.monetization.procurementPrograms.pop();
  assert.equal(app.procurementLinksFor(d).length,0);
});

test('only reviewed matching sponsored links are disclosed; exported ideas never change the static link', () => {
  const program = {
    id:'synthetic-catalog',type:'affiliate',active:true,reviewed:true,
    url:'https://merchant.example/catalog?ref=fixture%2B1&campaign=xiao%20selector',
    roles:['Synthetic dev board']
  };
  const d=app.design(app.discover(ideasJA.comfort[1],app.capabilities),
    app.architectures(app.discover(ideasJA.comfort[1],app.capabilities))[0]);
  const match={...d,bom:[{...d.bom[0],role:'Synthetic dev board'}]};
  for(const override of [{reviewed:false},{active:false},{type:'donation'},{url:'http://merchant.example/'},{url:'https://merchant.example/#tag'}]) {
    app.monetization.procurementPrograms.push({...program,...override});
    try {
      assert.equal(app.procurementLinksFor(match).length,0);
      assert.equal(app.activeMonetizationLinks().filter(i=>i.id==='synthetic-catalog').length,0);
      assert.match(app.markdown(match),/No affiliate procurement links are active/);
    } finally {
      app.monetization.procurementPrograms.pop();
    }
  }
  app.monetization.procurementPrograms.push(program);
  try {
    const other={...d,bom:[{...d.bom[0],role:'Unrelated role'}]};
    assert.equal(app.procurementLinksFor(other).length,0);
    assert.match(app.markdown(other),/No affiliate procurement links are active/);
    assert.equal(app.procurementLinksFor(match)[0].url,program.url);
    assert.match(app.markdown(match),/optional sponsored links for matching roles/);
    assert.ok(!app.markdown(match).includes(program.url));
    assert.ok(!JSON.stringify(match).includes(program.url));
  } finally {
    app.monetization.procurementPrograms.pop();
  }
});

test('XIAO link is exact, scoped, disclosed in both languages and absent from exports', () => {
  const exact='https://www.seeedstudio.com/xiao-selector?sensecap_affiliate=iqtp4in&referring_service=link';
  const b=app.discover(ideasJA.comfort[1],app.capabilities);
  const source=app.design(b,app.architectures(b)[0]);
  const design={...source,bom:[{role:'Microcontroller board',quantity:1,part:null}]};
  const hits=app.procurementLinksFor(design);
  assert.equal(hits.length,1);
  assert.equal(hits[0].url,exact);
  assert.match(hits[0].copy.ja.action,/広告リンク/);
  assert.match(hits[0].copy.en.action,/affiliate link/);
  assert.equal(app.procurementLinksFor({...design,bom:[{role:'Unrelated role'}]}).length,0);
  assert.ok(!app.markdown(design).includes(exact));
  assert.ok(!JSON.stringify(design).includes(exact));
});

test('optional first-party Atlas is shown for voice designs only, without shared user input', () => {
  const b=app.discover(voiceExample,app.capabilities);
  const d=app.design(b,app.podOptions(b)[0]);
  const [item]=app.digitalResourcesFor(d);
  assert.equal(d.brief.voice,true);
  assert.equal(item.id,'voice-failure-atlas');
  assert.equal(item.url,'https://buymeacoffee.com/kgninja/e/609826');
  assert.equal(new URL(item.url).search,'');
  assert.equal(item.sampleUrl,'https://github.com/KG-NINJA/dotchatpy/blob/main/docs/voice-device-failure-atlas-sample.md');
  assert.equal(new URL(item.sampleUrl).search,'');
  assert.match(item.copy.ja.sampleAction,/無料.*Wi-Fi接続.*IP取得/);
  assert.match(item.copy.en.sampleAction,/free Wi-Fi and IP assignment case/);
  assert.ok(!app.markdown(d).includes(item.sampleUrl));
  assert.ok(!JSON.stringify(d).includes(item.sampleUrl));
  assert.match(item.copy.ja.body,/運営者の任意購入資料/);
  assert.match(item.copy.ja.action,/9 USD/);
  assert.match(item.copy.en.body,/Optional paid material from this site/);
  assert.match(item.copy.en.action,/USD 9/);
  const baseline=JSON.stringify(d);
  assert.equal(app.digitalResourcesFor({...d,brief:{...d.brief,voice:false}}).length,0);
  assert.equal(app.digitalResourcesFor(null).length,0);
  assert.equal(JSON.stringify(d),baseline);
  assert.ok(!baseline.includes(item.url));
  assert.ok(!app.markdown(d).includes(item.url));
  assert.ok(!app.activeMonetizationLinks().includes(item));
});
