function aboveBudget(budget,cost) {
  const usd = budget?.replaceAll(',','').match(/(?:[$]|usd)\s*([\d.]+)|([\d.]+)\s*(?:usd|dollars?)/);
  return !!usd && cost > Number(usd[1] || usd[2]);
}

function architectures(brief) {
  const {requirements: req, capabilities, voice, offline} = brief;
  if (req.conflicts?.length) return [];
  if (!req.inputs.length && !req.outputs.length) return [];
  const ids = capabilities.map(c => c.id);
  const target = brief.hazards.includes('Mains') ? 'STOP: require a reviewed external low-voltage source' : req.power || (voice ? 'USB-C' : 'Low-voltage DC');
  const network = offline && req.connectivity !== 'Local Bluetooth' ? 'Offline' : req.connectivity || (voice ? 'Wi-Fi' : 'Local bus');
  const options = [];
  function propose(id, name, controller, peripherals, software, difficulty, risk, estimates, connectivity) {
    const cost = estimates.reduce((sum, value) => sum + value, 0);
    const budgetReview = aboveBudget(req.budget,cost) ? ['Allowance exceeds your USD budget'] : [];
    const outputs = req.outputs.filter(o => connectivity !== 'Offline' || o !== 'Wireless');
    const required = ids.filter(i => connectivity !== 'Offline' || i !== 'wireless');
    options.push({
      id, name, controller, peripherals, capabilities: required, connectivity,
      power: target + ' → protected input → regulated logic + isolated load branch (ratings pending)',
      software, difficulty, risk,
      missing: ['Exact board revision and pin map', 'Electrical limits, peak current and supplier quotes',
        ...budgetReview, ...brief.questions, ...brief.hazards.map(h => h + ' review')],
      estimate: {currency:'USD', value:cost, controller:estimates[0], peripherals:estimates[1],
        powerAndMechanical:estimates[2], basis:'Engineering allowances, not quotes; excludes shipping, tax and service costs'},
      flow: [req.inputs.join(' + ') || 'Application', controller, software, outputs.join(' + ') || 'Local log']
    });
  }
  const extras = capabilities.filter(c => !['audio','wireless','power'].includes(c.id))
    .map(c => c.name + ' module');
  if (brief.discovery) {
    for (const method of brief.methods) {
      const outputs = req.outputs.length ? req.outputs : ['Local event'];
      const host = ['bearing','classify'].includes(method.id) ? 'Local computer' :
        method.id === 'onboard' ? 'Compatible control host (TBD)' : 'Microcontroller board';
      propose(method.id,method.name,host,[method.component,...outputs],method.software,
        method.difficulty,method.risk,method.allowance,network);
      const option = options.at(-1);
      option.capabilities = [method.group,...ids.filter(id => ['display','power','actuation','wireless'].includes(id))];
      option.flow[0] = method.observation;
      option.flow[3] = outputs.join(' + ');
      option.goal = method.goals.join(' / ');
      option.outcome = method.method;
      option.privacy = method.privacy + (outputs.includes('Wireless') ? '; protect transmitted event data' : '');
      if (method.group === 'audio' && req.excluded.includes('recording'))
        option.privacy += '; no storage, live processing requires consent';
      option.power = target + ' · ' + method.energy + ' · supply and peaks unverified';
      option.interface = method.bus;
      option.library = method.library;
      option.source = method.source;
      option.candidate = method.candidate ?? null;
      if (req.subject && ['motion','distance','pressure','audio'].includes(method.id)) option.missing.push('Cannot establish identity');
      if (method.id === 'tracking') option.missing.push('A tag read alone does not prove travel direction');
    }
    return options;
  }
  if (voice && !offline) {
    propose('pod','Push to talk','ESP32-S3 voice kit',
      ['Dual digital microphones','Onboard audio processor + amplifier','Speaker','Button + mute + LED', ...extras],
      'Half-duplex audio → cloud relay','Moderate',
      'One person speaks at a time. Simplifies echo control; network loss stops replies.',
      [20,25,15], 'Wi-Fi → TLS relay');
    propose('codec','Two-mic front end','Renesas RA6W1 custom board',
      ['Dual microphones','Stereo codec','Speaker','Button + mute + LED', ...extras],
      'Synchronized capture → echo cancellation → cloud relay','Advanced',
      'Potentially better across a room; needs clock alignment, a custom carrier and acoustic tuning.',
      [20,50,25], 'Wi-Fi → TLS relay');
  }
  if (voice) {
    propose('edge','Local speech engine','Linux single-board computer',
      ['USB microphone array','Powered speaker','Button + mute + LED', ...extras],
      'Local speech recognition → local model → speech synthesis','Advanced',
      'No audio upload. Benchmark memory, heat, latency and model license before choosing a board.',
      [85,65,35], 'Offline');
  } else {
    const modules = capabilities.filter(c => c.id !== 'power').map(c => c.name + ' module');
    if (req.inputs.includes('Power measurement')) modules.push('Power measurement module');
    propose('mcu','Event-driven device','Microcontroller board',modules,
      'Read → threshold → action','Moderate',
      'Small firmware footprint; check memory and response time under peak load.', [15,modules.length*12,10], network);
    propose('linux','Programmable gateway','Linux single-board computer',modules,
      'Device drivers → Python service → local events','Intermediate',
      'Easier to update, but boot time, heat and storage failure matter.', [65,modules.length*12,25], network);
  }
  return options;
}
if (typeof module !== 'undefined') module.exports = architectures;
