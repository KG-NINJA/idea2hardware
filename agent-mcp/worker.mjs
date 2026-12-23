const VERSION='2025-11-25';
const VERSIONS=new Set(['2025-03-26','2025-06-18',VERSION]);
const NAME='prepare_parts_review';
const TERMS='get_selection_report_scope';
const MAX=4096;
const allowedInput={
 type:'object',additionalProperties:false,required:['use_case','ship_to'],
 properties:{use_case:{const:'wired-epaper-keyboard'},ship_to:{const:'JP'}}
};
const tool={name:NAME,description:'Prepare a read-only parts review. A catalog match is not approval of compatibility, stock, price, wiring, or purchase.',inputSchema:allowedInput,annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}};
const termsTool={name:TERMS,description:'Explain the proposed paid selection report. This is not a payable quote and cannot accept an order.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}};
function terms(){
 return {status:'proposal_not_for_sale',product:'idea2hardware-parts-selection-report',
  example_service_fee:{currency:'USD',minor_units:900,price_approved:false},
  scope:'one hardware configuration; no assembly, wiring, energizing, or compatibility guarantee',
  deliverables:['dated manufacturer and supplier references','parts quantities and documented alternatives','separate retailer subtotal, known charges and unknowns','purchase decision checklist'],
  turnaround:null,refund_terms:null,checkout_url:null,payment_url:null,
  fee_covers_parts:false,can_charge:false,consent_required_from_human:true};
}
const isObj=(x)=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const validId=(x)=>typeof x==='string'||Number.isSafeInteger(x);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(body,status=200)=>Response.json(body,{status,headers});
const rpc=(id,result)=>json({jsonrpc:'2.0',id,result});
const error=(id,code,message,status=200)=>json({jsonrpc:'2.0',id,error:{code,message}},status);
const noBody=(status,more={})=>new Response(null,{status,headers:{...headers,...more}});

function plan() {
 return {
  status:'needs_hardware_review',use_case:'wired-epaper-keyboard',ship_to:'JP',
  evidence_review:'public_manufacturer_and_retailer_catalog_match_only',
  parts:[
   {role:'usb_hid_controller',quantity:1,approved_exact_part:null,candidate:{
    name:'Seeed Studio XIAO RP2040',manufacturer_sku:'102010428',shop_sku:'7634',
    manufacturer_url:'https://www.seeedstudio.com/XIAO-RP2040-v1-0-p-5026.html',
    retailer_url:'https://www.switch-science.com/products/7634',
    checked_jst_day:'2026-12-23'},unverified:['project_firmware','display_compatibility','bench_test']},
   {role:'epaper_driver',quantity:1,approved_exact_part:null,candidate:{
    name:'Seeed ePaper Driver Board for XIAO',
    manufacturer_url:'https://www.seeedstudio.com/ePaper-breakout-Board-for-XIAO-V2-p-6374.html',
    evidence_url:'https://wiki.seeedstudio.com/xiao_eink_expansion_board_v2/',
    checked_jst_day:'2026-12-23'},unverified:['board_variant','pre_soldered_controller_variant','system_integration']},
   {role:'epaper_panel',quantity:1,approved_exact_part:null,candidate:{
    name:'Seeed 2.13-inch 122 × 250 monochrome ePaper',
    manufacturer_url:'https://www.seeedstudio.com/2-13-Monochrome-ePaper-Display-with-122x250-Pixels-p-5778.html',
    evidence_url:'https://wiki.seeedstudio.com/xiao_eink_expansion_board_v2/',
    checked_jst_day:'2026-12-23'},unverified:['panel_revision','system_integration']},
   {role:'usb_data_cable',quantity:1,approved_exact_part:null,candidate:null},
   {role:'enclosure',quantity:1,approved_exact_part:null,candidate:null}
  ],
  current_price:null,in_stock:null,shipping:null,tax:null,order_total:null,
  cart_url:null,checkout_url:null,selection_fee:null,payment_url:null,
  can_place_order:false,can_charge:false,can_wire_or_power:false
 };
}
async function readBody(req){
 const reader=req.body?.getReader();
 if(!reader) return '';
 const declared=req.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX)){await reader.cancel();return null;}
 let n=0; const d=new TextDecoder('utf-8',{fatal:true}); let s='';
 while(true){
  const {value,done}=await reader.read();
  if(done)return s+d.decode();
  n+=value.length;
  if(n>MAX){await reader.cancel();return null;}
  s+=d.decode(value,{stream:true});
 }
}
export default {
 async fetch(req,env={}){
  if(new URL(req.url).pathname!=='/mcp'||env.PARTS_MCP_ENABLED!=='1')return noBody(404);
  if(req.headers.has('Origin'))return noBody(403);
  if(req.method!=='POST')return noBody(405,{Allow:'POST'});
  const accept=req.headers.get('Accept')||'';
  const allows=(kind)=>accept.split(',').some(v=>v.split(';')[0].trim().toLowerCase()===kind&&!/;\s*q=0(?:\.0*)?(?:;|$)/i.test(v));
  if(!allows('application/json')||!allows('text/event-stream'))return noBody(406);
  if(req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return noBody(415);
  const ver=req.headers.get('MCP-Protocol-Version');
  if(ver!==null&&!VERSIONS.has(ver))return error(null,-32600,'Unsupported MCP protocol version',400);
  let msg;
  try {const body=await readBody(req);if(body===null)return noBody(413);msg=JSON.parse(body);}
  catch {return error(null,-32700,'Parse error',400);}
  if(!isObj(msg)||msg.jsonrpc!=='2.0'||typeof msg.method!=='string'||('id' in msg&&!validId(msg.id)))return error(null,-32600,'Invalid request',400);
  if(!('id' in msg))return noBody(202);
  const {method,id,params}=msg;
  if(method==='initialize'){
   if(!isObj(params)||typeof params.protocolVersion!=='string')return error(id,-32602,'Invalid initialization parameters');
   return rpc(id,{protocolVersion:VERSIONS.has(params.protocolVersion)?params.protocolVersion:VERSION,capabilities:{tools:{}},serverInfo:{name:'idea2hardware-parts-review',version:'0.3.0'}});
  }
  if(method==='ping')return rpc(id,{});
  if(method==='tools/list')return rpc(id,{tools:[tool,termsTool]});
  if(method==='tools/call'){
   if(!isObj(params))return error(id,-32602,'Invalid parameters');
   if(params.name===TERMS){
    const args=params.arguments??{};
    if(!isObj(args)||Object.keys(args).length)return error(id,-32602,'No arguments supported');
    const r=terms();return rpc(id,{content:[{type:'text',text:JSON.stringify(r)}],structuredContent:r});
   }
   if(params.name!==NAME||!isObj(params.arguments))return error(id,-32602,'Unknown tool or invalid parameters');
   const a=params.arguments;
   if(Object.keys(a).length!==2||a.use_case!=='wired-epaper-keyboard'||a.ship_to!=='JP')
    return rpc(id,{isError:true,content:[{type:'text',text:'Unsupported region/use case or unexpected arguments.'}]});
   const r=plan();
   return rpc(id,{content:[{type:'text',text:JSON.stringify(r)}],structuredContent:r});
  }
  return error(id,-32601,'Method not found');
 }
};
