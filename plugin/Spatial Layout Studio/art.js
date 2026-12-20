// All geometry is rendered with SVG 1.1 primitives for Lens Studio's editor.
const mint='#68f7cf', sky='#82c5ff', dark='#101622', rad=Math.PI/180
const safe=x=>Number.isFinite(+x)?+x:0
const f=x=>Math.round(x*100)/100
const dim=x=>Math.max(1,safe(x))
const pair=(x,y)=>f(x)+' '+f(y)
const line=(d,c,w=1,o=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+w+'" opacity="'+o+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+r+'" fill="'+c+'"/>'
const box=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const svg=(w,h,s)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>'
const grad=(id,a,b)=>'<linearGradient id="'+id+'" x1="0%" y1="0%" x2="15%" y2="100%"><stop offset="0%" stop-color="'+a+'"/><stop offset="100%" stop-color="'+b+'"/></linearGradient>'

export function icon(kind,active=false){
 const ink=active?mint:'#a4b6cd', edge=active?'#e7fffa':'#d8e2f4'
 const l=d=>line(d,ink,1.6), b=(x,y,w=6,h=5)=>box(x-w/2,y-h/2,w,h,1.4,ink)
 const node=(x,y)=>dot(x,y,3.1,dark)+dot(x,y,2.2,edge)
 let s=''
 switch(kind){
 case 'curve':s=l('M4 5Q20 15 36 5V22Q20 32 4 22Z M14 10V26 M26 10V26');break
 case 'circle':s=l('M4 16a16 9 0 1 0 32 0a16 9 0 1 0 -32 0')+node(4,16)+node(20,25)+node(36,16)+node(20,7);break
 case 'dock':s=l('M4 20L7 25H33L36 20')+b(9,15,7,9)+b(20,12,9,15)+b(31,15,7,9);break
 case 'spiral':s=l('M21 15C23 10 29 18 21 20C11 23 10 9 20 8C35 6 37 23 22 26C4 29 0 10 13 5')+node(13,5)+node(21,15);break
 case 'sphere':s=l('M8 16a12 12 0 1 0 24 0a12 12 0 1 0 -24 0 M20 4C12 7 12 25 20 28C28 25 28 7 20 4 M8 16Q20 24 32 16 M10 10Q20 16 30 10');break
 case 'cylinder':s=l('M8 9a12 4 0 1 0 24 0a12 4 0 1 0 -24 0 M8 9V23C8 29 32 29 32 23V9 M8 16C8 22 32 22 32 16');break
 case 'carousel':s=l('M11 10L4 13V23L11 21 M29 10L36 13V23L29 21')+b(20,16,14,18);break
 case 'honeycomb':for(let [x,y] of [[10,16],[20,10.5],[20,21.5],[30,16]])s+=l('M'+pair(x,y-5)+'l4 2.5v5l-4 2.5 -4 -2.5v-5Z');break
 case 'timeline':s=l('M4 16H36 M9 16V7 M20 16V25 M31 16V7')+node(9,7)+node(20,25)+node(31,7);break
 case 'showcase':s=l('M4 26V16H12V26 M15 26V9H25V26 M28 26V19H36V26 M3 26H37')+node(20,5);break
 case 'path':s=l('M6 24C11 -12 29 42 34 8')+node(6,24)+node(20,15)+node(34,8);break
 default:for(let y of [8,16,24])for(let x of [11,20,29])s+=b(x,y)
 }
 return svg(40,32,s)
}

function grid(w,h){
 let d='',step=Math.max(16,Math.ceil(w/25))
 for(let x=w/2%step;x<w;x+=step)d+='M'+pair(x,0)+'V'+h
 for(let y=h/2%step;y<h;y+=step)d+='M'+pair(0,y)+'H'+w
 return box(0,0,w,h,8,'url(#bg)')+line(d,'#263348',.7,.62)+line('M0 '+h/2+'H'+w+'M'+w/2+' 0V'+h,'#344761',.8)
}
export function pathArt(path,width,height){
 const w=dim(width),h=dim(height),norm=v=>Math.min(1,Math.max(0,safe(v)))
 let s='<defs>'+grad('bg','#141e30',dark)+'</defs>'+grid(w,h)
 const points=(path||[]).map(p=>[w*norm(p.x),h*norm(p.y)])
 if(points.length){
  const d='M'+points.map(p=>pair(...p)).join('L')
  if(points.length>1)s+=line(d,mint,7,.14)+line(d,mint,2)
  for(let i of [0,points.length-1])s+=dot(...points[i],5,dark)+dot(...points[i],3.5,i?mint:sky)
 }
 return svg(w,h,s)
}

const colors=[['#b3ffe9','#21c49c'],['#a0edff','#2897ef'],['#b6beff','#646bf6'],['#efbfff','#b865f0'],['#ffbdca','#ff6881'],['#ffe0a0','#ff964c']]
export function preview(poses,kind,width,height,view=0){
 const w=dim(width),h=dim(height),n=poses.length
 let s='<defs>'+grad('bg','#141f31','#0d121d')+colors.map((c,i)=>grad('c'+i,...c)).join('')+'</defs>'+grid(w,h)
 if(!n)return svg(w,h,s)
 const a=safe(view)*rad,ca=Math.cos(a),sa=Math.sin(a)
 const tilt=(['circle','carousel','showcase','spiral'].includes(kind)?30:kind==='curve'?21:12)*rad
 const ct=Math.cos(tilt),st=Math.sin(tilt)
 // Center the layout and project along an orbit around the Y axis.
 const points=poses.map((p,i)=>{
  const x=safe(p.x),z=safe(p.z),y=safe(p.y),depth=z*ca-x*sa
  return {x:x*ca+z*sa,y:depth*st-y*ct,z:depth*ct+y*st,p,i}
 })
 function center(axis){
  let lo=Infinity,hi=-Infinity
  for(let p of points){lo=Math.min(lo,p[axis]);hi=Math.max(hi,p[axis])}
  for(let p of points)p[axis]-=(lo+hi)/2
  return hi-lo
 }
 const dx=center('x'),dy=center('y'),dz=center('z'),distance=Math.max(dx,dy,dz,1)*2.6
 for(let p of points){
  p.k=distance/(distance-p.z)
  p.x*=p.k;p.y*=p.k
 }
 const sx=center('x'),sy=center('y')
 const maxCard=Math.min(w*.21,h*.37,Math.sqrt(w*h/n)*.68)
 const fit=size=>Math.min((w-size*1.45)/Math.max(.001,sx),(h-size*1.65)/Math.max(.001,sy))
 // Adapt marker size to projected neighbors without letting one occlusion shrink the entire scene.
 let gaps=[]
 for(let i=0;i<n;i+=Math.max(1,Math.floor(n/128))){
  let nearest=Infinity,p=points[i]
  for(let other of points)if(other!==p)nearest=Math.min(nearest,Math.hypot(other.x-p.x,other.y-p.y))
  gaps.push(nearest)
 }
 gaps.sort((a,b)=>a-b)
 const gap=gaps[Math.floor(gaps.length*.58)]
 // Solve size <= gap * scale * coverage for both fit constraints.
 const coverage=['grid','honeycomb','path','timeline'].includes(kind) ? .61:.74
 const size=Math.min(maxCard,Math.max(4,Math.min(w/(1.45+sx/(gap*coverage||.001)),h/(1.65+sy/(gap*coverage||.001)))))
 const scale=fit(size)
 for(let p of points){p.x=p.x*scale+w/2;p.y=p.y*scale+h/2}
 if(n>1&&['timeline','path','spiral','curve','circle'].includes(kind)){
  s+=line('M'+points.map(p=>pair(p.x,p.y)).join('L')+(kind==='circle'?'Z':''),'#537fa6',1,.75)
 }
 for(let {i,x,y,z,p,k} of points.sort((a,b)=>a.z-b.z)){
  const yaw=safe(p.yaw)*rad+a,pitch=safe(p.pitch)*rad,sy=Math.sin(yaw),cy=Math.cos(yaw)
  const m=size*k/100
  const ux=(cy<0?-1:1)*Math.max(.16,Math.abs(cy)),uy=-sy*st
  const vx=-sy*Math.sin(pitch),vy=ct*Math.cos(pitch)-cy*Math.sin(pitch)*st
  const transform=[ux*m,uy*m,vx*m,vy*m,x,y].map(v=>Math.round(v*10000)/10000).join(' ')
  const idx=Math.floor(i*colors.length/n)
  s+='<g transform="matrix('+transform+')" opacity="'+f(dz ? .84+.32*z/dz:1)+'">'
  s+=box(-50,-52,100,119,16,'#060914')+box(-50,-57,100,117,16,'#344969')+box(-50,-60,100,115,16,'url(#c'+idx+')')
  if(size>9)s+=line('M-44 -25V-43Q-44 -54 -33 -54H32','#ffffff',4,.65)+line('M-31 36H6','#ffffff',6,.7)
  s+='</g>'
 }
 return svg(w,h,s)
}
