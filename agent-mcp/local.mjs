import { createServer } from 'node:http';
import worker from './worker.mjs';
const PORT=Number(process.env.PORT??8792);
if(!Number.isInteger(PORT)||PORT<0||PORT>65535)throw Error('invalid port');
const s=createServer(async(req,res)=>{
 if(req.headers.host!=='127.0.0.1:'+s.address().port){res.writeHead(403).end();return;}
 try{
  const h={method:req.method,headers:req.headers};
  if(req.method==='POST'){h.body=req;h.duplex='half';}
  const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,h),{PARTS_MCP_ENABLED:'1'});
  res.writeHead(r.status,Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
 }catch{res.writeHead(400).end();}
});
s.requestTimeout=10000;
s.listen(PORT,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port+'/mcp'));
