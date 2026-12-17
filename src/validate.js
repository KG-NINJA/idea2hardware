// Review policy, not a guarantee about a source or an electrical safety threshold.
function freshness(timestamp, at, days) {
  const age = Date.parse(at) - Date.parse(timestamp);
  return Number.isFinite(age) && age >= 0 && age <= days * 86400000;
}

function validateDesign({bom, wiring, constraints, power, hazards, availableGPIO}, at) {
  const findings = [];
  const report = (check, subject, reason) => findings.push({check, subject, reason});
  const positive = n => Number.isFinite(n) && n > 0;
  const usedPins = new Set(), addresses = new Set();
  if (!bom.length) report('identity','BOM','Empty');
  for (const {role, part} of bom) {
    if (!part?.manufacturer || !part.mpn || part.sources?.[0]?.query !== part.mpn)
      report('identity', role, 'Exact manufacturer order code not confirmed');
    if (!part?.sources?.length || !part.datasheet || !part.sources.every(s => s?.url && /^[a-f0-9]{64}$/.test(s.source_data_hash_sha256)))
      report('evidence', role, 'Require official part evidence and datasheet');
    if (part?.lifecycle !== 'Active') report('lifecycle',role,'Unknown or inactive');
    if (!part) continue;
    const source = part.sources?.[0];
    const expected = {renesas:'Renesas','microchip-products':'Microchip'}[source?.provider];
    if (expected && (part.manufacturer !== expected || source.url !== part.product_url))
      report('identity',role,'Manufacturer or product does not match official manufacturer observation');
    if (!expected && part.mpn) report('identity',role,'No matching manufacturer source for this order code');
    for (const [field, days] of [['specifications',90],['inventory',1],['price',1]]) {
      if (!freshness(part.observations?.[field], at, days))
        report('freshness',role,field + ' missing, stale or future-dated');
    }
  }
  if (!wiring.length) report('gpio','Board','No pin map');
  for (const {signal, gpio, address, bus, needsPin, exampleGPIO} of wiring) {
    if (needsPin) {
      if (exampleGPIO != null && gpio != null && gpio !== exampleGPIO)
        report('gpio',signal,'Assignment differs from documented example; review board routing');
      if (!Number.isInteger(gpio) || !availableGPIO?.includes(gpio)) report('gpio',signal,'Pin unconfirmed or reserved');
      if (Number.isInteger(gpio) && usedPins.has(gpio)) report('bus',signal,'Pin collision');
      usedPins.add(gpio);
    }
    if (bus && address != null) {
      const key = bus + ':' + address;
      if (addresses.has(key)) report('bus',signal,'Duplicate device address');
      addresses.add(key);
    }
  }
  if (!constraints.length) report('interface','Board','No verified connections');
  for (const c of constraints) {
    if (!c.evidence?.length) report('evidence',c.link,'No electrical source for this link');
    if (![c.supplyV,c.minV,c.maxV].every(positive) || c.supplyV < c.minV || c.supplyV > c.maxV)
      report('voltage',c.link,'Unknown or out of operating range');
    if (![c.peakMA,c.limitMA].every(positive) || c.peakMA > c.limitMA)
      report('current',c.link,'Peak demand unknown or above limit');
    if (!c.driver || c.driver !== c.receiver || c.timingConfirmed !== true || c.logicLevelsConfirmed !== true)
      report('interface',c.link,'Check protocol, direction, timing and logic thresholds separately');
  }
  if (!positive(power.ratedW) || !positive(power.requiredW) || power.requiredW > power.ratedW || power.measured !== true)
    report('power','System','Need peak and thermal measurements within supply, cable and regulator limits');
  if (power.ampW != null && power.speakerW != null && power.ampW > power.speakerW)
    report('power','Audio','Amplifier label exceeds speaker rating; do not connect');
  if (power.speakerW != null && (!positive(power.ampW) || !positive(power.speakerW) ||
      !positive(power.speakerOhms) || !positive(power.minLoadOhms) || power.speakerOhms < power.minLoadOhms))
    report('power','Audio','Unverified or incompatible speaker load; do not connect');
  for (const hazard of hazards) report('safety',hazard,'Additional engineering review required');
  return {status: findings.length ? 'blocked' : 'needs_human_review', checked_at_utc: at, findings,
    hardware_tested: false, simulated: false, approval_required: true};
}

if (typeof module !== 'undefined') module.exports = {validateDesign, freshness};
