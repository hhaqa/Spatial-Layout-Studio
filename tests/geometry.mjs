import assert from 'node:assert/strict';
import {layout} from '../plugin/Spatial Layout Studio/layout.js';
const kinds = ['grid','curve','circle','dock','spiral','sphere','cylinder','carousel','honeycomb','timeline','showcase','path'];
const close=(a,b)=>assert(Math.abs(a-b)<1e-7, a+' vs '+b);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const diameter=s=>Math.hypot(s.w,s.h,s.d);
const path=Object.freeze([{x:0,y:0},{x:.5,y:.5},{x:.5,y:.5},{x:1,y:1},{x:0,y:1},{x:1,y:0}]);
let cases=0, pairs=0;
for (const kind of kinds) {
    for (const count of [0,1,2,3,4,5,7,12,20,50,101,200]) {
        const sizes=Array.from({length:count},(_,i)=>({w:3+i%7*2,h:12+i%5*2,d:3+i%3}));
        for (const config of [{radius:1,spacing:9,columns:1,angle:360},{radius:70,spacing:0,columns:3,angle:15},{radius:180,spacing:8,columns:0,angle:120}]) {
            const options=Object.freeze({...config,sizes,path});
            const points=layout(kind,count,options);
            const neutral=layout(kind,count,{...options,height:123,face:false});
            const disabled=layout(kind,count,{...options,smart:false});
            assert.deepEqual(disabled,layout(kind,count,{...options,smart:false,sizes:[]}));
            assert.equal(points.length,count);
            assert.deepEqual(points,layout(kind,count,options));
            cases++;
            points.forEach((a,i)=>{
                assert(Object.values(a).every(Number.isFinite));
                close(neutral[i].x,a.x);
                close(neutral[i].y,a.y+123);
                close(neutral[i].z,a.z);
                close(neutral[i].yaw,0);
                close(neutral[i].pitch,0);
                for(let j=0;j<i;j++) {
                    const b=points[j], gap=options.spacing-1e-7;
                    if(['grid','dock','timeline'].includes(kind)) {
                        const sx=(sizes[i].w+sizes[j].w)/2, sy=(sizes[i].h+sizes[j].h)/2;
                        assert(Math.abs(a.x-b.x)>=sx+gap || Math.abs(a.y-b.y)>=sy+gap);
                    } else {
                        assert(dist(a,b)>=(diameter(sizes[i])+diameter(sizes[j]))/2+gap,kind+' overlaps');
                    }
                    pairs++;
                }
            });
        }
    }
    assert.equal(layout(kind,12,{angle:NaN,radius:Infinity,path:[null,{}]}).length,12);
}
for(const kind of ['circle','cylinder','sphere','carousel']) {
    const points=layout(kind,20,{radius:150,columns:10});
    for (const p of points) {
        const a=p.yaw*Math.PI/180, b=p.pitch*Math.PI/180;
        const radius=Math.hypot(p.x,p.z,kind==='sphere'?p.y:0);
        close(radius,150);
        const sign=kind==='carousel'?1:-1;
        close(Math.sin(a)*Math.cos(b),sign*p.x/radius);
        close(Math.cos(a)*Math.cos(b),sign*p.z/radius);
        if(kind==='sphere')close(-Math.sin(b),-p.y/radius);
    }
}
const segment=layout('path',5,{radius:100,path:[{x:0,y:0},{x:.01,y:0},{x:1,y:0}]});
assert.deepEqual(segment.map(p=>p.x),[-100,-50,0,50,100]);
assert(segment.every(p=>p.y===100 && p.z===0));
const loop=layout('path',4,{radius:100,path:[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1},{x:0,y:0}]});
assert.deepEqual(loop.map(p=>[p.x,p.y]),[[-100,100],[100,100],[100,-100],[-100,-100]]);
assert.equal(new Set(kinds.map(k=>JSON.stringify(layout(k,12)))).size,12);
console.log(kinds.length+' layouts, '+cases+' configurations, '+pairs+' pair checks passed. Rotations, paths and deterministic placement verified.');
