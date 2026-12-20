function dutch(html,eu){
let a=[],seen=new Set()
for(let tr of html.split(/<tr[ >]/i)){
let m=tr.match(/speler(?:ere|ec)\.php\?persid=(\d+)['"]>([\s\S]*?)<\/a>/)
if(!m||seen.has(m[1]))continue
let cells=tr.split('</a>')[1].split(/<td[^>]*>/).slice(1).map(t=>clean(t).replaceAll('&nbsp;','').trim())
if(!/^\d+$/.test(cells[0]))continue
let n=clean(m[2]),apps=+cells[0],goals=+cells[eu?5:1],minutes=+cells[eu?4:3]
if(!n||!apps||!Number.isFinite(goals))continue
a.push([n,apps,Number.isFinite(minutes)?minutes:null,0,goals]);seen.add(m[1])}
if(a.length<(eu?2300:8000))throw Error('Onvolledig register')
return a}
