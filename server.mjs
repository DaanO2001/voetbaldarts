import {createServer} from 'node:http'
import worker from './dist/server/index.js'
const port=Number(process.env.PORT||3000)
const host=process.env.HOST||'127.0.0.1'
const cache=new Map()
globalThis.caches={default:{
  async put(req,res){cache.set(req.url,await res.text())},
  async match(req){const value=cache.get(req.url);return value?new Response(value):undefined}
}}
const server=createServer(async (req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
    const url=new URL(req.url,'http://localhost')
    const result=await worker.fetch(new Request(url),{})
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(req.method==='HEAD'?undefined:Buffer.from(await result.arrayBuffer()))
  }catch{res.writeHead(500);res.end('Serverfout')}
})
server.listen(port,host,()=>console.log('Voetbaldarts op http://'+host+':'+server.address().port))
