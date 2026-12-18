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
  procurementPrograms:[{
    id:'seeed-xiao-selector', type:'affiliate', active:true, reviewed:true,
    url:'https://www.seeedstudio.com/xiao-selector?sensecap_affiliate=iqtp4in&referring_service=link',
    roles:['Microcontroller board'],
    copy:{
      ja:{action:'Seeed StudioでXIAOシリーズを見る（広告リンク）'},
      en:{action:'Browse the XIAO family at Seeed Studio (affiliate link)'}
    }
  }],
  policy:{
    ranking:'Commercial relationships must never change discovery results, architecture order or component safety review.',
    measurement:'Use only external merchant, affiliate-network or donation-platform dashboards. Do not collect user ideas or add analytics beacons. Fixed tracking parameters may exist only inside a reviewed static URL; runtime input is never concatenated.',
    activation:'Affiliate procurement links stay inactive until program approval, destination terms, disclosure text and revenue reconciliation are independently reviewed.'
  }
};

function validMonetizationUrl(item) {
  try {
    const url = new URL(item.url);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash && !/[<{\s]/.test(item.url);
  } catch {
    return false;
  }
}

function activeMonetizationLinks() {
  const support = monetization.support;
  const donation = support?.active === true && support.type === 'donation' && validMonetizationUrl(support) ? [support] : [];
  return [...donation, ...monetization.procurementPrograms.filter(isReviewedProcurementProgram)];
}

function isReviewedProcurementProgram(program) {
  return program.type === 'affiliate' && program.active === true &&
    program.reviewed === true && validMonetizationUrl(program);
}

function procurementLinksFor(design) {
  const roles = new Set((design?.bom ?? []).map(row => row.role));
  return monetization.procurementPrograms
    .filter(isReviewedProcurementProgram)
    .map(program => ({...program,roles:(program.roles ?? []).filter(role => roles.has(role))}))
    .filter(program => program.roles.length);
}

function supportFooter(design) {
  const link = activeMonetizationLinks().find(item => item.id === 'support');
  if (!link) return [];
  return [
    'Project support: [Support Idea2Hardware](' + link.url + ') — optional donation link; it does not affect the technical content.',
    procurementLinksFor(design).length ? 'The design page shows optional sponsored links for matching roles. This export does not include those links or approve any parts.' : 'No affiliate procurement links are active in this export.'
  ];
}
