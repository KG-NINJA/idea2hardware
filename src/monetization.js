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
  digitalResources:[{
    id:'voice-failure-atlas',type:'own-digital-product',
    url:'https://buymeacoffee.com/kgninja/e/609826',
    sampleUrl:'https://github.com/KG-NINJA/dotchatpy/blob/main/docs/voice-device-failure-atlas-sample.md',
    copy:{
      ja:{
        title:'運営者の有料資料（任意）',
        body:'音声端末を開発したときの失敗事例5件です。通信や音声が止まったときの切り分けに使えます。実装手順や互換性保証ではありません。このツールの機能は無料のままで、入力文は購入先に渡しません。',
        sampleAction:'無料見本1件を見る ↗',
        action:'有料版5件の内容・価格を見る ↗'
      },
      en:{
        title:'Optional paid resource from this project’s maintainer',
        body:'Five failure cases from a voice-terminal build, useful for troubleshooting network or audio issues. Not build instructions or a compatibility guarantee. This tool remains free, and your idea is not shared with the store.',
        sampleAction:'Read one free sample case ↗',
        action:'View all five paid cases and price ↗'
      }
    }
  }],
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

function digitalResourcesFor(design) {
  if (design?.brief?.voice !== true) return [];
  return monetization.digitalResources.filter(item => item.type === 'own-digital-product' && validMonetizationUrl(item));
}

function supportFooter(design) {
  const link = activeMonetizationLinks().find(item => item.id === 'support');
  if (!link) return [];
  return [
    'Project support: [Support Idea2Hardware](' + link.url + ') — optional donation link; it does not affect the technical content.',
    procurementLinksFor(design).length ? 'The design page shows optional sponsored links for matching roles. This export does not include those links or approve any parts.' : 'No affiliate procurement links are active in this export.'
  ];
}
