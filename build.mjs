import {cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
const lib=buildSync({entryPoints:['src/online-lib.js'],bundle:true,write:false,globalName:'OnlineLib',minify:true}).outputFiles[0].text
const officialIds=JSON.parse(readFileSync('supabase.sql','utf8').match(/official_ids constant int\[\]:=array(\[[\d,]+\])/)[1])
const read = name => readFileSync('src/'+name,'utf8').trim().replace('/*OFFICIAL_IDS*/null',JSON.stringify(officialIds))
const data = name => JSON.stringify(JSON.parse(read(name+'.json'))).replaceAll('<','\\u003c')
// Keep the standalone page and the server version self-contained.
const fontDir='node_modules/@fontsource/poppins/'
const fonts=[400,500,600,700,800,900,'900-italic'].map(weight=>{
  const css=readFileSync(fontDir+weight+'.css','utf8')
  return css.slice(css.indexOf('/* poppins-latin-ext-')).replace(
    /src: url\(\.\/files\/([a-z0-9-]+\.woff2)\)[^;]+;/g,
    (_,file)=>"src:url(data:font/woff2;base64,"+readFileSync(fontDir+'files/'+file).toString('base64')+") format('woff2');"
  )
}).join('\n')
const license=readFileSync(fontDir+'LICENSE','utf8')
const template = read('template.html').replace('<!--CSS-->',()=>'/* '+license+' */\n'+fonts+'\n'+read('style.css')+'\n'+read('lobby.css'))
const game = read('game.js').replace('/*DATA_portraits*/null',()=>data('portraits')).replace('/*DATA_snapshot*/null',()=>data('snapshot')).replace('/*DATA_tables*/null',()=>data('tables'))
function render(live,split=false){
  const clubs=read('clubs.js').replace('/*DATA_clubs*/null',()=>data('clubs')).replace('/*DATA_badges*/null',()=>data('badges')).replace('/*DATA_rankLogos*/null',()=>data('rank-logos'))
  const script = ['const LIVE_STATS = '+live+';',game,clubs,read('report.js'),read('catalog.js'),'const seed='+data('seed')+';',read('ui.js'),'updateGame(); draw();','if(typeof window!=="undefined"){',lib,'const rankingPlayers='+data('eredivisie')+';',read('ranking.js'),read('challenges.js'),read('rules.js'),read('lobby.js'),read('online.js'),'const extraClubs='+data('extra-clubs')+';const clubPacks='+(split?'null':data('club-packs'))+';',read('browse.js'),'}'].join('\n')
  new Function(script)
  return template.replace('<!--JS-->',()=>script)
}
mkdirSync('dist/server',{recursive:true})
writeFileSync('index.html',render(false))
mkdirSync('dist/site',{recursive:true})
cpSync('icons','dist/site/icons',{recursive:true})
writeFileSync('dist/site/index.html',render(false,true))
mkdirSync('dist/site/clubs',{recursive:true})
for(const [id,rows] of Object.entries(JSON.parse(read('club-packs.json'))))writeFileSync('dist/site/clubs/'+id+'.json',JSON.stringify(rows))
const modules = ['transfer','catalog','parse','premier','dutch','fm','wf','api'].map(name=>read(name+'.js').replace(/^export function unpack/,'function unpack'))
writeFileSync('dist/server/index.js',['const PAGE='+JSON.stringify(render(true))+';',...modules].join('\n'))
