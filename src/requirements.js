// Interpret the event and response before choosing sensors. The user can revise every inference.
function understand(text, suggestedGoal) {
  const match = re => text.match(re)?.[0] ?? null;
  const rules = {
    vision:'camera|video|image|photo|visual recognition|カメラ|撮影|映像|画像|写真|動画',
    audio:'microphone|mic|audio capture|audio(?! recordings?\\b)|sound capture|sound|voice capture|マイク|集音|音声|(?<!録)音',
    tag:'tag|collar|rfid|タグ',
    recording:'audio recording|recording|record|save audio|store audio|録音',
    wireless:'wi-?fi|wireless|network|internet|bluetooth|無線',
    cloud:'cloud|upload|クラウド|送信',
    actuation:'motor|pump|motion of parts|モーター',
    display:'screen|display|画面',
    battery:'batter(?:y|ies)|電池|バッテリー?'
  };
  const excluded = [], conflicts = [];
  // Expand grouped exclusions before matching each modality independently.
  const term = '(?:' + Object.values(rules).join('|') + ')s?';
  const verb = '(?:(?:use|using|allow|include|require|take|capture|capturing|pick up|picking up|collect|collecting) )?(?:a |an |any |the )?';
  const deny = "(?:no|never|without|avoid|do not|don't|must not|cannot|can't|mustn't|neither) (?:want (?:to )?)?" + verb;
  const denied = ' (?:is |are )?(?:not allowed|forbidden|prohibited|not permitted)';
  const join = '(?:, *(?:(?:and|or|nor) )?| (?:and|or|nor) | */ *)';
  const nouns = term + '(?:' + join + verb + term + ')+';
  const list = new RegExp('(?:\\b' + deny + nouns + '|' + nouns + denied + ')','gu');
  const jpDeny = '[をはもがの]{0,2}(?:一切|絶対に)?(?:なし|無し|禁止|不要|使(?:わない|わず|いたく(?:ない|ありません)|いません|えない)|' +
    '(?:(?:使用|利用|撮影|収集|取得|送信|集音)[はをも]?)?(?:し(?:ない|たくない|ません)|せず|禁止)|' +
    '拾(?:わない|わず|いたくない)|取り込(?:まない|まず|みたくない))';
  const jpList = new RegExp('(?:' + term + '(?:も|や|と|、|・))+' + term + jpDeny,'gu');
  const expand = group => group.match(new RegExp(term,'gu')).map(word => 'no ' + word).join(' ');
  const expanded = text.replaceAll('’',"'").replace(/\s+/gu,' ')
    .replace(/\baudio recordings?(?:,? (?:and|or|nor) | *\/ *)capture\b/gu,'audio recording or audio capture')
    .replace(list, expand).replace(jpList, expand)
    .replace(/(?:姿|顔|人|室内)[をはも]?(?:映|写|撮)(?:さず|さない|らず|らない|したくな|りたくな)/gu,'撮影禁止');
  let positive = expanded;
  for (const [id,terms] of Object.entries(rules)) {
    const noun = '(?:' + terms + ')';
    const pattern = new RegExp('\\b' + deny + noun + 's?|' + noun +
      's?(?:[- ]free|' + denied + '|' + jpDeny + ')', 'gu');
    if (!pattern.test(expanded)) continue;
    excluded.push(id);
    positive = positive.replace(pattern,' ');
  }
  for (const id of excluded) {
    const noun = '(?:' + rules[id] + ')';
    if (new RegExp('(?:need|require|use|using|must have|with|enable|via) (?:a |an |the )?' + noun +
      '|' + noun + '(?:を使[うっい]|が必要|を使用)').test(positive))
      conflicts.push('Both requires and excludes ' + id);
  }
  const noLink = /offline|local[- ]only|on[- ]device only|never send|オフライン|端末内/.test(text)
    || excluded.includes('wireless') || /送信/.test(text) && !/送信/.test(positive);
  const offline = noLink || excluded.includes('cloud') || /never upload|no (?:audio )?upload/.test(text);
  const localBluetooth = offline && !noLink && /bluetooth/.test(positive);
  if (localBluetooth && /wi-?fi|lora|setup|pairing|初期設定|ペアリング/.test(positive))
    conflicts.push('Specify one supported event link; setup and delivery paths cannot be combined');
  if (offline && /\bcloud\b|upload to|requires? internet|クラウド/.test(positive))
    conflicts.push('Local-only and remote processing cannot both be required');
  if (excluded.includes('audio') && /listen|voice assistant|ai speaker|speech recognition|音声認識/.test(positive))
    conflicts.push('Voice capture requires permission for microphone input');
  const location = match(/front door|doorway|entrance|gate\b|outdoors?|indoors?|wet|office|workshop|basement|porch|driveway|オフィス|部屋|garden|greenhouse|desk|room|window|玄関|入口|屋内|屋外|室内|防水/);
  const subject = match(/\b(?:my |our )?(?:puppy|pup|dog|cat|kitten|pet|child|bike|car|parcel|package|mail|somebody|someone|visitor|person)\b|犬|猫|ペット|人が/);

  const identify = !!subject && !/someone|somebody|person|visitor|人が/.test(subject);
  const alert = /let me know|know (?:when|if|whether)|tell me|warn|alert|notify|message me|text me|notification|通知|知らせ|教えて|知りたい/.test(positive);
  const remote = /\bphone\b|text me|remote|スマホ/.test(positive);
  const wateringAdvice = /when (?:should|do|to)|needs? water|水やりの(?:タイミング|時期)|いつ[^。！？]*水やり|水やりはいつ/.test(positive);
  const wateringCommand = /自動(?:で|的に)?水やり(?:を)?し(?:て|、|たい|ます|てほしい)|水やりを自動化したい/.test(positive);
  const water = wateringCommand || (/water (?:my|the)|irrigat|水やり/.test(positive) && !wateringAdvice);
  const dark = /gets? dark|too dark|sunset|暗く/.test(positive);
  const phenomena = [], sensed = [], actions = [], methods = [];
  const inferred = new Set();
  if (localBluetooth) inferred.add('wireless');
  function sense(id, phenomenon, value) {
    inferred.add(id);
    phenomena.push(phenomenon);
    sensed.push(value);
  }
  if (water || /soil.*dry|土.*乾|水やり/.test(positive)) sense('environment','Water content changes','Soil moisture threshold');
  if (dark) sense('environment','Ambient light changes','Light level');
  if (/too (?:hot|cold)|freez|overheat|temperature|気温|温度/.test(positive))
    sense('environment','Heat transfer','Temperature');
  if (/leak|flood|水漏れ/.test(positive)) sense('environment','Water reaches a surface','Wet / dry transition');
  if (/shak|tilt|toppl|drops? to the floor|転倒/.test(positive)) sense('motion','Orientation or acceleration changes','Tilt / acceleration');
  if (/blinks?|flash(?:es)?|light up|点滅/.test(positive)) { inferred.add('display'); actions.push('Change a visible indicator'); }
  if (water) { inferred.add('actuation'); actions.push('Meter water with a hard stop'); }
  if (alert) {
    actions.push('Event notification');
    if (remote && (!offline || localBluetooth)) inferred.add('wireless');
    else if (!excluded.includes('display')) inferred.add('display');
    else conflicts.push('Choose an allowed notification channel, such as sound or a phone');
  }
  if (offline && !localBluetooth && ((alert && remote) || /send to my phone/.test(positive)))
    conflicts.push('Remote notification needs a permitted communication path');
  for (const id of inferred) if (excluded.includes(id)) conflicts.push('Required action conflicts with excluded ' + id);
  const timing = match(/(?:within |under |every |less than )?\d+(?:[.]\d+)?\s*(?:milliseconds?|ms\b|seconds?|s\b|minutes?|hours?|秒|分)|instant(?:ly)?|immediate(?:ly)?|real[- ]?time|すぐ|リアルタイム/);
  const outcome = text.replace(/^(?:i (?:want|need|would like) to |please )/,'').split(/[.!?。]/)[0];
  const frame = {outcome, location, subject, identify, timing, offline, localBluetooth, excluded, conflicts, positive, alert, remote,
    inferred:[...inferred], phenomena, sensed, actions, methods};
  const infer = typeof module === 'undefined' ? reason : require('./reason');
  frame.discovery = infer(frame,suggestedGoal);
  if (frame.discovery) frame.methods = frame.discovery.methods;
  return frame;
}
if (typeof module !== 'undefined') module.exports = understand;
