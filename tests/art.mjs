import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {layout} from '../plugin/Spatial Layout Studio/layout.js'
import {icon,pathArt,preview} from '../plugin/Spatial Layout Studio/art.js'
const kinds='grid curve circle dock spiral sphere cylinder carousel honeycomb timeline showcase path'.split(' ')
const path=[{x:0,y:0},{x:.4,y:.7},{x:.7,y:.1},{x:1,y:1}]
const icons=new Set(),svgs=[]
for(const k of kinds){
 for(const active of [true,false]){const s=icon(k,active);icons.add(s);svgs.push(s)}
 for(const n of [0,1,12,50]){
  const poses=layout(k,n,{path}),copy=JSON.stringify(poses)
  for(const view of [0,45,90,180]){
   const s=preview(poses,k,340,170,view)
   assert.equal((s.match(/<g transform=/g)||[]).length,n)
   assert.equal(JSON.stringify(poses),copy)
   svgs.push(s)
  }
 }
}
assert.equal(icons.size,24)
for(const p of [[],path.slice(0,1),path])svgs.push(pathArt(p,340,170))
assert.ok(svgs.at(-1).includes('M0 0L136 119L238 17L340 170'))
for(const s of svgs)assert.doesNotMatch(s,/NaN|Infinity|undefined/)
const r=spawnSync('python3',['-c','import sys,xml.etree.ElementTree as E; E.fromstring(sys.stdin.read())'],{input:'<all>'+svgs.join('')+'</all>'})
assert.equal(r.status,0,r.stderr?.toString())
console.log(svgs.length+' SVGs validated across 12 layouts, 4 view angles and 4 object counts')
