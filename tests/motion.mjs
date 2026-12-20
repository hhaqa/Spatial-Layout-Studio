import assert from 'node:assert/strict';
import {layout} from '../plugin/Spatial Layout Studio/layout.js';
import {runtime,blend} from '../plugin/Spatial Layout Studio/motion.js';
import vm from 'node:vm';
const types='grid curve circle dock spiral sphere cylinder carousel honeycomb timeline showcase path'.split(' ');
function exercise(a,b,spin){
 const handlers={},tr=a.map(()=>({setLocalPosition(p){this.p=p},setLocalRotation(r){this.r=r}}));
 const script={getSceneObject:()=>({getChildrenCount:()=>a.length,getChild:i=>({getTransform:()=>tr[i]})}),createEvent:k=>({bind:cb=>handlers[k]=cb})};
 class V{constructor(x,y,z){Object.assign(this,{x,y,z})}}
 const q={angleAxis:()=>q,multiply:()=>q,slerp:()=>q};
 vm.runInNewContext(runtime(a,b,2,true,spin),{script,vec3:V,quat:q,isNull:x=>!x});
 handlers.OnStartEvent();
 for(let j=0;j<=8;j++){
  const p=spin?layout('carousel',a.length,{phase:j*90}):blend(a,b,j<=4?j/4:2-j/4);
  tr.forEach((item,i)=>{for(let k of ['x','y','z'])assert.ok(Math.abs(item.p[k]-p[i][k])<1e-4);assert(item.r)});
  handlers.UpdateEvent({getDeltaTime:()=>.5});
 }
}
for(let a of types)for(let b of types)exercise(layout(a,12),layout(b,12),false);
exercise(layout('carousel',12),layout('carousel',12),true);
console.log('144 motion pairs + carousel spin verified against preview positions.');
