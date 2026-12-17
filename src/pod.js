function powerScenario(profile) {
  // Input-equivalent engineering allowances; do not double-count speaker output.
  const inputV = 5, [controllerMA,frontEndMA,peripheralMA,targetOutputW] = profile?.load ?? [400,200,100,1];
  const efficiency = 0.8, margin = 0.25;
  const amplifierW = targetOutputW / efficiency;
  const subtotalW = inputV * (controllerMA + frontEndMA + peripheralMA) / 1000 + amplifierW;
  const requiredW = subtotalW * (1 + margin);
  return {
    basis: 'Engineering scenario only, not component ratings or measured peaks. 5 V is a planning assumption.',
    inputV, controllerMA, frontEndMA, peripheralMA, targetOutputW, efficiency, amplifierW,
    subtotalW, margin, requiredW, requiredMA: requiredW * 1000 / inputV,
    formula: '5 V × (' + [controllerMA,frontEndMA,peripheralMA].join(' + ') + ') mA / 1000 + ' + targetOutputW + ' W / 0.8; add 25% reserve. Excludes unbounded transients.',
    ampW:null, speakerW:null, speakerOhms:null, minLoadOhms:null,
    ratedW: null, measured: false
  };
}

function podNotes() {
  return {
    objective: ['PC-free, camera-free conversation over Wi-Fi. USB-C prototype. No always-on recording.'],
    evidence: ['No verified revision, approved speaker, load rating, GPIO, power path or independent mute.'],
    acoustics: [
      'Begin near-field with alternating speech and playback. Disable capture during playback and wait for room decay before rearming.',
      'Keep mic ports clear, gasket the speaker, isolate vibration and separate the speaker cavity from the microphones. Check feedback at each gain step.',
      'For far-field trials, synchronize playback reference and capture before acoustic echo cancellation (AEC); then suppress noise and detect speech only inside an authorized turn. Test double talk, clipping and false triggers.'
    ],
    privacy: [
      'Boot, reset, fault and shutdown: disable capture and output, wipe volatile audio, close sockets. No camera, wake word, local files or background upload.',
      'Physical mute must interrupt microphone power or data independently of software. The kit button alone does not prove this. Require hardware-linked indication and a fresh action after unmute.',
      'First press starts one indicated turn after consent. Next press ends capture and requests a response; mute, timeout or cancel aborts. Do not buffer offline.'
    ],
    limitations: [
      'Do not wire or energize. Require documented amplifier, load and power limits.',
      'Confirm USB-C source advertisement, cable, inrush, brownout behavior, regulator headroom and worst-case temperature. No power supply selected.',
      'Confirm audio processor firmware, sample format, clock ownership and actual pins. Do not copy a DevKitC pinout onto XIAO. Reserve expansion only after checking pull-ups and free pins.',
      'Hardware mute path, network consent, audio retention policy, provider terms, cost and test results are unresolved.'
    ]
  };
}

function wire(signal, from, to, needsPin = true) {
  return {signal, from, to, needsPin, gpio:null, bus:null, address:null};
}

function podWiring() {
  return [wire('Speaker — blocked','Unverified amplifier','No approved load',false)];
}

if (typeof module !== 'undefined') module.exports = {powerScenario, podWiring, podNotes, wire};
