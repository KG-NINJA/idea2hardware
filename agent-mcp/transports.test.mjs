import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
const make=(id,method,params)=>({jsonrpc:'2.0',...(id===null?{}:{id}),method,params});
const flow=[
 make(1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}),
 make(null,'notifications/initialized'),
 make(2,'tools/list',{}),
 make(3,'tools/call',{name:'prepare_parts_review',arguments:{use_case:'wired-epaper-keyboard',ship_to:'JP'}}),
 make(4,'tools/call',{name:'get_selection_report_scope',arguments:{}})
];
test('stdio subprocess end-to-end',async()=>{
 const p=spawn(process.execPath,['stdio.mjs']);
 let raw='';p.stdout.setEncoding('utf8').on('data',x=>raw+=x);
 p.stdin.end(flow.map(x=>JSON.stringify(x)+'\n').join(''));
 assert.equal((await once(p,'close'))[0],0);
 const r=raw.trim().split('\n').map(JSON.parse);
 assert.deepEqual(r.map(x=>x.id),[1,2,3,4]);
 assert.equal(r[0].result.serverInfo.version,'0.3.0');
 assert.equal(r[1].result.tools.length,2);
 assert.equal(r[2].result.structuredContent.cart_url,null);
 assert.equal(r[3].result.structuredContent.status,'proposal_not_for_sale');
});
test('HTTP subprocess: initialize, tool discovery and both tools',async()=>{
 const p=spawn(process.execPath,['local.mjs'],{env:{...process.env,PORT:'0'}});
 const done=once(p,'exit');
 try{
  const [url]=await once(createInterface({input:p.stdout}),'line');
  for(const x of flow){
   const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':'2025-11-25'},body:JSON.stringify(x)});
   if(!x.id){assert.equal(res.status,202); continue;}
   assert.equal(res.status,200);
   const j=await res.json();assert.equal(j.id,x.id);
   if(x.id===2)assert.equal(j.result.tools.length,2);
   if(x.id===3)assert.equal(j.result.structuredContent.can_place_order,false);
   if(x.id===4)assert.equal(j.result.structuredContent.can_charge,false);
  }
 }finally{p.kill();await done;}
});
