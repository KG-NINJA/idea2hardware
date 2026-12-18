(() => {
  const $ = id => document.getElementById(id);
  function node(parent, tag, value, cls) {
    const el = document.createElement(tag);
    if (value != null) el.textContent = value;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  }
  function button(parent,label,fn) {
    const b = node(parent,'button',label);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function link(parent,url,label,rel='noopener noreferrer') {
    if (!url || !url.startsWith('https://')) return;
    const a = node(parent,'a',label);
    a.href = url;
    a.target = '_blank';
    a.rel = rel;
    return a;
  }
  function detail(parent,label,open=false) {
    const box = node(parent,'details');
    node(box,'summary',label);
    box.open = open;
    return box;
  }
  function download(name, value) {
    const json = name.endsWith('.json');
    const blob = new Blob([json ? JSON.stringify(value,null,2) : value],
      {type:json ? 'application/json' : 'text/markdown;charset=utf-8'});
    const a = document.createElement('a');
    a.download = name;
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),1000);
  }
  let ja = true, generation = 0;
  const t = (jp,en) => ja ? jp : en;
  const idea = $('idea'), results = $('results');
  const pages = Array.from(document.querySelectorAll('[data-en]'), el=>[el,el.textContent]);
  const topic = key => (ja ? ideasJA : applications)[key];

  function explain(brief,a) {
    const hardware = [a.controller,...a.peripherals].join(' · ');
    const remoteVoice = brief.voice && a.connectivity !== 'Offline';
    const privacy = a.privacy || (remoteVoice ? 'Voice would leave the device' : 'Review permission and retention');
    if (!ja) return [a.name,a.outcome || a.software,hardware,a.risk,privacy,a.power];
    if (methodsJA[a.id]) {
      const copy = [...methodsJA[a.id]];
      copy[2] += ' · ' + a.controller;
      if (a.connectivity === 'Offline') copy[4] += ' 端末内で処理。';
      if (a.privacy.includes('no storage')) copy[4] += ' 録音保存は禁止。';
      return copy;
    }
    const [name,method,limit] = otherJA[a.profile || a.id];
    return [name,method,hardware,limit,remoteVoice ? '端末外で音声を処理する構想です。' : '同意と保存期間を確認。','電源容量とピーク電流は未確認です。'];
  }

  function sources(parent,refs) {
    node(parent,'p',t('調査の出発点です。部品の適合を示すものではありません。','Background reading, not part approval.'));
    for (const ref of refs) link(node(parent,'p'),ref.url,ref.id + ' · ' + new URL(ref.url).host + ' · ' + ref.retrieved_at_utc.slice(0,10) + ' ↗');
  }

  function blueprint(output,d,copy) {
    output.replaceChildren();
    node(output,'h2',copy[0]);
    const box = node(output,'article');
    node(box,'span',t('下書き · 配線・通電禁止','Draft · do not wire or power'),'draft');
    node(box,'p',copy[1]);
    node(box,'div',d.signal.join(' → '),'diagram');
    node(box,'h3',t('必要な部品の候補','Component suggestions'));
    node(box,'p',copy[2]);
    const list = node(box,'ul');
    for (const row of d.bom) node(list,'li',row.role + ' × ' + row.quantity);
    node(box,'p',t('型番・基板版・電圧・最大電流・ピン割り当ては未確認。購入用の一覧ではありません。','No approved part numbers, revisions, voltages, peak currents or pins. Not a shopping list.'));
    if (d.brief.voice) node(box,'p',t('アンプの許容負荷・電源・マイクの物理遮断が未確認です。スピーカー接続は禁止です。','Load, power and physical mute unconfirmed. Speaker connection blocked.'),'hold');
    node(box,'h3',t('根拠と不確かさ','Evidence and uncertainty'));
    node(box,'p',copy[3]);
    const ai = d.brief.method.includes('language model');
    node(box,'p',t('メーカー確認済み：なし ｜ 販売店報告：なし ｜ 費用・電力：工学的な概算のみ ｜ AIによる提案：','Manufacturer-confirmed: none · Distributor-reported: none · Cost and power: engineering estimates · AI-generated proposal: ') +
      (ai ? t('分類のみ','classification only') : t('なし（ルールによる提案）','none (rule-based)')) +
      t(' ｜ シミュレーション：未実施 ｜ 実機試験：未実施',' · Simulated: no · Hardware-tested: no'));
    sources(box,d.references);
    node(detail(box,t('技術的な確認項目（英語）','Engineering checks')),'pre',d.validation.findings.map(f=>f.subject + ': ' + f.reason).join('\n'));
    node(box,'p',$('warning').textContent,'hold');
    const support = activeMonetizationLinks().find(item => item.id === 'support');
    if (support) {
      const copy = support.copy[ja ? 'ja' : 'en'];
      const card = node(box,'aside',null,'support');
      node(card,'h3',copy.title);
      node(card,'p',copy.body);
      const row = node(card,'p');
      link(row,support.url,copy.action,'sponsored noopener noreferrer');
    }
    const commercial = procurementLinksFor(d);
    if (commercial.length) {
      const card = node(box,'aside',null,'support');
      node(card,'h3',t('部品を探す（広告）','Find parts (sponsored)'));
      node(card,'p',t('外部サイトに移動します。このリンク経由の購入で運営者が紹介料を受け取る場合があります。比較順は変わりません。このページは部品の適合を保証せず、入力文はリンクに含めません。','Opens an external site. We may earn a commission on qualifying purchases. This does not affect ordering. Parts are not approved for this design, and your idea is not included in the link.'));
      for (const item of commercial) {
        const row = node(card,'p');
        link(row,item.url,(item.copy?.[ja ? 'ja' : 'en']?.action || item.label || item.id) + ' ↗','sponsored noopener noreferrer');
        node(row,'span',' — ' + item.roles.join(' · '));
      }
    }
    for (const item of digitalResourcesFor(d)) {
      const copy = item.copy[ja ? 'ja' : 'en'];
      const card = node(box,'aside',null,'support');
      node(card,'h3',copy.title);
      node(card,'p',copy.body);
      const row = node(card,'p');
      if (validMonetizationUrl({url:item.sampleUrl})) {
        link(row,item.sampleUrl,copy.sampleAction,'noopener noreferrer');
        node(row,'span',' · ');
      }
      link(row,item.url,copy.action,'noopener noreferrer');
    }
    const label = node(box,'label');
    const accept = node(label,'input');
    accept.type = 'checkbox';
    node(label,'span',t('未検証の案であることを理解し、入力文を含む技術資料（英語）を保存します。','I understand this is unverified. My idea is included in the files.'));
    const controls = node(box,'div');
    const md = button(controls,t('Markdownを保存','Export Markdown'),()=>download('idea2hardware.md',markdown(d)));
    const json = button(controls,t('JSONを保存','Export JSON'),()=>download('idea2hardware.json',d));
    md.disabled = json.disabled = true;
    accept.onchange = () => { md.disabled = json.disabled = !accept.checked; };
    button(controls,t('比較に戻る','Back to comparison'),()=>results.focus());
    output.focus();
  }

  function possibilities(brief) {
    const req = brief.requirements;
    const profiles = podOptions(brief);
    const options = [...profiles,...architectures(brief).filter(a=>!profiles.length || a.id !== 'pod')];
    node(results,'h2',options.length ? t('どうやって知る？','What can you observe?') : t('条件を確認してください','Clarify the request'));
    node(results,'p',req.functionality);
    if (req.excluded.length) node(results,'p',t('除外したもの：','Excluded: ') + req.excluded.map(id=>ja ? exclusionsJA[id] || id : id).join(' · '));
    if (brief.hazards.length) node(results,'p',t('専門家の確認が必要：','Expert review required: ') +
      brief.hazards.map(h=>ja ? hazardsJA[h] || h : h).join(' · '),'hold');
    if (!options.length) {
      const fallback = req.conflicts.length ? '希望する機能と禁止条件を両立できません。何を観測してよいか確認してください。' : '場所と、どんな変化を知りたいかを具体的に書いてください。';
      const question = brief.questions[0];
      node(results,'p',ja && !/[ぁ-ん]/.test(question) ? fallback : question || 'What change should trigger the device?','hold');
      button(results,t('入力を調整','Edit idea'),()=>idea.focus());
      results.focus();
      return;
    }
    const goals = Object.keys(applications).filter(id=>brief.discovery?.goals.includes(applications[id][0]));
    if (goals.length) node(results,'strong',goals.map(k=>topic(k)[0]).join(' / '));
    node(results,'p',t('測れる現象と、そこから推定する状態は別です。各案は一つの方法を示し、金額は見積価格ではなく概算です。','Observations are not proof of the inferred state. Each alternative covers one method. Costs are allowances, not quotes.'));
    for (const id of goals) node(results,'p',topic(id)[2]);
    if (brief.discovery?.optional.length) node(results,'p',t('音の種類の分類は補助機能です。分類だけでは方向は分かりません。','Audio classification can complement direction finding, not replace it.'));
    if (brief.method.includes('language model')) node(results,'p',t('端末内AIの分類を使用。目的と禁止条件を確認してください。','On-device AI assisted classification. Check goals and exclusions.'));
    const grid = node(results,'div',null,'tiles');
    const output = node(results,'section');
    output.tabIndex = -1;
    output.id = 'draft';
    for (const a of options) {
      const box = node(grid,'article',null,'method');
      const copy = explain(brief,a);
      const [name,observation,hardware,limit,privacy,energy] = copy;
      node(box,'small',(ja ? levelsJA[a.difficulty] : a.difficulty) + ' · ~US$' + a.estimate.value);
      node(box,'h3',name);
      node(box,'div',observation,'diagram');
      node(box,'strong',t('機器の候補','Hardware'));
      node(box,'p',hardware);
      node(box,'p',t('電力：','Power: ') + energy);
      node(box,'p',t('プライバシー：','Privacy: ') + privacy);
      node(box,'strong',t('分からないこと・限界','Limits'));
      node(box,'p',limit);
      const more = detail(box,t('技術情報と出典','Technical details & evidence'));
      node(more,'p',a.flow.join(' → '));
      node(more,'p',a.connectivity + ' · ' + a.power);
      if (a.source) node(more,'p',a.interface + ' · ' + a.library);
      const draft = design(brief,a,new Date().toISOString());
      sources(more,draft.references);
      button(box,t('この方法を選ぶ →','Choose approach →'),()=>{
        for (const el of grid.children) el.classList.toggle('selected',el === box);
        blueprint(output,draft,copy);
      });
    }
    results.focus();
  }

  function clear() {
    generation++;
    results.replaceChildren();
    $('explore').disabled = false;
  }
  idea.oninput = clear;
  $('useModel').onchange = clear;
  $('explore').onclick = async () => {
    if (!idea.value.trim()) { idea.focus(); return; }
    clear();
    const current = generation;
    $('explore').disabled = true;
    const brief = await analyze(idea.value.trim(),$('useModel').checked);
    if (generation !== current) return;
    $('explore').disabled = false;
    possibilities(brief);
  };
  function example(text) {
    idea.value = text;
    $('explore').click();
  }
  for (const tile of document.querySelectorAll('[data-goal]')) {
    const goal = tile.dataset.goal;
    tile.onclick = () => example(topic(goal)[1] + (goal === 'approach' ? t('カメラなし。',' No camera.') : ''));
  }
  function localize() {
    document.documentElement.lang = t('ja','en');
    $('language').lang = t('en','ja');
    $('language').textContent = t('English','日本語');
    for (const [el,jp] of pages) el.textContent = t(jp,el.dataset.en);
    idea.placeholder = t('例：カメラを使わずに犬が玄関に近づいたら教えて','Tell me when my dog approaches the front door without a camera…');
    $('applications').replaceChildren();
    $('physical').replaceChildren();
    for (const key of Object.keys(applications)) {
      const [title,text] = topic(key);
      button($('applications'),title,()=>example(text));
    }
    for (const method of discoveryPaths) {
      const row = node($('physical'),'p');
      node(row,'strong',t(methodsJA[method.id][0],method.name) + ' · ');
      node(row,'span',t(methodsJA[method.id][1],method.method));
      for (const id of method.goals) button(row,topic(id)[0] + ' ↗',()=>example(topic(id)[1]));
    }
    button($('physical'),t('知識グラフを保存','Download knowledge graph'),()=>download('graph.json',knowledgeGraph));
  }
  $('language').onclick = () => {
    const rerun = !!results.childElementCount;
    clear();
    ja = !ja;
    localize();
    if (rerun) $('explore').click();
  };
  $('reference').onclick = () => example(voiceExample);
  installedModel().then(available=>{ $('modelChoice').hidden = !available; });
  localize();
})();
