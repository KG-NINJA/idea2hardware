// Parse relations rather than searching component descriptions. Several cues can imply
// the same goal; a single physical observation may serve several unrelated goals.
function inferGoals(frame) {
  const text = frame.positive;
  const cues = {
    indoors:/room|office|workspace|studio|classroom|bedroom|indoors|desk|flat|apartment|inside|space|部屋|室内|会議室|オフィス/,
    discomfort:/uncomfortable|discomfort|stuffy|stale|muggy|clammy|drowsy|sleepy|groggy|sluggish|hard to focus|can.t concentrate|feels? (?:off|wrong|bad|oppressive)|comfort level|居心地|不快|蒸し|息苦|眠く|空気が悪/,
    sound:/sound|noise|ringing|buzz|bang|knock|rattl|clap|chirp|beep|whistl|hum\b|squeak|hear|loud|bark|doorbell|footsteps|音|鳴|聞こ/,
    origin:/where|direction|(?:what|which) (?:way|side|corner)|comes? from|coming from|origin|locali[sz]|locate|point (?:at|to)|source of|方向|方角|どこ|音源/,
    machine:/washer|washing machine|dryer|laundry|dishwasher|appliance|machine|洗濯|乾燥機/,
    finished:/finish|done|end(?:s|ed)?\b|stop|complete|quiet|ready|終わ|止ま|完了/,
    crossing:/approach|moving closer|heading to |gets? to the |reaches the |heads? (?:toward|for)|heading (?:toward|for)|walks? (?:up|toward)|coming (?:closer|toward|up)|closer|close to|nears?\b(?![ -]field)|arriv|comes? (?:near|close|home)|gets? (?:close|near)|enters?\b|passes by|crosses|moves? toward|on (?:its|her|his) way to|近づ|近付|向か|来た|入った/,
    occupied:/presence|occup|sitting|seated|still (?:there|inside|at|in)|anyone|somebody|someone (?:is )?in|is there|empty|in use|at the door|在室|人感|座って|空席/,
    threshold:/entrance|door|gate\b|porch|driveway|hallway|玄関|入口/,
    changing:/open|ajar|closed|shut|開い|開け|閉め/,
    closure:/door|fridge|refrigerator|window|drawer|garage|lid|cabinet|mailbox|ドア|窓|扉|冷蔵庫|引き出し/,
    plant:/plant|basil|fern|soil|pot|garden|花|鉢|植物|土/,
    thirst:/wilt|thirst|dry|water|irrigat|droop|水やり|しおれ|乾/,
    liquid:/leak|flood|spill|puddle|dripping|water (?:on|under|beneath)|gets? wet|漏水|水もれ|水漏れ|水たまり|浸水/,
    thermal:/temperatur|too (?:warm|hot|cold)|freez|overheat|thermometer|室温|気温|温度|凍結/
  };
  const facts = Object.fromEntries(Object.entries(cues).flatMap(([name,rx]) => {
    const phrase = text.match(rx)?.[0];
    return phrase ? [[name,phrase]] : [];
  }));
  const goals = new Set();
  if (facts.indoors && facts.discomfort) goals.add('comfort');
  if (facts.sound && facts.origin) goals.add('direction');
  if (facts.machine && facts.finished) goals.add('cycle');
  if (facts.crossing && (frame.subject || facts.threshold || facts.indoors)) goals.add('approach');
  else if (facts.occupied || (frame.subject && facts.threshold)) goals.add('presence');
  if (facts.closure && facts.changing && !/should (?:i|we) open|open (?:my|the) .+ (?:for me|automatically)/.test(text)) goals.add('opening');
  if ((facts.plant && facts.thirst) || facts.thirst === '水やり') goals.add('soil');
  if (facts.liquid) goals.add('spill');
  if (facts.thermal && !goals.has('comfort') && !goals.has('opening')) goals.add('temperature');
  if (facts.sound && !goals.size && /doorbell|recognize|detect|classify|bark|rings|チャイム|音を認識|音を判別|聞き分け/.test(text)) goals.add('sound');
  return {facts,goals:[...goals]};
}

function reason(frame,suggestedGoal) {
  const {applications,discoveryPaths,knowledgeGraph} = typeof module === 'undefined'
    ? discoveryKnowledge : require('./graph');
  const {facts,goals} = inferGoals(frame);
  if (!goals.length && Object.hasOwn(applications,suggestedGoal)) goals.push(suggestedGoal);
  if (!goals.length) return null;
  const {edges,nodes,sources,policy} = knowledgeGraph;
  const starts = goals.map(goal => 'goal:'+goal);
  // Follow path-scoped edges: shared phenomena must not leak an unrelated goal.
  const reachable = new Map();
  for (const edge of edges.filter(e => starts.includes(e.from))) {
    const chain = [edge];
    for (const type of ['observable_as','measured_by','enables','explore_component']) {
      const next = edges.find(e => e.path === edge.path && e.from === chain.at(-1).to && e.type === type);
      if (!next) throw new Error('Incomplete discovery path: ' + edge.path);
      chain.push(next);
    }
    if (!reachable.has(edge.path)) reachable.set(edge.path,[]);
    reachable.get(edge.path).push(chain);
  }
  const text = frame.positive;
  const avoid = new Set(frame.excluded);
  const methods = [], questions = [];
  for (const path of discoveryPaths) {
    const routes = reachable.get(path.id);
    if (!routes || avoid.has(path.group)) continue;
    if (path.id === 'tracking' && (!frame.identify || avoid.has('wireless') || avoid.has('tag'))) continue;
    if (path.id === 'radar' && (avoid.has('wireless') || /dog|cat|pet|puppy|猫|犬/.test(frame.subject))) continue;
    if (path.id === 'pressure' && /contactless|touch[- ]free|without contact|非接触/.test(text)) continue;
    if (path.id === 'vision' && !frame.identify && !/camera|video|カメラ/.test(text)) continue;
    if (path.id === 'classify' && goals.includes('direction') && routes.length === 1) continue;
    const [phenomenon,observation,method,name,component] = routes[0].map(e => nodes[e.to].label);
    methods.push({...path,phenomenon,observation,method,name,component,
      goals:routes.map(chain => nodes[chain[0].from].label)});
  }
  for (const goal of goals) {
    if (!methods.some(m => m.goals.includes(applications[goal][0])))
      frame.conflicts.push('No permitted observation for: '+applications[goal][0]);
    questions.push(applications[goal][2]);
  }
  if (goals.length > 1) questions.unshift('These are separate goals. Choose one to explore; the proposals are not a combined system.');
  if (avoid.has('recording') && methods.some(m => m.group === 'audio'))
    questions.push('May audio be processed locally without storage? Do not capture until confirmed.');
  const selected = new Set(methods.map(m => m.id));
  const optional = [];
  if (goals.includes('direction') && !avoid.has('audio') && !selected.has('classify')) {
    const classifier = discoveryPaths.find(p => p.id === 'classify');
    optional.push(classifier);
    selected.add(classifier.id);
  }
  const subset = edges.filter(e => selected.has(e.path) &&
    (!e.from.startsWith('goal:') || starts.includes(e.from)) &&
    (!e.to.startsWith('goal:') || starts.includes(e.to)));
  const pick = (obj,keys) => Object.fromEntries([...new Set(keys)].map(key => [key,obj[key]]));
  const graph = {policy,edges:subset,nodes:pick(nodes,subset.flatMap(e => [e.from,e.to])),
    sources:pick(sources,subset.flatMap(e => e.source))};
  return {goals:starts.map(g => nodes[g].label),facts,methods,optional,questions,graph};
}
if (typeof module !== 'undefined') module.exports = reason;
