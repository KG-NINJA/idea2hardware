const profiles = [
  {id:'A', name:'Minimum-cost near-field', controller:'XIAO ESP32S3 + ReSpeaker Lite',
    cost:[25,15,20], load:[400,200,100,1],
    processing:'Press to speak → alternate capture and reply',
    expectation:'Aim for one person at a desk. Lowest target cost, not proven cheapest. No interruption during playback.',
    risk:'Turn-taking avoids overlap but does not solve room echo. No far-field promise.',
    test:'Confirm that playback disables capture and that a new press is required after room decay.'},
  {id:'B', name:'Balanced room speaker', controller:'XIAO ESP32S3 + ReSpeaker Lite',
    cost:[25,25,40], load:[400,250,150,1.5],
    processing:'Dual microphones → synchronized echo reference → speech detection',
    expectation:'Aim for conversational use in a room, with an isolated speaker chamber and interruptible replies only after echo tests.',
    risk:'Echo cancellation needs a synchronized copy of playback. Fall back to alternating turns if it fails.',
    test:'Measure residual echo, feedback and missed speech during simultaneous speech and playback across room positions.'},
  {id:'C', name:'Advanced four-mic array', controller:'XIAO ESP32S3 + XVF3800 array family',
    cost:[80,35,55], load:[400,450,200,1.5],
    processing:'Four microphones → directional processing → echo control → speech detection',
    expectation:'Study directional pickup and competing voices. A different array, not a plug-in replacement for Lite.',
    risk:'Requires its own host interface, firmware, mechanical layout and power review. No range or accuracy claim.',
    test:'Confirm array firmware mode and channel semantics, then compare speech at different angles with the two-mic baseline.'}
];

function podOptions(brief) {
  if (!brief.voice || brief.offline || brief.requirements.conflicts.length) return [];
  const base = architectures(brief).find(a => a.id === 'pod');
  if (!base) return [];
  return profiles.map(p => {
    const [controller,peripherals,powerAndMechanical] = p.cost;
    const value = controller + peripherals + powerAndMechanical;
    const array = p.id === 'C';
    const estimate = {...base.estimate,controller,peripherals,powerAndMechanical,value};
    const modules = base.peripherals.filter(x => x.endsWith(' module'));
    const missing = base.missing.filter(x => !x.includes('USD budget'));
    if (brief.requirements.power && !/^usb/i.test(brief.requirements.power)) missing.push('Reference requires USB-C instead of the requested power source');
    if (aboveBudget(brief.requirements.budget,value)) missing.push('Allowance exceeds your USD budget');
    return {...base,profile:p.id,name:p.id + ' · ' + p.name, controller:p.controller,
      peripherals:[array ? 'Four-mic array' : 'Dual microphones','Output stage and matched load',
        'Action + independent mute + listening light',...modules],
      missing, estimate, risk:p.risk, difficulty:p.id === 'A' ? 'Moderate' : 'Advanced',
      power:'USB-C → protected input → reviewed rails (pending)',
      software:p.processing, flow:[p.controller,p.processing,'Wi-Fi relay → reply → blocked speaker']};
  });
}
