import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import clubs from './api/clubs.js'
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
    if(url.pathname==='/api/clubs')return await clubs(req,res)
    if(/^\/icons\/(top1000\.png|vd-(32|180|192|512)\.png|teams\/[A-Za-z0-9]+\.png|app\.webmanifest)$/.test(url.pathname)){
      const icon=await readFile(new URL('./dist/site'+url.pathname,import.meta.url))
      res.writeHead(200,{'Content-Type':url.pathname.endsWith('.png')?'image/png':'application/manifest+json'})
      res.end(req.method==='HEAD'?undefined:icon)
      return
    }
    const result=await worker.fetch(new Request(url),{})
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(req.method==='HEAD'?undefined:Buffer.from(await result.arrayBuffer()))
  }catch{res.writeHead(500);res.end('Serverfout')}
})
server.listen(port,host,()=>console.log('Voetbaldarts op http://'+host+':'+server.address().port))
