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
        title:'Wi-Fiにつながった。でも音声は届かない。',
        body:'実機1台の開発で、どこまで動いたか、原因は特定できたか、次に何を確かめるかを5事例に整理しました。MarkdownとJSON入り。人の切り分けや、AIが「つながった」を「動いた」と誤判定しないかの評価に使えます。運営者の任意購入資料で、実装手順・互換性保証はありません。ツールは無料のまま、入力は購入先に送りません。',
        sampleAction:'無料：Wi-Fi接続とIP取得の事例を読む ↗',
        action:'全5事例（Markdown＋JSON）・9 USD ↗'
      },
      en:{
        title:'Wi-Fi connected. Why is there no audio?',
        body:'Five cases observed while building one voice terminal, each with evidence, open questions and the next check. Use the Markdown and JSON to troubleshoot or to test whether an AI agent mistakes connection for success. Optional paid material from this site’s maintainer, not build instructions or a compatibility guarantee. The tool stays free and does not send your idea to the store.',
        sampleAction:'Read the free Wi-Fi and IP assignment case ↗',
        action:'Get all five cases (Markdown + JSON), USD 9 ↗'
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
  },{
    id:'dfrobot-sku', type:'affiliate', partner:'dfrobot',
    active:false, approved:false, reviewed:false, products:[]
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
  return [...donation, ...monetization.procurementPrograms
    .filter(program => program.partner !== 'dfrobot' && isReviewedProcurementProgram(program))];
}

function isReviewedProcurementProgram(program) {
  return program.type === 'affiliate' && program.active === true &&
    program.reviewed === true && validMonetizationUrl(program);
}

function dfrobotLinksFor(program, bom) {
  if (program.type !== 'affiliate' || program.active !== true ||
      program.approved !== true || program.reviewed !== true) return [];
  const links = new Map();
  for (const product of program.products ?? []) {
    if (product?.manufacturer !== 'DFRobot' || !/^[A-Z0-9][A-Z0-9-]*$/.test(product.sku ?? '') ||
        product.issued !== true || product.eligible !== true || product.reviewed !== true ||
        !validMonetizationUrl(product)) continue;
    const url = new URL(product.url);
    if (url.hostname !== 'www.dfrobot.com' || url.port ||
        !/^\/product-\d+\.html$/.test(url.pathname) || !url.search) continue;
    const roles = bom.filter(row => row?.part?.manufacturer === product.manufacturer &&
        row.part.sku === product.sku && typeof row.role === 'string' && row.role)
      .map(row => row.role);
    if (!roles.length) continue;
    links.set(product.sku,{
      id:program.id + '-' + product.sku, type:'affiliate', url:product.url,
      roles:[...new Set(roles)],
      copy:{
        ja:{action:'DFRobotで ' + product.sku + ' を見る（広告リンク）'},
        en:{action:'View ' + product.sku + ' at DFRobot (affiliate link)'}
      }
    });
  }
  return [...links.values()];
}

function procurementLinksFor(design) {
  const bom = design?.bom ?? [];
  const roles = new Set(bom.map(row => row.role));
  return monetization.procurementPrograms.flatMap(program => {
    if (program.partner === 'dfrobot') return dfrobotLinksFor(program, bom);
    if (!isReviewedProcurementProgram(program)) return [];
    const matching = (program.roles ?? []).filter(role => roles.has(role));
    return matching.length ? [{...program,roles:matching}] : [];
  });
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
