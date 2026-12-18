function display(value) {
  if (value == null || (Array.isArray(value) && !value.length)) return 'Unknown';
  if (Array.isArray(value)) return value.join(', ');
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function mdCell(value) {
  return display(value).replace(/[\r\n]+/g,' ').replace(/[^\p{L}\p{N} ,.:;→°Ω%–—+/-]/gu,
    char => '&#' + char.codePointAt(0) + ';');
}

function markdown(d) {
  const a = d.architecture;
  const lines = ['# ' + d.title, '', '> DRAFT · BLOCKED · human review required. Do not connect or power.',
    '',d.evidence_policy,'','As of ' + d.validation.checked_at_utc,''];
  function section(title, items) {
    lines.push('## ' + title,'',...items.map(s => '- ' + s),'');
  }
  function table(title, headers, rows) {
    lines.push('## ' + title,'',headers.join(' | '),headers.map(() => '---').join(' | '),
      ...rows.map(row => row.map(mdCell).join(' | ')),'');
  }
  table('Brief', ['Field','Value'], Object.entries(d.brief.requirements));
  if (d.brief.discovery) {
    const {graph,goals,optional} = d.brief.discovery;
    section('Proposed goals',goals);
    section('Open questions',d.brief.questions.map(mdCell));
    table('Physical reasoning · alternatives, not simultaneous requirements',
      ['Approach','Phenomenon','Observation','What it can do','Source IDs'],
      d.brief.methods.map(m => [m.name,m.phenomenon,m.observation,m.method,m.source]));
    if (optional.length) section('Optional complements',optional.map(m => m.name + ': ' + m.method + ' ' + m.risk));
    table('Compare approaches · USD allowances, not quotes',
      ['Approach','Hardware','Difficulty','USD','Power','Privacy','Limitation'],
      d.approaches.map(o => [o.name,[o.controller,...o.peripherals],o.difficulty,o.estimate.value,o.power,o.privacy,o.risk]));
    section('Knowledge graph policy',[graph.policy]);
    table('Relationships',['From','Relation','To','Why','Source IDs','Evidence','Confidence','Limits'],
      graph.edges.map(e => [graph.nodes[e.from].label,e.type,graph.nodes[e.to].label,e.explanation,e.source,e.evidence_status,e.confidence,e.limitations]));
    section('Engineering reading · not part approvals',Object.entries(graph.sources).map(([id,s]) =>
      '[' + id + '](' + s.url + ') · ' + s.retrieved_at_utc + ' · SHA256 ' + s.source_data_hash_sha256));
  }
  section('Architecture · ' + a.name, [a.controller,a.power,a.connectivity,a.software,
    a.difficulty + ': ' + a.risk, 'Allowance USD ' + a.estimate.value + ' — ' + a.estimate.basis,
    ...a.missing]);
  lines.push('## Functional schematic · not for wiring','',...d.schematic.map(line => '    ' + line),'');
  section('Audio / event flow',d.signal);
  for (const [name, notes] of Object.entries(d.notes)) section(name,notes);
  table('Proposed bill of materials',['Role','Qty','Manufacturer','MPN','Supplier SKU'],
    d.bom.map(i => [i.role,i.quantity,i.part?.manufacturer,i.part?.mpn,i.part?.sku]));
  section('External reading · not approval',d.references.map(r => '[' + r.id + '](' + r.url + ') · ' + r.retrieved_at_utc));
  section('Hazards · examples only',d.hazards.map(mdCell));
  table('Signal plan · not a pinout',['Signal','From','To','Approved GPIO'],
    d.wiring.map(w => [w.signal,w.from,w.to,w.needsPin ? w.gpio : 'N/A']));
  table('Power budget · engineering estimate',['Term','Value'],Object.entries(d.power));
  table('Electrical review',['Check','Subject','Hold reason'],d.validation.findings.map(f => [f.check,f.subject,f.reason]));
  section('Firmware architecture',d.firmware);
  lines.push('    ' + d.example.split('\n').join('\n    '),'');
  section('Cloud / API proposal',d.cloud);
  section('Validation plan · not performed',d.test_plan);
  lines.push(...supportFooter(d),'No purchase or approval. Review wiring, privacy, evidence, licensing and cost independently.','');
  return lines.join('\n');
}
