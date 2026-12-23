import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const url='https://preview.invalid/mcp', enabled={PARTS_MCP_ENABLED:'1'};
const hdr={'Content-Type':'application/json','Accept':'application/json, text/event-stream'};
const msg=(method,params)=>({jsonrpc:'2.0',id:12,method,params});
function req(body, headers={}, custom={}){
 return new Request(custom.url??url,{method:custom.method??'POST',headers:{...hdr,...headers},
  ...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});
}
const call=(method,params,headers)=>worker.fetch(req(msg(method,params),headers),enabled);
const plan=()=>call('tools/call',{name:'prepare_parts_review',arguments:{use_case:'wired-epaper-keyboard',ship_to:'JP'}});
test('deploy defaults off independently of request fields',async()=>assert.equal((await worker.fetch(req(msg('tools/list')))).status,404));
test('only /mcp exists',async()=>assert.equal((await worker.fetch(req(msg('tools/list'),{},{url:'https://preview.invalid/pay'}),enabled)).status,404));
test('initialization protocol, ID, capabilities, no session ID',async()=>{
 const r=await call('initialize',{protocolVersion:'2025-11-25'}), j=await r.json();
 assert.equal(j.result.protocolVersion,'2025-11-25');assert.equal(j.id,12);
 assert.deepEqual(j.result.capabilities,{tools:{}});assert.equal(r.headers.get('Mcp-Session-Id'),null);
});
test('unsupported requested version is negotiated; invalid HTTP version is rejected',async()=>{
 assert.equal((await (await call('initialize',{protocolVersion:'2099-01-01'})).json()).result.protocolVersion,'2025-11-25');
 assert.equal((await call('tools/list',undefined,{'MCP-Protocol-Version':'2099-01-01'})).status,400);
});
test('initialized notification accepts with empty 202',async()=>{
 const r=await worker.fetch(req({jsonrpc:'2.0',method:'notifications/initialized'}),enabled);
 assert.equal(r.status,202);assert.equal(await r.text(),'');
});
test('lists exactly two read-only tools with bounded schema',async()=>{
 const j=await(await call('tools/list')).json();assert.equal(j.result.tools.length,2);
 assert.equal(j.result.tools[0].annotations.readOnlyHint,true);assert.equal(j.result.tools[0].inputSchema.additionalProperties,false);
});
test('real SKU documented but explicitly not compatible or order-ready',async()=>{
 const x=(await (await plan()).json()).result.structuredContent;
 assert.equal(x.parts[0].candidate.manufacturer_sku,'102010428');
 assert.equal(x.parts[0].candidate.shop_sku,'7634');assert.equal(x.parts[0].approved_exact_part,null);
 assert.equal(x.parts.filter(p=>p.candidate).length,3);
 assert(x.parts.every(p=>p.approved_exact_part===null));
 assert.equal(x.parts.find(p=>p.role==='enclosure').candidate,null);
 for(const k of ['current_price','in_stock','shipping','tax','order_total','cart_url','checkout_url','selection_fee','payment_url'])assert.equal(x[k],null);
 for(const k of ['can_place_order','can_charge','can_wire_or_power'])assert.equal(x[k],false);
});
test('rejects unsupported region, free text, payment and address in arguments',async()=>{
 for(const extra of [{ship_to:'US'},{address:'synthetic'},{pay:true},{idea:'synthetic'}]){
  const r=await call('tools/call',{name:'prepare_parts_review',arguments:{use_case:'wired-epaper-keyboard',ship_to:'JP',...extra}});
  assert.equal((await r.json()).result.isError,true);
 }
});
test('no destructive tool and no session streams',async()=>{
 assert.equal((await(await call('tools/call',{name:'place_order',arguments:{}})).json()).error.code,-32602);
 for(const method of ['GET','DELETE'])assert.equal((await worker.fetch(req(undefined,{},{method}),enabled)).status,405);
});
test('origin, media and Accept guarded',async()=>{
 assert.equal((await call('tools/list',undefined,{Origin:'https://unknown.invalid'})).status,403);
 assert.equal((await call('tools/list',undefined,{'Content-Type':'text/plain'})).status,415);
 assert.equal((await call('tools/list',undefined,{Accept:'application/json, text/event-stream;q=0'})).status,406);
});
test('malformed, oversized and batch requests fail conservatively',async()=>{
 for(const body of ['{','null','[]',JSON.stringify({jsonrpc:'2.0',id:null,method:'tools/list'})])
  assert.equal((await worker.fetch(req(body),enabled)).status,400);
 assert.equal((await worker.fetch(req('x'.repeat(4097)),enabled)).status,413);
});

test('proposed fee separate from the parts and not chargeable',async()=>{
 const x=(await(await call('tools/call',{name:'get_selection_report_scope'})).json()).result.structuredContent;
 assert.deepEqual(x.example_service_fee,{currency:'USD',minor_units:900,price_approved:false});
 assert.equal(x.payment_url,null);assert.equal(x.checkout_url,null);assert.equal(x.can_charge,false);assert.equal(x.fee_covers_parts,false);
 assert.equal(x.status,'proposal_not_for_sale');
 assert.equal((await(await call('tools/call',{name:'get_selection_report_scope',arguments:{order:'yes'}})).json()).error.code,-32602);
});
