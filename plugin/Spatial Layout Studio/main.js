import {PanelPlugin,Descriptor} from 'LensStudio:PanelPlugin';
import * as Ui from 'LensStudio:Ui';
import * as fs from 'LensStudio:FileSystem';
import {layout} from './layout.js';
import {icon,preview,pathArt} from './art.js';
import {demoGroup,capture,apply,reset,demo,exportPackage,read} from './scene.js';
import {blend,runtime} from './motion.js';

const types=['grid','curve','circle','dock','spiral','sphere','cylinder','carousel','honeycomb','timeline','showcase','path'];
const names=['Floating grid','Curved wall','Circle','Spatial dock','Spiral','Sphere','Cylinder','Carousel','Honeycomb','Timeline','Showcase','Draw path'];
const sample=()=>Array.from({length:81},(_,i)=>({x:.08+.84*i/80,y:.5-.29*Math.sin(i*Math.PI/40)}));
const defaults=()=>({radius:125,spacing:8,angle:120,height:0,columns:0,phase:0,smart:true,face:true,path:sample()});
const yes=()=>true,clamp=x=>Math.max(0,Math.min(1,x));
export class SpatialLayoutStudio extends PanelPlugin{
 static descriptor(){
  const d=new Descriptor();d.id='Studio.SpatialLayout.Panel';d.name='Spatial Layout Studio';
  d.isUnique=true;d.menuActionHierarchy=['Window',d.name];d.defaultDockState=Ui.DockState.Detached;
  d.defaultSize=new Ui.Size(920,605);d.minimumSize=new Ui.Size(888,584);return d;
 }
 createWidget(parent){
  this.links=[];this.temp=fs.TempDir.create();
  const pluginSystem=this.pluginSystem,project=pluginSystem.findInterface(Editor.Model.IModel).project;
  const temp=this.temp.path,model={pluginSystem,project,temp},root=new Ui.Widget(parent);
  let committed=null,session=null,count=12,kind='curve',opt=defaults(),view=0,live=false,dirty=false,editing=false,busy=false;
  let stroke=null,drag=null,start=null,seconds=3,timer=null,painting=false,closed=false,seq=0;
  const binds=[],active=()=>session!==null,redraw=()=>{if(closed)return;painting=true;try{binds.forEach(f=>f());paint()}finally{painting=false}};
  const note=s=>{if(!closed){status.text=String(s).slice(0,102);status.toolTip=String(s)}};
  const fail=e=>{stop();live=false;note(e.message||e);console.log('Spatial Layout Studio | '+e);redraw()};
  const on=(sig,fn)=>this.links.push(sig.connect((...a)=>{if(!busy&&!painting&&!closed)try{fn(...a)}catch(e){fail(e)}}));
  const asyncTask=async fn=>{busy=true;stop();redraw();try{await fn()}catch(e){fail(e)}finally{busy=false;redraw()}};
  function row(w,vertical=false,gap=6){
   const b=new Ui.BoxLayout();b.setContentsMargins(0,0,0,0);b.spacing=gap;
   b.setDirection(vertical?Ui.Direction.TopToBottom:Ui.Direction.LeftToRight);w.layout=b;return {w,b};
  }
  function put(r,C,w,h){const o=new C(r.w);r.b.addWidget(o);if(w)o.setFixedWidth(w);if(h)o.setFixedHeight(h);return o}
  const group=(r,vertical=false,w,h,gap)=>row(put(r,Ui.Widget,w,h),vertical,gap);
  function label(r,s,w,h){const l=put(r,Ui.Label,w,h);if(typeof s==='function')binds.push(()=>l.text=s());else l.text=s;return l}
  function button(r,title,fn,enabled=yes,primary=()=>false,w){
   const b=put(r,Ui.PushButton,w,28);
   binds.push(()=>{b.text=typeof title==='function'?title():title;b.enabled=!busy&&enabled();b.primary=primary()});
   on(b.onClick,()=>{fn();redraw()});return b
  }
  function check(r,title,get,set,enabled=yes){
   const c=put(r,Ui.CheckBox,null,22);c.text=title;
   binds.push(()=>{c.enabled=!busy&&enabled();c.checked=get()});
   on(c.onToggle,v=>{if(get()!==v){set(v);redraw()}});return c;
  }
  function slider(parent,title,min,max,get,set,enabled=yes){
   const r=group(parent,false,null,26,4),l=label(r,title,75),s=put(r,Ui.Slider),v=put(r,Ui.SpinBox,62);
   for(const w of [s,v]){w.setRange(min,max);
    binds.push(()=>{w.enabled=!busy&&enabled();if(w.value!==get())w.value=get()});
    on(w.onValueChange,n=>{if(n!==get()&&enabled()){set(n);redraw()}})
   }
   return l
  }
  function image(r,w,h){const p=put(r,Ui.ImageView,w,h);p.scaledContents=true;p.radius=8;return p}
  function render(pic,svg,name){
   const file=temp.appended(name+'.svg');fs.writeFile(file,svg);pic.pixmap=new Ui.Pixmap(file)
  }
  const outer=row(root,true,8);outer.b.setContentsMargins(14,12,14,12);
  const top=group(outer,false,null,32),body=group(outer),foot=group(outer,false,null,32);
  const left=group(body,true,214),middle=group(body,true),right=group(body,true,238);
  const status=label(outer,'Select sibling objects in the hierarchy, then click Use selection. Or load the demo.',null,23);
  label(top,'SPATIAL   /   LAYOUT STUDIO',200);
  label(top,()=>active()?count+' scene objects':'Sandbox preview');
  top.b.addStretch(1);
  label(top,'Demo size',65);
  const quantity=put(top,Ui.SpinBox,58);quantity.setRange(2,100);quantity.value=count;
  on(quantity.onValueChange,n=>{if(!active()){stop();count=n;start=null;redraw()}});
  binds.push(()=>quantity.enabled=!busy&&!active());
  button(top,'Load demo',()=>{const g=demoGroup(model);if(!g)throw Error('Create a demo first.');bind(capture(model,g),true)},()=>!active()&&!!demoGroup(model)).toolTip='Reuse the demo tiles in the current scene.';
  button(top,'Create demo',()=>asyncTask(async()=>{note('Building the demo in this project…');bind(await demo(model,quantity.value),true)}),()=>!active());
  button(top,'Use selection',()=>bind(capture(model),false),()=>!active(),()=>!active());
  label(left,'01    LAYOUTS',null,24);
  for(let i=0;i<12;i+=2){
   const line=group(left,false,null,66);
   for(let j=i;j<i+2;j++){
    const pic=image(line,104,66);let last;
    pic.toolTip=names[j];on(pic.onMouseRelease,()=>{choose(types[j]);redraw()});
    binds.push(()=>{const sel=kind===types[j];if(sel===last)return;last=sel;
     const symbol=icon(types[j],sel).replace(/^.*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
     render(pic,'<svg xmlns="http://www.w3.org/2000/svg" width="208" height="132" viewBox="0 0 104 66"><rect x="1" y="1" width="102" height="64" rx="9" fill="'+(sel?'#173632':'#171e2a')+'" stroke="'+(sel?'#68f7cf':'#293545')+'"/><g transform="translate(32 6)">'+symbol+'</g><text x="52" y="54" text-anchor="middle" font-size="11" font-family="Arial" font-weight="bold" fill="'+(sel?'#83ffdf':'#e0e8f3')+'">'+names[j]+'</text></svg>','tile'+j)
    });
   }
  }
  left.b.addStretch(1);
  const head=group(middle,false,null,28);
  label(head,()=>names[types.indexOf(kind)].toUpperCase()+'    /    '+count+' items');
  head.b.addStretch(1);
  button(head,()=>editing?'Finish path':'Edit path',()=>{stop();editing=!editing},()=>kind==='path').toolTip='Draw on the canvas, then choose Finish path.';
  button(head,'Front',()=>{view=0},()=>!editing);
  const canvas=image(middle,null,268);
  canvas.toolTip='Drag horizontally to orbit the preview. In path mode, drag to draw.';
  label(middle,()=>editing?'Drag to draw a new path. Choose Finish path when ready.':'Drag to orbit   ·   '+Math.round(view)+'°     /     '+extent(),null,20);
  const anim=group(middle,false,null,30);
  button(anim,()=>start?'Clear start':'Set start',()=>{stop();if(start){start=null;note('Motion cleared.')}else{start={poses:poses(),kind};note('Choose another layout, then click Play to preview the transition.')}},()=>!editing);
  button(anim,()=>timer!==null?'Stop':'Play',()=>{if(timer!==null)stop();else play()},()=>!editing&&(!!start||kind==='carousel'),()=>!!start);
  slider(middle,'Seconds',1,15,()=>seconds,n=>{stop();seconds=n});
  const hint=label(middle,()=>start?names[types.indexOf(start.kind)]+'  →  '+names[types.indexOf(kind)]+'    ·    Export includes looping motion.':kind==='carousel'?'Play to rotate. Export motion for a continuous spin.':'To animate, set a start layout and pick a second layout.',null,34);hint.wordWrap=true;
  middle.b.addStretch(1);
  label(right,'02    ADJUST    /    cm',null,24);
  const control=(name,k,min,max,enabled=yes)=>slider(right,name,min,max,()=>opt[k],v=>{opt[k]=Math.round(v);changed()},enabled);
  control('Radius','radius',1,900,()=>!['timeline','dock','grid','honeycomb'].includes(kind));
  control('Gap','spacing',0,180);
  control('Height','height',-500,500);
  control('Arc °','angle',10,360,()=>kind==='curve'||kind==='showcase');
  control('Columns','columns',0,100,()=>['grid','cylinder','spiral','honeycomb'].includes(kind)).toolTip='0 = Auto. In a spiral, this sets items per turn.';
  control('Phase °','phase',-180,180,()=>kind==='carousel');
  check(right,'Smart spacing',()=>opt.smart,v=>{opt.smart=v;changed()}).toolTip='Allow the formation to grow to fit estimated object sizes.';
  check(right,'Align to layout',()=>opt.face,v=>{opt.face=v;start=null;changed()}).toolTip='Turn off to keep original rotations.';
  check(right,'Live scene preview',()=>live,v=>{live=v;if(v)write();else if(dirty){apply(model,session,committed);dirty=false}},active);
  button(right,'Reset settings',()=>{opt=defaults();view=0;changed()});
  label(right,'03    SCENE',null,24);
  button(right,'Apply layout',()=>{write();committed=read(session);dirty=false;live=false;note('Applied. Restore originals is available until you release the selection.')},active,active);
  const restore=group(right,false,null,30);
  button(restore,'Restore originals',()=>{stop();reset(model,session);committed=read(session);dirty=live=false;note('Original positions, rotations and scale restored.')},active);
  button(restore,'Release',release,active).toolTip='Keep applied changes and stop editing these objects.';
  right.b.addStretch(1);
  label(foot,()=>busy?'Working…':active()?'Export a reusable copy to your project folder.':'Preview only. Use selection or Create demo to edit the scene.');
  foot.b.addStretch(1);
  button(foot,'Export prefab',()=>save(false),active);
  button(foot,'Export motion',()=>save(true),()=>active()&&(!!start||kind==='carousel'));
  function poses(){return layout(kind,count,{...opt,sizes:session?session.sizes:Array(count).fill({w:28,h:35,d:4})})}
  function extent(){const p=poses();return ['x','y','z'].map(k=>Math.round(Math.max(...p.map(v=>v[k]))-Math.min(...p.map(v=>v[k])))).join(' × ')+' cm between centers'}
  function bind(s,isDemo){
   if(!s||!s.items.length)throw Error('Select objects first.');
   session=s;committed=read(s);count=s.items.length;start=null;live=isDemo;dirty=false;
   if(isDemo)write();
   note(isDemo?'Demo ready. Choose a layout to try it live.':s.sizes.some(v=>v.estimated)?'Some bounds are estimated. Check the gap in your scene before applying.':'Selection captured. Click Apply layout or enable Live scene preview.')
  }
  function release(){stop();if(dirty)try{apply(model,session,committed)}catch(e){console.log(String(e))}session=null;start=null;dirty=live=false;count=quantity.value;note('Selection released. Choose a new group.')}
  function write(){stop();if(!session)return;apply(model,session,poses().map(p=>opt.face?p:{...p,yaw:null,pitch:null}));dirty=true}
  function changed(){stop();if(live)write()}
  function choose(k){kind=k;editing=k==='path';stroke=null;view=0;changed();note(editing?'Draw a continuous stroke on the preview.':live?'Live changes are temporary until you click Apply layout.':'Drag on the preview to change the viewing angle.')}
  function paint(p=poses()){render(canvas,editing?pathArt(stroke||opt.path,420,278):preview(p,kind,420,278,view),'preview'+(seq++%2))}
  function stop(){if(timer!==null)clearInterval(timer);timer=null}
  function play(){
   let tick=0;const t0=Date.now(),b=poses();timer=setInterval(()=>{try{
    const u=Math.max(Date.now()-t0,40*++tick)/(seconds*1000);
    if(u>=1){stop();redraw();return}
    paint(start?blend(start.poses,b,u):layout(kind,count,{...opt,phase:opt.phase+360*u,sizes:session?session.sizes:Array(count).fill({w:28,h:35,d:4})}))
   }catch(e){fail(e)}},40)
  }
  function point(e){return {x:clamp(e.x/canvas.width),y:clamp(e.y/canvas.height)}}
  on(canvas.onMousePress,e=>{stop();if(editing)stroke=[point(e)];else drag=[e.x,view]});
  on(canvas.onMouseMove,e=>{
   if(stroke){let p=point(e),a=stroke[stroke.length-1];if(Math.hypot(a.x-p.x,a.y-p.y)>.003&&stroke.length<1600){stroke.push(p);paint()}}
   else if(drag){view=(drag[1]+(e.x-drag[0])*.65)%360;paint()}
  });
  on(canvas.onMouseRelease,e=>{drag=null;if(stroke){if(stroke.length>1){opt.path=stroke;editing=false;changed();note('Path captured. Adjust Radius to resize it, or click Edit path to redraw.')}stroke=null}redraw()});
  async function attachMotion(obj,children){
   const b=poses(),a=start?start.poses:b;
   if(children.length!==count)throw Error('Motion requires one child per item.');
   let id=1;while(project.assetManager.assets.some(x=>x.name==='Layout Motion '+id||x.name==='Layout Motion '+id+'.js'))id++;
   const p=temp.appended('Layout Motion '+id+'.js');
   fs.writeFile(p,runtime(a,b,seconds,opt.face,!start));
   const r=await project.assetManager.importExternalFileAsync(p,new Editor.Path(''),Editor.Model.ResultType.Packed);
   if(!r||!r.primary)throw Error('Motion script import failed.');
   const c=obj.addComponent('ScriptComponent');c.scriptAsset=r.primary
  }
  function save(animated){return asyncTask(async()=>{
   note('Packaging the current layout…');
   const before=read(session),wasDirty=dirty;
   try{write();const path=await exportPackage(model,session,animated?attachMotion:undefined);note('Saved   ·   '+String(path).split('/').slice(-2).join('/'))}
   finally{apply(model,session,before);dirty=wasDirty}
  })}
  this.links.push(root.onClose.connect(()=>{stop();closed=true;if(dirty&&session)try{apply(model,session,committed)}catch(e){console.log('Layout closed: '+e)}}));
  // LAB_ENTRY
  redraw();return root;
 }
}
