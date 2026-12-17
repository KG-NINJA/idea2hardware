// Each path is a design hypothesis. Its readings are examples, not compatibility evidence.
const applications = {
  approach: ['Notice an approach', 'Tell me when my dog heads towards the front door.', 'Would any visitor count, or must it be your own pet?'],
  presence: ['Know a place is occupied', 'Is someone still sitting at my desk?', 'Does a stationary person need to count?'],
  comfort: ['Explain room discomfort', 'Why does my office feel stuffy by lunchtime?', 'Which symptom matters most: warmth, dampness, stale air, dust or glare?'],
  direction: ['Point to a sound', 'Where is that rattling coming from?', 'Do you need a bearing or a precise position? Are there multiple sources?'],
  spill: ['Catch a leak early', 'Warn me if a puddle forms beneath the sink.', 'Where would the first drops collect?'],
  cycle: ['Notice a machine finishing', 'Tell me when the washing machine is done.', 'How long can it pause during a normal cycle?'],
  soil: ['Know when plants need water', 'My basil keeps wilting. When should I water it?', 'Which plant, soil and pot size?'],
  opening: ['Notice an opening', 'Tell me if the fridge is left ajar.', 'How long may it stay open?'],
  sound: ['Recognize an audible event', 'Let me know when the doorbell rings.', 'Is any loud sound enough or only the intended event?'],
  temperature: ['Watch for a temperature change', 'Show me when the freezer gets too warm.', 'Which temperature range and location matter?']
};

const discoveryPaths = [
  {
    id:'motion', goals:['approach','presence'], group:'motion', name:'Motion detection',
    phenomenon:'Changing infrared energy', observation:'Movement across a zone',
    method:'Watch for a warm body crossing the field of view.', component:'Passive infrared detector',
    bus:'Digital input', library:'Arduino digitalRead', source:['motion'], software:'Debounce changes',
    risk:'Stationary subjects can disappear. A passing person can trigger it.', privacy:'Movement events only',
    energy:'Can wake a sleeping controller', difficulty:'Simple', allowance:[15,8,10]
  },
  {
    id:'distance', goals:['approach'], group:'distance', name:'Distance measurement',
    phenomenon:'Changing separation', observation:'Distance decreasing over time',
    method:'Time reflected light pulses and compare successive ranges.', component:'Optical time-of-flight sensor',
    bus:'I²C', library:'VL53L0X Arduino library', source:['distance'], software:'Filter repeated readings and check the slope',
    risk:'Reflectivity, sunlight and other objects affect the trend. No identity.', privacy:'Range history, not images',
    energy:'Repeat optical measurements while watching', difficulty:'Moderate', allowance:[15,18,10]
  },
  {
    id:'pressure', goals:['approach','presence'], group:'motion', name:'Presence detection by contact',
    phenomenon:'A load presses on a surface', observation:'Contact at a particular spot',
    method:'Sense pressure under a mat or seat, even if the subject stops.', component:'Force-sensitive pad with readout',
    bus:'Analog input', library:'Arduino analogRead', source:['pressure'], software:'Compare with the unloaded baseline',
    risk:'Only detects contact, not approach direction. A bag can look like an occupant.', privacy:'Occupancy times may reveal routines',
    energy:'Periodic analog sampling', difficulty:'Moderate', allowance:[15,12,15]
  },
  {
    id:'radar', goals:['presence'], group:'motion', name:'Presence from tiny movements',
    phenomenon:'Radio reflections change', observation:'Small movements in a monitored zone',
    method:'Look for subtle movement when someone is seated.', component:'Human-presence radar',
    bus:'UART', library:'Arduino Serial', source:['presence'], software:'Tune zones and reject short changes',
    risk:'Needs room-specific tuning. No proof of identity or pet detection.', privacy:'No pictures, but continuous occupancy data',
    energy:'Keep the radar active during monitoring', difficulty:'Moderate', allowance:[15,30,10]
  },
  {
    id:'audio', goals:['approach','sound','cycle'], group:'audio', name:'Audio detection',
    phenomenon:'Air pressure changes', observation:'Sound level pattern over time',
    method:'Look for repeated sound bursts or a change to silence.', component:'Microphone with sound-level readout',
    bus:'Analog input', library:'Arduino analogRead', source:['sound'], software:'Compare a short energy window to background',
    risk:'Quiet arrivals are missed. Noise alone cannot prove identity, direction or completion.', privacy:'Microphone present; keep only levels',
    energy:'Keep sampling for short events', difficulty:'Moderate', allowance:[15,10,10]
  },
  {
    id:'vision', goals:['approach','presence'], group:'vision', name:'Optional visual recognition',
    phenomenon:'Light patterns change across frames', observation:'Object class and movement',
    method:'Classify local images and follow an object across a boundary.', component:'Camera and local image processor',
    bus:'I²C result link', library:'Grove Vision AI Arduino library', source:['vision'], software:'Check model labels and track detections',
    risk:'Lighting and training data matter. A dog class is not your particular dog.', privacy:'Images require consent; avoid retention',
    energy:'Budget for repeated image inference', difficulty:'Advanced', allowance:[30,40,15]
  },
  {
    id:'tracking', goals:['approach','presence'], group:'tracking', name:'Optional tag recognition',
    phenomenon:'A tag responds to a reader field', observation:'Enrolled tag in range',
    method:'Recognize a carried identifier at a checkpoint.', component:'RFID reader and enrolled tag',
    bus:'UART', library:'Arduino Serial', source:['tracking'], software:'Compare with an allow-list',
    risk:'A single read does not show direction. Confirm read range and safe tag attachment.', privacy:'Persistent identifiers can track people',
    energy:'Reader field must be active to detect a tag', difficulty:'Moderate', allowance:[15,20,10]
  },
  {
    id:'temperature', goals:['comfort','temperature'], group:'environment', name:'Temperature',
    phenomenon:'Local heating and cooling', observation:'Temperature trend',
    method:'Compare air temperature at the occupied spot over time.', component:'Digital temperature sensor',
    bus:'I²C', library:'Adafruit MCP9808', source:['temp'], software:'Smooth samples and compare time windows',
    risk:'Direct sun or heat from the board can bias it. Temperature alone cannot explain comfort.', privacy:'Local readings only',
    energy:'Sample intermittently', difficulty:'Simple', allowance:[15,10,10]
  },
  {
    id:'humidity', goals:['comfort'], group:'environment', name:'Relative humidity',
    phenomenon:'Water vapor in air', observation:'Relative humidity alongside temperature',
    method:'Compare damp or dry periods with perceived discomfort.', component:'Humidity and temperature sensor',
    bus:'I²C', library:'Adafruit SHT31', source:['sht'], software:'Compare paired humidity and temperature trends',
    risk:'Placement and condensation matter. This does not measure ventilation.', privacy:'Environmental trends, no microphone',
    energy:'Slow periodic measurements', difficulty:'Simple', allowance:[15,15,10]
  },
  {
    id:'co2', goals:['comfort'], group:'environment', name:'CO₂ concentration',
    phenomenon:'Exhaled carbon dioxide accumulates', observation:'CO₂ trend with room use',
    method:'Compare gas readings before and after ventilation.', component:'Dedicated CO₂ sensor',
    bus:'I²C', library:'Sensirion I²C SCD4x', source:['co2','co2guide'], software:'Compare baseline and occupied intervals',
    risk:'A ventilation clue, not an air safety verdict or a carbon monoxide alarm.', privacy:'Trends can hint at occupancy',
    energy:'Check measurement bursts and settling time', difficulty:'Moderate', allowance:[15,45,10]
  },
  {
    id:'air', goals:['comfort'], group:'environment', name:'Air quality · particles',
    phenomenon:'Airborne particles scatter light', observation:'Particle concentration trend',
    method:'Look for particle spikes near activities like cooking.', component:'Particulate matter monitor',
    bus:'I²C', library:'Sensirion I²C SEN5x', source:['air'], software:'Flag spikes against a local baseline',
    risk:'Particles do not describe every pollutant. Not a health diagnosis.', privacy:'Activity patterns may be inferred',
    energy:'Allow for airflow and continuous sensing', difficulty:'Moderate', allowance:[15,50,15]
  },
  {
    id:'light', goals:['comfort'], group:'environment', name:'Ambient light',
    phenomenon:'Light falling on the workspace', observation:'Illumination over the day',
    method:'Track brightness at desk height without taking pictures.', component:'Digital light sensor',
    bus:'I²C', library:'Adafruit TSL2591', source:['lux','light'], software:'Compare light levels by time of day',
    risk:'Orientation and shadows matter. Brightness alone does not measure glare.', privacy:'No images; lighting can reveal routines',
    energy:'Occasional readings', difficulty:'Simple', allowance:[15,12,10]
  },
  {
    id:'bearing', goals:['direction'], group:'audio', name:'Direction of arrival · microphone array',
    phenomenon:'A wave reaches spaced microphones at different times', observation:'Relative arrival times',
    method:'Estimate a bearing from synchronized channels and known microphone positions.', component:'Synchronized multichannel microphone array',
    bus:'Multichannel USB audio proposed', library:'pyroomacoustics SRP-PHAT', source:['srp','doa'], software:'Signal processing → score candidate angles',
    risk:'Reflections and simultaneous sources can confuse the result. A bearing is not a position. Verify raw channel access.', privacy:'Raw sound can include speech; process locally',
    energy:'Continuous multichannel sampling and host computation', difficulty:'Advanced', allowance:[65,45,20]
  },
  {
    id:'onboard', goals:['direction'], group:'audio', name:'Direction of arrival · onboard processing',
    phenomenon:'A wave reaches spaced microphones at different times', observation:'Estimated source angle',
    method:'Use an array with built-in direction estimation instead of processing raw channels yourself.', component:'Microphone array with direction processor',
    bus:'USB control link proposed', library:'Vendor direction query tools', source:['array'], software:'Read angle and reject unstable directions',
    risk:'Confirm the firmware exposes angles. Reflections can mislead it; no range or sound identity.', privacy:'Request angles only; microphones remain active',
    energy:'Array processor stays active while listening', difficulty:'Moderate', allowance:[15,70,15]
  },
  {
    id:'classify', goals:['sound','cycle'], complements:['bearing','onboard'], group:'audio', name:'Audio event classification',
    phenomenon:'Sounds have distinct frequency patterns', observation:'Likely event class',
    method:'Compare short audio windows with learned sound categories.', component:'Microphone and local inference host',
    bus:'USB audio proposed', library:'MediaPipe Audio Classifier', source:['audioML'], software:'Extract features → classify sound events',
    risk:'Only recognizes trained classes. Classification alone cannot locate a sound.', privacy:'May capture speech; discard samples after inference',
    energy:'Repeated inference adds compute load', difficulty:'Advanced', allowance:[65,20,10]
  },
  {
    id:'water', goals:['spill'], group:'environment', name:'Liquid contact',
    phenomenon:'Water bridges conductive traces', observation:'Wet / dry transition',
    method:'Detect the first water reaching a monitored spot.', component:'Low-voltage water contact probe',
    bus:'Digital input', library:'Arduino digitalRead', source:['water'], software:'Debounce wet state and alarm on sustained contact',
    risk:'Only detects water that reaches the probe. Check corrosion and isolation from mains.', privacy:'Local wet/dry events',
    energy:'Periodic checks; review standby current', difficulty:'Simple', allowance:[15,8,10]
  },
  {
    id:'vibration', goals:['cycle'], group:'motion', name:'Vibration sensing',
    phenomenon:'Mechanical oscillation', observation:'Acceleration falling back to baseline',
    method:'Notice when repeated vibration stops without listening to the room.', component:'Three-axis accelerometer',
    bus:'I²C', library:'Grove digital accelerometer library', source:['tilt'], software:'Track vibration energy and wait through pauses',
    risk:'Temporary pauses and nearby machines can fool it. External mount only.', privacy:'No audio; cycle times reveal routines',
    energy:'Repeated sampling during the cycle', difficulty:'Moderate', allowance:[15,12,10]
  },
  {
    id:'moisture', goals:['soil'], group:'environment', name:'Soil moisture',
    phenomenon:'Moisture changes soil conductivity', observation:'Soil moisture threshold',
    method:'Calibrate a probe against the same soil when wet and dry.', component:'Soil conductivity probe',
    bus:'Analog input', library:'Arduino analogRead', source:['moisture'], software:'Compare with the calibrated dry threshold',
    risk:'Salts, corrosion and location affect readings. Wilting has other causes.', privacy:'No personal media',
    energy:'Sample intermittently', difficulty:'Simple', allowance:[15,8,10]
  },
  {
    id:'contact', goals:['opening'], group:'motion', name:'Magnetic opening detection',
    phenomenon:'Magnet moves away from a contact', observation:'Open duration',
    method:'Measure how long a magnet is out of reach of a switch.', component:'Reed switch and magnet',
    bus:'Digital input', library:'Arduino digitalRead', source:['door'], software:'Debounce transitions and time the open state',
    risk:'Misalignment looks like an open door. Does not identify a person.', privacy:'Opening times can reveal routines',
    energy:'Wake on a contact change', difficulty:'Simple', allowance:[15,5,10]
  }
];

function capabilityGraph() {
  const docs = typeof module === 'undefined' ? readings : require('./readings.json');
  const nodes = {}, edges = [], sources = {};
  function node(type, label, key = label) {
    const id = type + ':' + key;
    nodes[id] = {type,label};
    return id;
  }
  for (const path of discoveryPaths) {
    const {id,name,phenomenon,observation,method,component,bus,library,risk,source} = path;
    for (const ref of source) sources[ref] = docs[ref];
    function link(from,to,type,explanation,hypothesis=false) {
      edges.push({from,to,type,explanation,source,evidence_status:hypothesis ? 'design hypothesis' : 'engineering example',
        confidence:hypothesis ? 'low' : 'medium',limitations:risk,path:id});
    }
    const event = node('phenomenon',phenomenon);
    const reading = node('observation',observation);
    const technique = node('method',method,id);
    const ability = node('capability',name,id);
    const part = node('component_type',component);
    for (const goal of path.goals) {
      const [title,example] = applications[goal];
      const target = node('goal',title,goal);
      link(node('application',example,goal),target,'illustrates',title,true);
      link(target,event,'may_manifest_as',method,true);
    }
    link(event,reading,'observable_as',method,true);
    link(reading,technique,'measured_by',method);
    link(technique,ability,'enables',path.software,true);
    for (const other of path.complements ?? [])
      link(ability,'capability:'+other,'complements',risk,true);
    link(ability,part,'explore_component',component + ' is a research route, not a selected product.',true);
    link(part,node('interface',bus),'possible_interface','Check '+bus+' on the actual module.',true);
    link(technique,node('software_library',library),'software_example',library+' is a starting point; verify platform support.',true);
  }
  return {nodes,edges,sources,policy:'Conceptual relationships only. Confidence is qualitative, not a tested probability. Sources are readings, not product approval.'};
}
const knowledgeGraph = capabilityGraph();
const discoveryKnowledge = {applications,discoveryPaths,knowledgeGraph};
if (typeof module !== 'undefined') module.exports = discoveryKnowledge;
