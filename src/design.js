function bill(option) {
  const rows = [];
  function add(role, quantity = 1) {
    rows.push({role, quantity, part:null});
  }
  add(option.controller);
  for (const peripheral of option.peripherals) add(peripheral);
  if (option.id === 'pod') {
    add('Independent physical mic isolation and status interlock');
    add('Speaker — blocked, no approved load');
  }
  add('Power source, protection and cable');
  add('Enclosure and mounting');
  return rows;
}

const turnExample = `// C++ logic only: no GPIO, credentials, microphone or network I/O.
enum class State { Idle, Listening, Waiting, Playing };
State step(State s, bool pressed, bool mute, bool permitted,
           bool faultOrTimeout, bool replyReady, bool done) {
  if (mute || !permitted || faultOrTimeout) return State::Idle;
  if (pressed) {
    if (s == State::Idle) return State::Listening;
    if (s == State::Listening) return State::Waiting;
    return State::Idle;
  }
  if (s == State::Waiting && replyReady) return State::Playing;
  if (s == State::Playing && done) return State::Idle;
  return s;
}
// Capture only in Listening with interlock closed and LED confirmed.
// On Idle abort transport, disable outputs, clear buffers.`;

function design(brief, option, at) {
  const pod = option.id === 'pod', cloud = brief.voice && option.id !== 'edge';
  const bom = bill(option);
  const profile = profiles.find(p => p.id === option.profile);
  const sensor = brief.methods.find(m => m.id === option.id)?.component;
  const inputs = new Set(brief.requirements.inputs.map(name => name + ' module'));
  const wiring = pod ? podWiring() : [];
  for (const p of option.peripherals) {
    if (pod && !p.endsWith(' module')) continue;
    const input = p === sensor || inputs.has(p) || /microphone/i.test(p);
    wiring.push(input ? wire(p,p,option.controller) : wire(p,option.controller,p));
  }
  const constraints = bom.map(item => ({
    link:item.role, supplyV:null, minV:null, maxV:null, peakMA:null, limitMA:null,
    driver:null, receiver:null, timingConfirmed:null, logicLevelsConfirmed:null, evidence:[]
  }));
  const power = pod ? powerScenario(profile) : {requiredW:null, ratedW:null, measured:false};
  const source = brief.requirements.functionality;
  const audio = brief.voice ? podNotes() : null;
  const hazards = [...brief.hazards];
  const schematic = pod ? [...option.flow,'BLOCKED: no approved power, mute, amplifier or speaker path'] : option.flow;
  const sourceIds = option.source ?? (pod ? [profile?.id === 'C' ? 'array' : 'kit'] :
    brief.capabilities.filter(c => option.capabilities.includes(c.id)).map(c => c.reference));
  if (pod && brief.requirements.power && !/^usb/i.test(brief.requirements.power))
    hazards.push('Reference design requires USB-C; requested power is not supported');
  if (pod && /far.field|across the room|遠距離/i.test(source)) hazards.push('Far-field requirement not validated');
  const d = {
    version:1, title:pod ? 'Open AI Voice Pod' : option.name, status:'draft',
    evidence_policy:'Concept only. No manufacturer or distributor approval. Estimates are not supplier quotes. No hardware tests or simulation. No guarantee of electrical or software compatibility, safety, operation, availability, lifetime or manufacturing results. Do not wire or power.',
    approval:{required:true, state:'pending', reviewer:null, approved_at_utc:null, published_at_utc:null},
    brief, architecture:option, schematic, bom, wiring, constraints, availableGPIO:null, power, hazards,
    procurement:[], references:sourceIds.map(id => ({id,...readings[id]})),
    notes:pod ? audio : brief.voice ? {privacy:audio.privacy, acoustics:audio.acoustics} : {},
    signal:brief.voice ? [
      'Authorized mic → front end → bounded PCM buffer → ' + (cloud ? 'TLS relay' : 'local model'),
      'Reply → format check → resampler → output stage → speaker'
    ] : option.flow,
    firmware:brief.voice ? [
      'Debounce action → state machine → interlocked capture → short RAM queue → conversation → playback.',
      'On reset, ' + (cloud ? 'lost Wi-Fi, ' : '') + 'timeout or mute, abort the turn, erase samples and require a fresh press.',
      'Confirm sample rates, slot width, signedness and channel map before enabling DMA.'
    ] : ['Initialize outputs safe → read inputs → validate range → process → update → watchdog.'],
    example:brief.voice ? turnExample : 'def tick(sample, safe, apply):\n    if sample is None or not safe(sample):\n        return False\n    apply(sample)\n    return True',
    cloud:cloud ? [
      'Proposed only: Wi-Fi → authenticated WSS → Cloudflare Worker relay → OpenAI Realtime → relay → device.',
      'Check server certificates. Authenticate each device, use short-lived sessions, keep the provider key server-side. Deny replay and rate-limit sessions.',
      'Match API and device PCM formats at the relay. Bound queues, cancel on mute, no payload logs or retries with old audio. Verify provider retention and cost before enabling.'
    ] : [brief.offline || brief.voice ? 'Local processing only; no cloud upload.' : 'No cloud by default; review consent, authentication and data format first.'],
    test_plan:[
      'Before power: obtain schematics, exact order codes and lifecycle; review rail and signal limits, idle states, pin mux, bus timing and shorts.',
      'Only after review: use supervised current-limited bring-up. Measure startup, peak load, rail droop, temperature and reset recovery against documented limits.',
      ...option.peripherals.map(p => 'Isolate and verify ' + p + ' against its approved interface; log revision and measurements.'),
      ...(brief.voice ? [
        'Verify no samples or outgoing audio on boot, mute, LED failure, reset and network loss. Confirm physical isolation independently of firmware.',
        'Use synthetic local audio first. Check underruns, resampling, latency, feedback and clipping at low gain on an approved load.',
        'Compare near/far speech, room noise, echo and false activations. Reject feedback or false capture. No paid cloud trial without approval.'
      ] : ['Inject invalid readings, disconnection and stalled inputs; verify fail-safe outputs.'])
    ],
  };
  if (brief.discovery) {
    d.approaches = architectures(brief);
    d.notes.discovery = [option.goal, option.outcome, 'Privacy: ' + option.privacy,
      'Investigate ' + option.interface + ' and ' + option.library + '. Check driver, platform, license and electrical limits.',
      'Hardware selection, power and compatibility remain open.'];
    d.firmware.unshift(option.software + ' → ' + option.flow[3]);
    d.test_plan.push('Compare ' + option.flow[0] + ' against known events and negative controls. ' + option.risk);
  }
  if (profile) d.test_plan.push(profile.test);
  d.validation = validateDesign(d,at);
  return d;
}
