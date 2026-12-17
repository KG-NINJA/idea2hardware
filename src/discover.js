const voiceExample = 'I want a camera-free AI speaker that listens to my voice and replies using a cloud model over Wi-Fi. USB-C, no PC.';

// Nearest-example classifier: character trigrams tolerate typos and unsegmented Japanese.
function classify(text, cards) {
  const grams = s => new Set(Array.from(s.matchAll(/(?=(...))/gu), m => m[1]));
  const tokens = text.match(/[a-z0-9-]+|[^\x00-\x7f]+/gu) || [];
  const phraseText = ' ' + tokens.join(' ') + ' ';
  const vectors = tokens.filter(t => t.length >= 5).map(grams);
  return cards.filter(c => c.phrases.some(p => {
    if (/[^\x00-\x7f]/.test(p)) return text.includes(p);
    if (phraseText.includes(' ' + p + ' ')) return true;
    if (p.length < 7 || p.includes(' ')) return false;
    const features = grams(p);
    return vectors.some(v => 2 * [...features].filter(x => v.has(x)).length /
      (v.size + features.size) >= 0.64);
  }));
}

function discover(idea, cards, extra = [], suggestedGoal) {
  const parse = typeof module !== 'undefined' ? require('./requirements') : understand;
  const frame = parse(idea.normalize('NFKC').toLowerCase().replace(/[‑–]/g, '-'), suggestedGoal);
  const {positive:text,offline,excluded,conflicts,methods} = frame;
  const match = pattern => text.match(pattern)?.[0] ?? null;
  const noCamera = excluded.includes('vision');
  const exploration = frame.discovery;
  // Resolve outcomes first. Similarity is only a fallback for unmodeled requests.
  const proposed = new Set(exploration
    ? methods.filter(m => !['vision','tracking'].includes(m.id)).map(m => m.group)
    : [...classify(text,cards),...extra].map(c => c.id));
  if (exploration) {
    if (/show|display|screen|blink|表示|画面/.test(text)) proposed.add('display');
    if (/battery|usb|solar|電池/.test(text)) proposed.add('power');
    if (!offline && /wi-?fi|wireless|bluetooth|スマホ/.test(text)) proposed.add('wireless');
  }
  const relevant = cards.filter(c => (frame.inferred.includes(c.id) || proposed.has(c.id))
    && !excluded.includes(c.id) && !(c.id === 'wireless' && offline && !frame.localBluetooth)
    && !(c.id === 'tracking' && excluded.includes('tag')));
  const has = id => relevant.some(c => c.id === id);
  const voice = !exploration && has('audio') && !!match(/voice|ai speaker|smart speaker|talk|echo dot|conversation|listen|音声|声|会話|スマートスピーカー|話しかけ/);
  const inputs = relevant.filter(c => ['vision','motion','environment','tracking','distance'].includes(c.id)).map(c => c.name);
  const outputs = relevant.filter(c => ['display','actuation','wireless'].includes(c.id)).map(c => c.name);
  if (has('power') && match(/monitor power|power monitor|battery level|電力計|残量/)) inputs.push('Power measurement');
  if (has('audio') && !exploration) {
    if (voice || match(/mic|record|sound|noise|audio|録音|マイク/)) inputs.push('Microphone');
    if (voice || match(/music|play|speaker|speak|音楽|スピーカー/)) outputs.push('Speaker');
  }
  if (voice) {
    if (frame.localBluetooth)
      conflicts.push('The offline voice design does not support Bluetooth notifications');
    inputs.push('Action button', 'Physical mute');
    outputs.push('Listening light');
  }
  if (exploration) {
    if (methods.some(m => m.group === 'audio')) inputs.push('Microphone');
    frame.sensed.push(...methods.map(m => m.observation));
    if (!outputs.length && !excluded.includes('display')) outputs.push('Local indicator');
    if (!frame.actions.length) frame.actions.push('Report the observation');
  }
  // A suggested goal or a generic controller is not evidence for an observation.
  const throughWall = /\b(?:through|behind|on the other side of)[ -]+(?:(?:a|an|the|my|our|solid|concrete|brick|interior|thin|thick)[ -]+)*walls?\b|壁(?:越し|ごし|を(?:通|透|隔て)|の(?:向こう|むこう|反対側|裏)|一枚隔て)/u;
  let hold;
  if (throughWall.test(text)) {
    hold = /壁/.test(text)
      ? '壁越しに検知できる根拠がないため、構成を選べません。壁を隔てずに観測できる場所はありますか？'
      : 'Through-wall sensing is unsupported. Can you observe the event without a wall in between?';
  } else if (frame.alert && !inputs.length && !frame.sensed.length && !conflicts.length) {
    hold = /[ぁ-んァ-ン一-龯]/u.test(text)
      ? '何がどう変化したら知らせますか？ 観測する対象が決まるまで構成を選べません。'
      : 'What specific change should trigger the notification? Choose an observation before an architecture.';
  }
  if (hold) conflicts.push(hold);
  const hazards = [
    [/battery|lithium|li-ion|電池|バッテリ/, 'Battery'],
    [/mains|wall outlet|(?:100|110|120|220|230|240)\s*v|商用電源|コンセント/, 'Mains'],
    [/high[- ]voltage|高電圧|高圧|(?:\d{3,}|[5-9]\d)\s*v\b/, 'High voltage'],
    [/high[- ]current|大電流|(?:\d{2,}|[2-9])\s*a\b/, 'High current'],
    [/moving machinery|rotating|blade|機械の動作|可動部|回転機械|工作機械/, 'Moving machinery'],
    [/heat|thermal|hot|発熱|加熱|高温|熱暴走/, 'Thermal']
  ].filter(([rx]) => rx.test(text)).map(([, label]) => label);
  if (voice || has('actuation')) hazards.push('Thermal / peak load');
  if (has('actuation') && !hazards.includes('Moving machinery')) hazards.push('Moving machinery');
  const unique = list => [...new Set(list)];
  const requirements = {
    outcome:frame.outcome || null, subject:frame.subject, timing:frame.timing,
    phenomena:exploration ? unique(methods.map(m => m.phenomenon)) : unique([...frame.phenomena,...relevant.map(c => c.physical)]),
    sensed:unique(exploration ? frame.sensed : [...frame.sensed,...inputs]),
    actions:unique([...frame.actions,...outputs]),
    excluded, conflicts,
    functionality: idea.trim(), inputs, outputs,
    environment: frame.location,
    connectivity: frame.localBluetooth ? 'Local Bluetooth' : offline ? 'Local only' : [...new Set(text.match(/wi-?fi|cloud|bluetooth|lora|internet|wireless|無線|クラウド/g))].join(' + ') || (frame.alert && frame.remote ? 'Phone link TBD' : null),
    power: match(/usb[- ]?c|usb|battery|solar|mains|電池|バッテリー?|電源/),
    privacy: [noCamera && 'No camera', offline && 'No cloud', excluded.includes('recording') && 'No recording', excluded.includes('audio') && 'No microphone', match(/private|privacy/)].filter(Boolean).join(' · ') || null,
    budget: match(/(?:[$¥€]|usd\s*)\s*\d[\d,.]*|\d[\d,.]*\s*(?:usd|円|dollars?)/),
  };
  const questions = [];
  if (hold) questions.push(...conflicts);
  else if (conflicts.length) questions.push('Which requirement should take priority? ' + conflicts.join('; '));
  else if (exploration) questions.push(...exploration.questions);
  else if (frame.identify) questions.push('Should any approach trigger the event, or only the specific subject?');
  else if (!inputs.length && !outputs.length) questions.push('What should the device sense or do?');
  else if (voice && !offline && !match(/cloud|クラウド|realtime/)) questions.push('May audio leave the device, or must it work offline?');
  else if (!requirements.power) questions.push('Will it be plugged in or run on a battery?');
  if (frame.alert && !frame.remote && !offline && !conflicts.length)
    questions.push('A local light is proposed. Do you need a phone notification instead?');
  if (voice && excluded.includes('recording'))
    questions.push('Is live audio processing without storage permitted? Do not capture or transmit until confirmed.');
  const brief = {voice, offline, methods, requirements, hazards, questions, capabilities: relevant};
  if (exploration) {
    const {goals,facts,optional,graph} = exploration;
    brief.discovery = {goals,facts,optional,graph};
  }
  return brief;
}

if (typeof module !== 'undefined') module.exports = {discover, voiceExample};
