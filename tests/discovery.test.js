const test = require('node:test');
const assert = require('node:assert/strict');
const cards = require('../src/capabilities');

test('ten distinct, teachable capability groups', () => {
  assert.equal(new Set(cards.map(c => c.id)).size, 10);
  for (const card of cards) {
    for (const field of ['physical','applications','examples','limits','basis','phrases'])
      assert.ok(card[field].length);
  }
});
const {discover, voiceExample} = require('../src/discover');
const pod = discover(voiceExample, cards);
test('voice prompt: negative camera constraint, no product input', () => {
  assert.equal(pod.voice, true);
  assert.ok(!pod.capabilities.some(c => c.id === 'vision'));
  assert.equal(pod.requirements.privacy, 'No camera');
  assert.equal(pod.requirements.power, 'usb-c');
  assert.equal(pod.requirements.budget, null);
  assert.equal(pod.questions.length, 0);
});
test('Japanese and approximate matches, ambiguous input stays open', () => {
  const x = discover('屋外の温度を電池で表示。予算5000円', cards);
  assert.deepEqual(x.requirements.inputs, ['Environment']);
  assert.equal(x.requirements.budget, '5000円');
  assert.ok(x.hazards.includes('Battery'));
  assert.equal(discover('show temprature', cards).requirements.inputs[0], 'Environment');
  assert.equal(discover('some gadget', cards).questions.length, 1);
});
const architectures = require('../src/architectures');
test('approaches respect local-only and distinguish authority of estimates', () => {
  assert.equal(architectures(pod).length, 3);
  const offline = architectures(discover('offline voice speaker', cards));
  assert.deepEqual(offline.map(a => a.id), ['edge']);
  assert.deepEqual(architectures(discover('thing', cards)), []);
  const designs = architectures(discover('display plant humidity', cards));
  assert.equal(designs.length, 2);
  assert.ok(designs.every(a => a.peripherals.includes('Environment module') && a.estimate.basis.includes('not quotes')));
});
const {powerScenario, podWiring} = require('../src/pod');
const {validateDesign, freshness} = require('../src/validate');
const at = '2026-12-17T09:00:00Z';
test('power allowance includes amp losses and margin, not a supply recommendation', () => {
  const p = powerScenario();
  assert.equal(p.requiredMA, 1187.5);
  assert.equal(p.ratedW, null);
  assert.equal(podWiring().every(w => w.gpio === null), true);
});
test('unsafe synthetic connections cannot pass', () => {
  const w = {signal:'data', gpio:4, needsPin:true, bus:'I2C0', address:24};
  const d = validateDesign({power:{...powerScenario(),ampW:10,speakerW:1}, hazards:['Battery'], bom:[{role:'driver',part:null}],
    availableGPIO:[5], wiring:[w,w], constraints:[{supplyV:5,minV:2,maxV:3.3,peakMA:200,limitMA:50,
      driver:'I2S',receiver:'I2S'}]},at);
  assert.equal(d.status,'blocked');
  for (const check of ['identity','lifecycle','evidence','voltage','current','interface','gpio','bus','power','safety'])
    assert.ok(d.findings.some(f => f.check === check),check);
  assert.ok(d.findings.some(f => f.reason.includes('Amplifier')));
});
test('future, missing, stale and invalid timestamps fail closed', () => {
  for (const t of [null,'invalid','2026-12-18T00:00:00Z','2026-12-15T00:00:00Z'])
    assert.equal(freshness(t, at, 1), false);
  assert.equal(freshness(at, at, 1), true);
});
const engine = require('./engine');
function build(brief, index = 0) {
  return engine.design(brief, architectures(brief)[index], at);
}
test('draft exports preserve evidence and never inject Markdown from ideas', () => {
  const d = build(discover(voiceExample + ' <img src=x> [bad](url)\n# bad',cards));
  const md = engine.markdown(d);
  assert.doesNotMatch(md,/<img|\[bad\]|\n# bad/);
  assert.equal(JSON.parse(JSON.stringify(d)).approval.state,'pending');
});
test('constrained projects raise targeted holds', () => {
  const b = discover('A 230 V mains battery heating motor for plant care, high current', cards);
  for (const h of ['Battery','Mains','High voltage','High current','Moving machinery','Thermal'])
    assert.ok(b.hazards.includes(h));
  assert.ok(architectures(discover('show temperature under $10',cards))[0].missing.some(s => s.includes('budget')));
  assert.equal(discover('speaker for music, no cloud',cards).voice,false);
  assert.equal(discover('offline voice speaker without internet',cards).capabilities.some(c => c.id === 'wireless'),false);
});
test('the offline alternative does not inherit wireless from the original cloud idea', () => {
  const edge = build(pod,2);
  assert.equal(edge.architecture.connectivity, 'Offline');
  assert.ok(!edge.architecture.capabilities.includes('wireless'));
  assert.doesNotMatch(edge.schematic.join(' '),/wireless|wi-fi|cloud/i);
  assert.doesNotMatch(edge.firmware.join(' '),/wi-fi/i);
});
test('optional model is constrained to known labels and cannot override privacy', async () => {
  const idea = 'Voice assistant without Wi-Fi or internet, no camera';
  let response = '["wireless","vision","display"]';
  let destroyed = 0;
  engine.LanguageModel = {
    availability:async () => 'available',
    create:async () => ({prompt:async () => response,destroy:() => destroyed++})
  };
  try {
    const assisted = await engine.analyze(idea,true);
    assert.ok(assisted.capabilities.some(c => c.id === 'display'));
    assert.ok(!assisted.capabilities.some(c => ['wireless','vision'].includes(c.id)));
    assert.deepEqual(architectures(assisted).map(a => a.id), ['edge']);
    response = '["not-a-label"]';
    assert.equal((await engine.analyze(idea,true)).method, 'Local requirements + capability rules');
    assert.equal(destroyed,2);
  } finally {
    delete engine.LanguageModel;
  }
});
test('event and identity are not interchangeable', () => {
  const b = discover('I want to know when my dog approaches the entrance.',cards);
  assert.equal(b.requirements.subject,'my dog');
  assert.equal(b.requirements.environment,'entrance');
  assert.ok(b.requirements.actions.includes('Event notification'));
  assert.ok(b.requirements.sensed.some(x => x.includes('Distance')));
  assert.deepEqual(architectures(b).map(x => x.id),['motion','distance','pressure','audio','vision','tracking']);
  assert.ok(architectures(b)[0].missing.includes('Cannot establish identity'));
  for (const a of architectures(b))
    assert.equal(a.flow.join(' → ').split('Visual feedback').length,2);
  assert.ok(!b.capabilities.some(c => c.id === 'vision'));
  const local = discover('Tell me within 200 ms when my cat comes near, no camera and no internet',cards,[cards[1]]);
  assert.equal(local.requirements.timing,'within 200 ms');
  assert.deepEqual(architectures(local).map(x => x.id),['motion','distance','pressure','audio']);
  assert.ok(discover('玄関に犬が近づいたら知らせて。カメラなし',cards).methods.every(m => m.id !== 'vision'));
});
test('ambiguity asks for input, conflicts stop selection', () => {
  for (const text of ['Something useful','No camera but use a camera','Offline voice assistant using cloud AI',
                      'Listen to me without a microphone','Show temperature offline and notify my phone']) {
    const b = discover(text,cards);
    assert.ok(b.questions.length,text);
    assert.deepEqual(architectures(b),[],text);
  }
  const live = discover('Near-field AI speaker, no recording',cards);
  assert.ok(live.requirements.privacy.includes('No recording'));
  assert.ok(live.voice && live.requirements.inputs.includes('Microphone'));
  assert.equal(live.methods.length,0);
  assert.ok(live.questions.some(q => q.includes('without storage')));
});
test('different event, action, power and notification requirements do not require product names', () => {
  const local = discover('Blink when the basement floods, battery powered, offline', cards);
  assert.ok(local.requirements.sensed.includes('Wet / dry transition'));
  assert.ok(local.requirements.actions.includes('Change a visible indicator'));
  assert.equal(local.requirements.power,'battery');
  assert.equal(local.requirements.connectivity,'Local only');
  const remote = discover('Notify my phone within 2 seconds when my plants freeze outdoors',cards);
  assert.ok(remote.requirements.sensed.includes('Temperature'));
  assert.equal(remote.requirements.environment,'outdoors');
  assert.equal(remote.requirements.timing,'within 2 seconds');
  assert.deepEqual(remote.requirements.outputs,['Wireless']);
});
test('component families have an interface, constraints and official reading', () => {
  for (const c of cards) {
    for (const f of ['principle','interfaces','electrical']) assert.ok(c[f]);
    assert.ok(engine.readings[c.reference].url.startsWith('https://'));
    assert.ok(c.component.family);
  }
});

const {applications,knowledgeGraph} = require('../src/graph');
test('all graph relationships resolve to sourced, limited concepts, not product approvals', () => {
  const {nodes,edges,sources} = knowledgeGraph;
  const types = new Set(Object.values(nodes).map(n => n.type));
  for (const type of ['application','goal','phenomenon','observation','method','capability',
                      'component_type','interface','software_library']) assert.ok(types.has(type),type);
  for (const e of edges) {
    assert.ok(nodes[e.from] && nodes[e.to]);
    for (const key of ['type','explanation','source','evidence_status','confidence','limitations'])
      assert.ok(e[key].length,key);
    assert.ok(['design hypothesis','engineering example'].includes(e.evidence_status));
    for (const ref of e.source) {
      const source = sources[ref];
      assert.ok(source.url.startsWith('https://'));
      assert.ok(Number.isFinite(Date.parse(source.retrieved_at_utc)));
      assert.match(source.source_data_hash_sha256,/^[a-f0-9]{64}$/);
    }
  }
});
test('every browsable application reaches its goal and exports a consistent, blocked design', () => {
  for (const [title,idea] of Object.values(applications)) {
    const brief = discover(idea,cards);
    assert.deepEqual(brief.discovery.goals,[title]);
    const options = architectures(brief);
    assert.ok(options.length);
    for (const [index,a] of options.entries()) {
      const d = build(brief,index);
      for (const field of ['outcome','peripherals','difficulty','power','privacy','risk','interface','library'])
        assert.ok(a[field].length,field);
      assert.equal(a.estimate.value,a.estimate.controller+a.estimate.peripherals+a.estimate.powerAndMechanical);
      assert.equal(d.validation.status,'blocked');
      assert.equal(d.approval.state,'pending');
      assert.equal(d.validation.hardware_tested,false);
      assert.equal(d.validation.simulated,false);
      assert.ok(d.bom.some(item => item.role === a.peripherals[0]));
      assert.ok(d.wiring.every(w => w.gpio === null));
      const parsed = JSON.parse(JSON.stringify(d));
      assert.equal(parsed.approaches.length,options.length);
      const md = engine.markdown(d);
      assert.ok(md.includes('Compare approaches'));
      assert.ok(md.includes('Relationships'));
      for (const id of a.source) assert.ok(md.includes(parsed.brief.discovery.graph.sources[id].url));
    }
  }
});
test('five everyday problems work even with all component and similarity phrases removed', () => {
  const blank = cards.map(c => ({...c,phrases:[]}));
  for (const [idea,ids] of [
    ['I want to know whether my dog is approaching the entrance.',['motion','distance','pressure','audio','vision','tracking']],
    ['I want to know whether a room feels uncomfortable.',['temperature','humidity','co2','air','light']],
    ['I want to know where a sound comes from.',['bearing','onboard']],
    ['Tell me when the washing machine is done. No microphone.',['vibration']],
    ['Warn me if a puddle forms beneath the sink.',['water']]
  ]) {
    const b = discover(idea,blank);
    assert.deepEqual(architectures(b).map(a => a.id),ids);
    for (const key of ['phenomena','sensed','actions']) assert.ok(b.requirements[key].length);
    assert.ok(b.requirements.outcome);
  }
});
test('relations, not a single matching noun, determine what to observe', () => {
  for (const [idea,goal] of [
    ['Where is that rattling coming from?','direction'],
    ['What side is the buzz on?','direction'],
    ['音がどの方向から聞こえるか知りたい','direction'],
    ['The office gets muggy after lunch','comfort'],
    ['部屋の居心地が悪い','comfort'],
    ['My puppy is heading to the front door','approach'],
    ['Tell me when the dryer goes quiet','cycle'],
    ['Is somebody in the office?','presence']
  ]) assert.deepEqual(discover(idea,cards).discovery.goals,[applications[goal][0]],idea);
  assert.equal(discover('A room',cards).discovery,undefined);
  assert.equal(discover('play a sound',cards).discovery,undefined);
  const b = discover('Which way is the buzzing coming from? No recording.',cards);
  assert.equal(b.discovery.optional[0].id,'classify');
  assert.ok(architectures(b).every(a => a.id !== 'classify' && a.privacy.includes('no storage')));
  assert.ok(b.questions.some(q => q.includes('without storage')));
  assert.match(engine.markdown(build(b)),/Classification alone cannot locate/);
});
test('privacy constraints prune the graph, hardware list and alternatives together', () => {
  const b = discover('My pet walks toward the gate without a camera, microphone or tag.',cards);
  assert.deepEqual(architectures(b).map(a => a.id),['motion','distance','pressure']);
  for (const e of b.discovery.graph.edges) assert.ok(!['vision','audio','tracking'].includes(e.path));
  for (const key of ['vision','sound','tracking']) assert.equal(b.discovery.graph.sources[key],undefined);
  assert.ok(!build(b).bom.some(i => /mic|camera|rfid/i.test(i.role.replace('Microcontroller',''))));
  const blocked = discover('Where is that noise coming from? No microphones.',cards);
  assert.ok(blocked.requirements.conflicts.length);
  assert.deepEqual(architectures(blocked),[]);
  assert.deepEqual(blocked.discovery.optional,[]);
});
test('grouped camera and capture exclusions apply to every proposed design and graph path', () => {
  for (const clause of [
    'カメラもマイクもタグも使わないで', 'カメラとマイクは使わずに', '撮影や集音はしないで',
    'カメラは使いたくない。音も拾わないで', '人の姿を映さず、周囲の音は一切拾いたくない',
    'no camera or audio capture', 'no audio capture or cameras', 'without capturing audio or using a camera',
    'I don’t want to use a camera or a microphone', 'cameras and mics are not allowed'
  ]) {
    const b = discover('犬が玄関に近づいたら教えて。' + clause,cards,cards);
    const req = b.requirements;
    assert.ok(req.excluded.includes('vision') && req.excluded.includes('audio'),clause);
    const allowed = ['motion','distance','pressure'];
    if (!clause.includes('タグ')) allowed.push('tracking');
    assert.deepEqual(architectures(b).map(a=>a.id),allowed,clause);
    assert.ok(b.discovery.graph.edges.every(e=>allowed.includes(e.path)));
    for (const [index] of architectures(b).entries()) {
      const d = build(b,index);
      assert.ok(d.approaches.every(a=>allowed.includes(a.id)));
      assert.ok(!d.bom.some(item=>/camera|microphone/i.test(item.role)));
      assert.doesNotMatch(engine.markdown(d),/Optional visual recognition|Audio detection/);
    }
  }
});
test('capture, storage and transmission are separate permissions in Japanese', () => {
  const cycle = discover('洗濯機が終わったらスマホに知らせて。周りの音は一切拾いたくない。',cards);
  assert.deepEqual(architectures(cycle).map(a=>a.id),['vibration']);
  const direction = '音がどこから聞こえるか知りたい。';
  const live = discover(direction + '録音はせず、外部に送信しないで。',cards);
  assert.deepEqual(live.requirements.excluded,['recording','cloud']);
  assert.equal(architectures(live).length,2);
  assert.ok(architectures(live).every(a=>a.privacy.includes('no storage') && a.connectivity==='Offline'));
  const blocked = discover(direction + '集音はしないで。',cards);
  assert.deepEqual(architectures(blocked),[]);
  assert.deepEqual(blocked.discovery.optional,[]);
  const mixed = discover('犬が玄関に近づいたら教えて。カメラを使わない。カメラを使って犬を識別したい。',cards);
  assert.ok(mixed.requirements.conflicts.length);
  assert.deepEqual(architectures(mixed),[]);
});
test('fallback and installed model hints cannot restore excluded inputs', async () => {
  const idea = 'カメラを使わずに、マイクも使わずに、犬が何をしているか知りたい。';
  engine.LanguageModel = {availability:async ()=>'available',create:async()=>({
    prompt:async()=>JSON.stringify({goal:'direction',capabilities:['audio','vision']}),destroy(){}
  })};
  try {
    for (const b of [discover(idea,cards,cards),await engine.analyze(idea,true)]) {
      assert.ok(!b.capabilities.some(c=>['audio','vision'].includes(c.id)));
      assert.ok(!architectures(b).some(a=>a.capabilities.some(id=>['audio','vision'].includes(id))));
      assert.equal(engine.podOptions(b).length,0);
    }
  } finally { delete engine.LanguageModel; }
});
test('unsupported wall conditions block fallback, recognized goals, voice and model hints', () => {
  for (const idea of [
    'I want to detect movement through a wall.', 'Through-wall motion detection',
    'My dog approaches the entrance behind a brick wall',
    'Voice assistant that hears me through walls', '壁越しに人の動きを検知したい。',
    '壁の向こうで犬が玄関に近づいたら教えて', '壁を隔てて音の方向を知りたい'
  ]) {
    for (const b of [discover(idea,cards),discover(idea,cards,cards,'presence')]) {
      assert.ok(b.requirements.conflicts.length,idea);
      assert.match(b.questions.join(' '),/Through-wall|壁越し/);
      assert.deepEqual(architectures(b),[]);
      assert.equal(engine.podOptions(b).length,0);
    }
  }
  assert.ok(architectures(discover('Wall-mounted motion detector',cards)).length);
  assert.ok(architectures(discover('壁に設置して犬が玄関に近づいたら知らせたい',cards)).length);
});
test('a notification output is not itself a measurement', async () => {
  for (const idea of ['I want to know when something changes in a room.','部屋で何か変化があったら知りたい。']) {
    const b = discover(idea,cards);
    assert.ok(b.requirements.conflicts.length);
    assert.match(b.questions[0],/specific change|何がどう/);
    assert.deepEqual(architectures(b),[]);
  }
  assert.ok(architectures(discover('部屋の温度が変わったら知らせて',cards)).length);
  engine.LanguageModel = {availability:async ()=>'available',create:async()=>({
    prompt:async()=>JSON.stringify({goal:'comfort',capabilities:['environment']}),destroy(){}
  })};
  try {
    const b = await engine.analyze('I want to know when something changes in a room.',true);
    assert.ok(b.requirements.conflicts.length);
    assert.equal(engine.architectures(b).length,0);
  } finally { delete engine.LanguageModel; }
});
test('on-device suggestions use the same constrained graph and cannot replace a recognized goal',async () => {
  engine.LanguageModel = {availability:async () => 'available', create:async () =>
    ({prompt:async () => JSON.stringify({goal:'direction',capabilities:[],subject:'invented'}),destroy(){}})};
  try {
    const a = await engine.analyze('Trace this strange disturbance without a microphone',true);
    assert.equal(a.requirements.subject,null);
    assert.equal(engine.architectures(a).length,0);
    const b = await engine.analyze('Why is the office stuffy?',true);
    assert.equal(b.discovery.goals[0],applications.comfort[0]);
  } finally { delete engine.LanguageModel; }
});
