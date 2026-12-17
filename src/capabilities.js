// Concept cards are design vocabulary, never evidence for a particular product.
const capabilities = [
  ['audio', 'Sound', 'Spoken words or music ↔ digital samples', 'A talking assistant or noise monitor',
    'MEMS microphone · stereo pair · array · I²S digital audio · codec · Class-D amplifier · speaker',
    'Room echo can mask speech. A microphone cannot play audio.',
    'voice|sound|noise|record|speaker|speak|talk|listen|echo dot|hear|music|audio|conversation|microphone|録音|音声|音楽|声|会話|スピーカー|話しかけ|マイク'],
  ['vision', 'Vision', 'Light → frames of pixels', 'Read labels or count objects',
    'Camera module · image processor', 'Lighting, privacy and memory can limit recognition.',
    'camera|image|photo|vision|recognize objects|read labels|count objects|カメラ|画像|写真|映像'],
  ['distance', 'Distance', 'Travel time of reflected light → range', 'Parking aid or touch-free control',
    'Time-of-flight (ToF) sensor · LiDAR', 'Check surface reflectivity, sunlight and eye safety.',
    'distance|rangefinder|how far|proximity|parking|obstacle|nearby|距離|近づ|障害物'],
  ['motion', 'Motion', 'Acceleration or changes in heat → movement events', 'Detect a fall or room occupancy',
    'Inertial measurement unit (IMU) · passive infrared sensor', 'A moving device and a moving person need different sensors.',
    'motion|movement|moves|shake|fall|occupancy|someone enters|tilt|presence|動き|人感|転倒|傾き|振動'],
  ['environment', 'Environment', 'Ambient conditions → sampled readings', 'A greenhouse monitor or room thermometer',
    'Temperature sensor · humidity probe · light sensor', 'Placement and calibration affect accuracy.',
    'temperature|weather|humidity|humid|plant|greenhouse|moisture|air quality|soil|thermometer|hot|温度|室温|湿度|植物|天気|気温'],
  ['wireless', 'Wireless', 'Radio signals ↔ messages', 'Send readings to a phone or remote API',
    'Wi-Fi radio · Bluetooth · LoRa transceiver', 'Check range, permitted frequencies and peak current.',
    'wireless|wi-fi|wifi|cloud|phone|bluetooth|lora|remote|internet|send|無線|スマホ|クラウド'],
  ['actuation', 'Movement', 'Control signals → force or rotation', 'Move a pointer or water a plant',
    'Servo · DC motor · motor driver · pump', 'Stalls and moving parts need protection and a safe stop.',
    'motor|pump|rotate|servo|robot|move a|water my|water the|open the|回転|水やり|動か|モーター|ロボット'],
  ['display', 'Visual feedback', 'Digital state → visible light or text', 'A desk sign or status light',
    'OLED panel · E-Ink display · LED', 'Consider readability, refresh speed and light output.',
    'screen|display|show|indicator|sign|light up|blink|dashboard|表示|画面|光ら|点灯'],
  ['tracking', 'Identity & location', 'Tag ID or satellite signal → identity or position', 'Tag reader or find a bike',
    'RFID/NFC reader · GPS receiver', 'Tags do not give global location. Obtain tracking consent.',
    'gps|tag|track|find my|locate|identify|nfc|rfid|位置|追跡|タグ|認証'],
  ['power', 'Energy', 'Supply measurements → usable power and charge state', 'Portable logger or power monitor',
    'Regulator · fuel gauge · current sensor', 'Check peaks and heat; batteries require independent review.',
    'power|battery|電力計|残量|portable|charge|solar|energy|usb|電池|電源|充電|持ち運']
].map(([id, name, physical, applications, examples, limits, phrases]) =>
  ({id, name, physical, applications, examples, limits, phrases: phrases.split('|'),
    basis: 'Design proposal · capability vocabulary, not part specifications'}));

if (typeof module !== 'undefined') module.exports = capabilities;

// A candidate relationship is a research route, never a part rating.
const routes = {
  audio:['Convert air pressure to samples or back into sound','Microphone + audio processor','I²S clocks and data','Check clock owner, logic thresholds, gain and load','kit'],
  vision:['Convert light to pixel values for local recognition','Camera with local image processor','I²C for results; image links vary','Confirm regulator, logic voltage and startup peak','vision'],
  distance:['Measure a reflected light pulse delay','Optical time-of-flight module','I²C and optional shutdown','Review pull-ups and bus address before sharing','distance'],
  motion:['Detect changing infrared energy in a zone','Passive infrared detector','Digital event input','Compare output high and low levels with input limits','motion'],
  environment:['Convert a physical condition into a calibrated reading','Temperature / humidity probe','Digital pulse data or I²C by model','Review pull-ups, timing and minimum supply','environment'],
  wireless:['Encode messages on radio waves','Wi-Fi controller','Radio plus host network stack','Budget burst current and regulator headroom','host'],
  actuation:['Use magnetic torque and feedback to move a shaft','Servo or motor with driver','Control pulses to a driver','Never power a motor from GPIO; review stall current','actuation'],
  display:['Emit light at selected pixels','OLED panel','I²C commands','Check pull-ups, panel supply and peak brightness load','display'],
  tracking:['Read an identifier from a nearby tag','RFID reader and enrolled tag','UART or Wiegand','Confirm signaling voltage and output topology','tracking'],
  power:['Scale a voltage for measurement; regulate supply separately','Voltage divider + analog input','ADC voltage sample','Check maximum input, isolation and common reference','power']
};
for (const c of capabilities) {
  const [principle, family, interfaces, electrical, reference] = routes[c.id];
  Object.assign(c,{principle,interfaces,electrical,reference,component:{family}});
}
