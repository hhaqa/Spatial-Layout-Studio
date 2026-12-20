import * as fs from 'LensStudio:FileSystem';

const V=(x,y,z)=>new vec3(x,y,z);
const vector=p=>V(p.x,p.y,p.z);
const valid=o=>!!o&&!Editor.isNull(o);
const same=(a,b)=>valid(a)?valid(b)&&(a===b||a.isSame(b)):!valid(b);
const finite=v=>[v.x,v.y,v.z].every(Number.isFinite);
const unit=1;
function group(project,label,fn){
 const history=project.history;
 if(history&&history.executeAsGroup)history.executeAsGroup(label,fn);
 else fn();
}
function snapshot(o){
 const t=o.localTransform;
 return {position:vector(t.position),rotation:vector(t.rotation),scale:vector(t.scale)};
}
function measure(o,t){
 let extent=[0,0,0],found=false;
 function visit(item,scale,offset,depth){
  if(depth>10)return;
  for(const visual of item.getComponents('RenderMeshVisual')){
   const mesh=visual.mesh;
   if(!valid(mesh))continue;
   const b=mesh.info||mesh,lo=b.aabbMin,hi=b.aabbMax;
   if(!lo||!hi||!finite(lo)||!finite(hi))continue;
   found=true;
   const bounds=scale.map((v,i)=>Math.abs(v)*Math.max(Math.abs(lo['xyz'[i]]),Math.abs(hi['xyz'[i]])));
   for(let i=0;i<3;i++)extent[i]=Math.max(extent[i],2*(offset[i]+(depth&&offset.some(v=>v>0)?Math.hypot(...bounds):bounds[i])));
  }
  for(let j=0;j<item.getChildrenCount();j++){
   const child=item.getChildAt(j),tr=child.localTransform;
   visit(child,scale.map((v,i)=>v*tr.scale['xyz'[i]]),offset.map((v,i)=>v+Math.abs(scale[i]*tr.position['xyz'[i]])),depth+1)
  }
 }
 visit(o,[t.scale.x,t.scale.y,t.scale.z],[0,0,0],0);
 const [w,h,d]=found?extent.map(v=>Math.max(.1,v)):[28,35,4];
 return {w,h,d,estimated:!found};
}
function begin(model,items,isDemo=false){
 if(items.length>200)throw Error("Choose up to 200 objects at a time.");
 if(!items.length||items.some(o=>!valid(o)||o.type!=='SceneObject'))throw Error('Select 3D objects in Scene Hierarchy first.');
 const parent=items[0].getParent();
 for(const o of items){
  if(!same(parent,o.getParent()))throw Error('Select siblings under one parent.');
  if(o.components.some(c=>/Camera|ScreenTransform|Canvas|DeviceTracking/.test(c.type)))throw Error('Select 3D objects only. Exclude cameras and screen UI.');
 }
 const originals=items.map(snapshot),center={};
 for(const k of ['x','y','z'])center[k]=originals.reduce((s,t)=>s+t.position[k],0)/items.length;
 const sizes=items.map((o,i)=>isDemo?{w:28,h:35,d:4}:measure(o,originals[i]));
 return {project:model.project,items,parent,center,originals,sizes,isDemo};
}
export function demoGroup(model){
 return model.project.scene.rootSceneObjects.find(o=>o.name==='Spatial Layout • Tiles'&&o.getChildrenCount()>0);
}
export function capture(model,group=null){
 const items=group?Array.from({length:group.getChildrenCount()},(_,i)=>group.getChildAt(i)):Array.from(model.project.selection.entities);
 if(!group&&items.length===1&&items[0].type==='SceneObject'&&items[0].name==='Spatial Layout • Tiles')return capture(model,items[0]);
 if(items.length<2)throw Error('Select at least two objects under the same parent, or use the demo.');
 return begin(model,items);
}
function check(model,s){
 if(!s||!valid(s.project)||!s.items.every(o=>valid(o)&&same(s.parent,o.getParent())))throw Error('Objects changed. Select them again.');
 if(model.project!==s.project&&model.project.projectDirectory.toString()!==s.project.projectDirectory.toString())throw Error('Select objects in the current project.');
}
export function read(s){
 return s.items.map(o=>{
  const t=o.localTransform,p=t.position,r=t.rotation;
  return {x:p.x-s.center.x,y:p.y-s.center.y,z:p.z-s.center.z,yaw:r.y/unit,pitch:r.x/unit,roll:r.z/unit};
 });
}
function write(o,p){
 const t=o.localTransform;
 t.position=vector(p.position);
 t.rotation=vector(p.rotation);
}
function edit(model,s,next,title){
 check(model,s);
 if(next.length!==s.items.length||next.some(t=>!finite(t.position)||!finite(t.rotation)))throw Error('Invalid layout. Check selection and settings.');
 const old=s.items.map(snapshot);
 group(model.project,title,()=>{
  try{s.items.forEach((o,i)=>write(o,next[i]))}
  catch(e){s.items.forEach((o,i)=>write(o,old[i]));throw e}
 });
}
export function apply(model,s,poses){
 const c=s.center;
 edit(model,s,poses.map((p,i)=>({
  position:V(c.x+p.x,c.y+p.y,c.z+p.z),
  rotation:p.yaw==null?s.originals[i].rotation:V(unit*(p.pitch||0),unit*p.yaw,unit*(p.roll||0))
 })),'Apply spatial layout');
}
export function reset(model,s){edit(model,s,s.originals,'Restore original layout')}

// Rounded solid collectible tiles. One shared GLB asset per color, no external texture dependencies.
function tile(rgb,variant){
 const parts=[],doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Orbit',mesh:0}],meshes:[{primitives:[]}],materials:[],accessors:[],bufferViews:[],buffers:[]};
 let length=0;
 function chunk(a,type,extra){
  const id=parts.length;
  doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:a.byteLength});
  doc.accessors.push({bufferView:id,componentType:5126,count:a.length/3,type,...extra});
  parts.push(new Uint8Array(a.buffer));length+=a.byteLength;return id;
 }
 function solid(poly,z0,z1,color){
  const vertices=[],normals=[],min=[1,1,1],max=[-1,-1,-1];
  function tri(a,b,c,n){
   for(const point of [a,b,c])for(let i=0;i<3;i++){
    const v=Math.fround(point[i]/100);vertices.push(v);normals.push(n[i]);
    min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v);
   }
  }
  poly.forEach(([x,y],i)=>{
   const [u,v]=poly[(i+1)%poly.length],d=Math.hypot(u-x,v-y),n=[(v-y)/d,(x-u)/d,0];
   const a=[x,y,z0],b=[u,v,z0],c=[u,v,z1],e=[x,y,z1];
   tri(a,b,c,n);tri(a,c,e,n);tri([0,0,z1],e,c,[0,0,1]);tri([0,0,z0],b,a,[0,0,-1]);
  });
  const material=doc.materials.length;
  doc.materials.push({name:'Finish '+material,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:.18,roughnessFactor:.48},emissiveFactor:color.map(c=>c*.72)});
  doc.meshes[0].primitives.push({attributes:{POSITION:chunk(new Float32Array(vertices),'VEC3',{min,max}),NORMAL:chunk(new Float32Array(normals),'VEC3',{})},material});
 }
 function rounded(w,h,r){
  const points=[];
  for(let j=0;j<4;j++)for(let i=0;i<=6;i++){
   const a=(j+i/6)*Math.PI/2;
   points.push([(j===0||j===3?1:-1)*(w-r)+r*Math.cos(a),(j<2?1:-1)*(h-r)+r*Math.sin(a)]);
  }
  return points;
 }
 solid(rounded(14,17.5,4),-2,1,rgb);
 solid(rounded(13,16.5,3),1,1.3,[.018,.034,.091]);
 const n=variant+3;
 solid(Array.from({length:n},(_,i)=>[9*Math.sin(-2*Math.PI*i/n),9*Math.cos(2*Math.PI*i/n)]),1.3,1.8,rgb);
 solid(rounded(2,2,1.95),1.8,2,[.96,.95,.9]);
 doc.buffers.push({byteLength:length});
 let header=JSON.stringify(doc);while(header.length%4)header+=' ';
 const bytes=new Uint8Array(28+header.length+length);let offset=0;
 for(const part of [new Uint8Array(new Uint32Array([0x46546c67,2,bytes.length,header.length,0x4e4f534a]).buffer),Uint8Array.from(header,c=>c.charCodeAt(0)),new Uint8Array(new Uint32Array([length,0x004e4942]).buffer),...parts]){
  bytes.set(part,offset);offset+=part.length;
 }
 return bytes;
}
export async function demo(model,count=12){
 const project=model.project,mgr=project.assetManager,items=[],sources=[];
 const colors=[[.04,.86,.72],[.98,.27,.1],[.33,.23,.99],[1,.69,.04],[.96,.13,.54],[.07,.54,1]];
 const cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols);
 const root=project.scene.createSceneObject('Spatial Layout • Tiles');
 try{
  for(let i=0;i<count;i++){
   const k=i%colors.length;
   if(!sources[k]){
    const path=model.temp.appended('Orbit '+(k+1)+'.glb');
    fs.writeFile(path,tile(colors[k],k));
    const result=await mgr.importExternalFileAsync(path,new Editor.Path(''),Editor.Model.ResultType.Packed);
    if(!result||!valid(result.primary))throw Error('Tile import failed.');
    sources[k]=result.primary;
   }
   const obj=(await mgr.instantiate([sources[k]]))[0];
   obj.setParent(root);
   obj.name='Tile '+(i+1);
   obj.localTransform.position=V((i%cols-(cols-1)/2)*37,((rows-1)/2-Math.floor(i/cols))*44,-480);
   items.push(obj);
  }
  return begin(model,items,true);
 }catch(err){if(valid(root))root.destroy();throw err}
}
export async function exportPackage(model,s,attach){
 check(model,s);
 const project=model.project,mgr=project.assetManager;
 const actions=model.pluginSystem.findInterface(Editor.IPackageActions);
 if(!actions)throw Error('Package actions are unavailable.');
 const folder=project.projectDirectory.appended('Spatial Exports');
 if(!fs.exists(folder))fs.createDir(folder,{recursive:true});
 let name='Spatial Layout',v=2;
 while(fs.exists(folder.appended(name+'.lspkg'))||mgr.assets.some(a=>a.name===name||a.name===name+' Group'))name='Spatial Layout '+v++;
 const output=folder.appended(name+'.lspkg');
 const root=project.scene.createSceneObject(name);
 try{
  root.localTransform.position=vector(s.center);
  const poses=read(s);
  const children=s.items.map((item,i)=>{
   const child=item.copy(),p=poses[i],t=snapshot(item);
   root.addChildAt(child,i);
   child.localTransform.position=vector(p);
   child.localTransform.rotation=t.rotation;
   child.localTransform.scale=t.scale;
   return child;
  });
  if(attach)await attach(root,children);
  const path=new Editor.Model.SourcePath(new Editor.Path(''),Editor.Model.SourceRootDirectory.Assets);
  const prefab=mgr.saveAsPrefab(root,path,name+' Group');
  if(!valid(prefab))throw Error('Prefab creation failed.');
  const meta=mgr.createPackage([prefab.fileMeta],path,name,Editor.Model.PackageOption.Unpacked);
  const descriptor=[meta.nativePackageDescriptor,meta.primaryAsset,...(meta.assets||[])].find(a=>valid(a)&&a.type==='NativePackageDescriptor');
  if(!descriptor)throw Error('Missing package descriptor.');
  descriptor.description='Spatial Layout Studio | Add the group prefab to a 3D scene.';
  const options=new Editor.Model.ExportOptions();
  options.packagePolicy=Editor.Assets.PackagePolicy.CanBeUnpacked;
  actions.exportPackage(descriptor,output,options);
  if(!fs.exists(output)||fs.readBytes(output).length<16)throw Error('Package was not written.');
  return output.toString();
 }finally{if(valid(root))root.destroy()}
}
