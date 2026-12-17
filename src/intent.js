// Optional classification only. Never download a model or use model text as a technical fact.
async function installedModel() {
  try {
    return typeof LanguageModel !== 'undefined' && await LanguageModel.availability() === 'available';
  } catch {
    return false;
  }
}

async function analyze(idea, useModel) {
  const local = discover(idea, capabilities);
  local.method = local.discovery ? 'Local goal + observation graph' : 'Local requirements + capability rules';
  if (local.requirements.conflicts.length || !useModel || !(await installedModel())) return local;
  let session;
  try {
    session = await LanguageModel.create();
    const labels = capabilities.map(c => c.id);
    const goals = Object.entries(applications).map(([key,[label]]) => key + ': ' + label);
    const request = {idea, allowedGoals:goals, allowedCapabilities:labels};
    const response = await session.prompt('Classify the idea. Return JSON only: {"goal":null,"capabilities":[]}. Use listed IDs only, or null for an unknown goal. ' + JSON.stringify(request));
    const frame = JSON.parse(response);
    const ids = Array.isArray(frame) ? frame : frame?.capabilities;
    if (!Array.isArray(ids) || !ids.every(id => labels.includes(id))) return local;
    const extra = capabilities.filter(c => ids.includes(c.id));
    const suggestion = !local.voice && !local.discovery
      && Object.hasOwn(applications,frame.goal) ? frame.goal : undefined;
    const result = discover(idea, capabilities, extra, suggestion);
    if (suggestion) result.questions.unshift('Suggested by the local model: ' + applications[suggestion][0] + '. Is that correct?');
    result.method = 'Local classifier + installed browser language model';
    return result;
  } catch {
    return local;
  } finally {
    session?.destroy();
  }
}
