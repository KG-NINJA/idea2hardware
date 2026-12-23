import worker from './worker.mjs';
let buf=Buffer.alloc(0),large=false;
for await(const chunk of process.stdin){
 let i=0;
 while(i<chunk.length){
  const end=chunk.indexOf(10,i), next=end<0?chunk.length:end;
  if(!large){
   if(next-i+buf.length>4096){large=true;buf=Buffer.alloc(0);}
   else buf=Buffer.concat([buf,chunk.subarray(i,next)]);
  }
  if(end>=0){
   if(large){
    process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Input limit exceeded'}})+'\n');
   }else if(buf.length){
    const req=new Request('https://local.invalid/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:buf});
    const r=await worker.fetch(req,{PARTS_MCP_ENABLED:'1'});
    if(r.body)process.stdout.write(await r.text()+'\n');
   }
   buf=Buffer.alloc(0);large=false;
  }
  i=end<0?chunk.length:end+1;
 }
}
