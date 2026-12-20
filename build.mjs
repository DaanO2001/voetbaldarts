import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
const lib=buildSync({entryPoints:['src/online-lib.js'],bundle:true,write:false,globalName:'OnlineLib',minify:true}).outputFiles[0].text
const read = name => readFileSync('src/'+name,'utf8').trim()
const data = name => JSON.stringify(JSON.parse(read(name+'.json'))).replaceAll('<','\\u003c')
const template = read('template.html').replace('<!--CSS-->',()=>read('style.css'))
const game = read('game.js').replace('/*DATA_portraits*/null',()=>data('portraits')).replace('/*DATA_snapshot*/null',()=>data('snapshot')).replace('/*DATA_tables*/null',()=>data('tables'))
function render(live){
  const clubs=read('clubs.js').replace('/*DATA_clubs*/null',()=>data('clubs')).replace('/*DATA_badges*/null',()=>data('badges')).replace('/*DATA_rankLogos*/null',()=>data('rank-logos'))
  const script = ['const LIVE_STATS = '+live+';',game,clubs,read('catalog.js'),'const seed='+data('seed')+';',read('ui.js'),'updateGame(); draw();','if(typeof window!=="undefined"){',lib,'const rankingPlayers='+data('eredivisie')+';',read('ranking.js'),read('online.js'),'}'].join('\n')
  new Function(script)
  return template.replace('<!--JS-->',()=>script)
}
mkdirSync('dist/server',{recursive:true})
writeFileSync('index.html',render(false))
mkdirSync('dist/site',{recursive:true})
writeFileSync('dist/site/index.html',render(false))
const modules = ['catalog','parse','premier','dutch','fm','wf','api'].map(name=>read(name+'.js'))
writeFileSync('dist/server/index.js',['const PAGE='+JSON.stringify(render(true))+';',...modules].join('\n'))
