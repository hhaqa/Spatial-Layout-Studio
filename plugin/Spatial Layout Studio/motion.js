// Same cm positions in the preview and in the exported prefab.
export function blend(a,b,t) {
 const s=Math.max(0,Math.min(1,t)), k=s*s*(3-2*s);
 if(a.length!==b.length)throw Error('Capture the start again for this selection.');
 return a.map((v,i)=>{
  const p=b[i],d=(u,w)=>u+(w-u)*k;
  return {x:d(v.x,p.x),y:d(v.y,p.y),z:d(v.z,p.z),
   yaw:v.yaw+(((p.yaw-v.yaw)%360+540)%360-180)*k,pitch:d(v.pitch,p.pitch)};
 });
}
export function runtime(a,b,seconds,rotate,spin){
 if(!a.length||a.length!==b.length||!Number.isFinite(seconds)||seconds<=0)throw Error('Invalid motion');
 const frames=[a,b].map(set=>set.map(o=>[o.x,o.y,o.z,o.yaw,o.pitch].map(x=>{
  if(!Number.isFinite(x))throw Error('Invalid layout');return +x.toFixed(5)
 })));
 return `// Spatial Layout Studio | portable animation
var frames=${JSON.stringify(frames)},duration=${seconds},rotate=${!!rotate},spin=${!!spin};
var root=script.getSceneObject(),elapsed=0,targets=[];
function angle(y,x){
 return quat.angleAxis(y*Math.PI/180,new vec3(0,1,0)).multiply(quat.angleAxis(x*Math.PI/180,new vec3(1,0,0)));
}
function update(t){
 var phase=(t/duration)%2;
 var k=phase>1?2-phase:phase;
 k=k*k*(3-2*k);
 var u=spin?-t*2*Math.PI/duration:0,c=Math.cos(u),s=Math.sin(u);
 for(var i=0;i<targets.length;i++){
  var item=targets[i];if(isNull(item.tr))continue;
  var a=item.a,b=item.b,x=a[0]+(b[0]-a[0])*k,z=a[2]+(b[2]-a[2])*k;
  item.tr.setLocalPosition(new vec3(x*c+z*s,a[1]+(b[1]-a[1])*k,z*c-x*s));
  if(rotate)item.tr.setLocalRotation(spin?angle(u*180/Math.PI,0).multiply(item.qa):quat.slerp(item.qa,item.qb,k));
 }
}
script.createEvent("OnStartEvent").bind(function(){
 if(root.getChildrenCount()!==frames[0].length){print("Layout motion: keep the exported child order and count.");return;}
 for(var i=0;i<root.getChildrenCount();i++){
  var a=frames[0][i],b=frames[1][i];
  targets.push({tr:root.getChild(i).getTransform(),a:a,b:b,qa:angle(a[3],a[4]),qb:angle(b[3],b[4])});
 }
 update(0);
 script.createEvent("UpdateEvent").bind(function(e){elapsed+=e.getDeltaTime();update(elapsed);});
});`;
}
