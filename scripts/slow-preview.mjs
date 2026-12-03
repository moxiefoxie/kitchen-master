// Local GET-only proxy for manual slow-network UI acceptance (~1 Mbit/s per response).
// Start the built Next server on 127.0.0.1:3010, then open 127.0.0.1:3011.
import {createServer} from 'node:http';
const server=createServer(async(req,res)=>{
 if(req.method!=='GET'){res.writeHead(405);res.end();return;}
 try{
  await new Promise(r=>setTimeout(r,300));
  const response=await fetch(new URL(req.url,'http://127.0.0.1:3010'),{headers:{accept:req.headers.accept||'*/*'},signal:AbortSignal.timeout(20000)});
  res.writeHead(response.status,{'content-type':response.headers.get('content-type')||'application/octet-stream','cache-control':'no-store'});
  const data=Buffer.from(await response.arrayBuffer());
  for(let i=0;i<data.length&&!res.destroyed;i+=16384){res.write(data.subarray(i,i+16384));await new Promise(r=>setTimeout(r,125));}
  res.end();
 }catch{if(!res.headersSent)res.writeHead(502);res.end();}
});
server.listen(3011,'127.0.0.1',()=>console.log('Slow local preview: http://127.0.0.1:3011 (GET only)'));
