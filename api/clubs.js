import {unpack} from '../src/transfer.js'

const origin='https://www.transfermarkt.nl'
async function page(path,signal){
  const response=await fetch(origin+path,{signal})
  if(!response.ok)throw Error('Transfermarkt niet bereikbaar')
  return response.text()
}

function searchResults(html,next){
  if(!html.includes('content-box-headline'))throw Error('Onbekend resultaat')
  const clubs=[]
  for(const row of html.split('suche-vereinswappen').slice(1)){
    const match=row.split('</table>')[0].match(/<a title="([^"]+)" href="\/([a-z0-9-]+)\/startseite\/verein\/([1-9]\d{0,7})"/)
    if(!match)continue
    const [,name,slug,id]=match
    clubs.push([name.replaceAll('&amp;','&').replaceAll('&#039;',"'"),slug,id])
  }
  return {clubs,more:html.includes('Verein_page='+next+'"')}
}

async function records(slug,id,signal){
  const url='/'+slug+'/rekordspieler/verein/'+id
  const first=await page(url,signal)
  const total=Number(first.match(/icon-last-page[^]+?pagina (\d+)/)?.[1]||1)
  if(total>80||(!first.includes('icon-last-page')&&first.includes('/verein/'+id+'/page/2"')))throw Error('Onvolledige lijst')
  const pages=[unpack(first,false)]
  let next=2
  async function load(){
    while(next<=total){
      const n=next++
      const rows=unpack(await page(url+'/page/'+n,signal),false)
      if(!rows.length||rows[0][0]===pages[0][0]?.[0])throw Error('Onvolledige pagina')
      pages[n-1]=rows
    }
  }
  if(!pages[0].length)throw Error('Geen statistieken')
  await Promise.all([load(),load(),load()])
  const rows=pages.flat()
  if(rows.length<2||pages.slice(0,-1).some(p=>p.length!==25))throw Error('Onvolledige lijst')
  return {rows}
}

export default async function clubs(req,res){
  const params=new URL(req.url,'http://localhost').searchParams
  const q=params.get('q')?.trim(),n=Number(params.get('page')||1)
  const id=params.get('id'),slug=params.get('slug')
  res.setHeader('Content-Type','application/json; charset=utf-8')
  const abort=new AbortController()
  const timeout=setTimeout(()=>abort.abort(),48000)
  try{
    let data
    if(req.method==='GET'&&q?.length>=2&&q.length<=80&&Number.isInteger(n)&&n>=1&&n<=100){
      const path='/schnellsuche/ergebnis/schnellsuche?query='+encodeURIComponent(q)+(n>1?'&Verein_page='+n:'')
      data=searchResults(await page(path,abort.signal),n+1)
    }else if(req.method==='GET'&&/^[1-9]\d{0,7}$/.test(id||'')&&/^[a-z0-9-]{1,120}$/.test(slug||'')){
      data=await records(slug,id,abort.signal)
    }else{
      res.statusCode=400
      return res.end('{}')
    }
    res.setHeader('Cache-Control','public, s-maxage=86400, stale-while-revalidate=604800')
    res.end(JSON.stringify(data))
  }catch{
    res.statusCode=502
    res.end('{}')
  }finally{
    clearTimeout(timeout)
    abort.abort()
  }
}
