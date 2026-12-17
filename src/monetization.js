const monetization = {
  support: {
    id:'support', type:'donation', active:true,
    url:'https://buymeacoffee.com/kgninja',
    copy:{
      ja:{
        title:'この無料ツールを支援',
        body:'外部の支援ページに移動します。支援は任意で、機能や比較順は変わりません。入力文は送信されません。',
        action:'支援ページを開く ↗'
      },
      en:{
        title:'Support this free tool',
        body:'Opens an external support page. Support is optional and never changes features or rankings. Your idea is not sent.',
        action:'Open the support page ↗'
      }
    }
  },
  procurementPrograms:[],
  policy:{
    ranking:'Commercial relationships must never change discovery results, architecture order or component safety review.',
    measurement:'Use only external merchant, affiliate-network or donation-platform dashboards. Do not collect user ideas or add analytics beacons. Fixed tracking parameters may exist only inside a reviewed static URL; runtime input is never concatenated.',
    activation:'Affiliate procurement links stay inactive until program approval, destination terms, disclosure text and revenue reconciliation are independently reviewed.'
  }
};

function validMonetizationUrl(item) {
  const url = item?.url;
  if (typeof url !== 'string' || !url.startsWith('https://') || /\s/.test(url) || /[#<{]/.test(url)) return false;
  const end = url.indexOf('/',8);
  const authority = end === -1 ? url.slice(8) : url.slice(8,end);
  return Boolean(authority) && !authority.includes('@') && !authority.startsWith(':') && !authority.endsWith(':');
}

function activeMonetizationLinks() {
  const links = [monetization.support,...monetization.procurementPrograms].filter(item => item.active && (item.type === 'donation' || item.reviewed === true));
  for (const item of links) {
    if (!validMonetizationUrl(item)) return [];
  }
  return links;
}

function procurementLinksFor(design) {
  const roles = new Set((design?.bom ?? []).map(row => row.role));
  return monetization.procurementPrograms
    .filter(program => program.active && program.reviewed === true && validMonetizationUrl(program))
    .map(program => ({...program,roles:(program.roles ?? []).filter(role => roles.has(role))}))
    .filter(program => program.roles.length);
}

function supportFooter() {
  const link = activeMonetizationLinks().find(item => item.id === 'support');
  if (!link) return [];
  return [
    'Project support: [Support Idea2Hardware](' + link.url + ') — optional donation link; it does not affect the technical content.',
    monetization.procurementPrograms.some(item => item.active) ? 'Affiliate procurement links are configured; verify disclosure and independence before relying on this export.' : 'No affiliate procurement links are active in this export.'
  ];
}
