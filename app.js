const $=id=>document.getElementById(id),icons={folder:'M2 6V4h7l3 3h10v13H2V6M2 10h20',pencil:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',down:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',mouse:'M4 3l16 10-7 1-3 7Z',plus:'M5 12h14M12 5v14',minus:'M5 12h14',star:'M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4M19 2v6M16 5h6',undo:'M4 10h10q7 0 6 9M9 5l-5 5 5 5',redo:'M20 10H10q-7 0-6 9M15 5l5 5-5 5',eye:'M2 12Q12-4 22 12Q12 28 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',fit:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',del:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',check:'M4 12l5 5L20 6'}
function icon(k){return '<svg viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
let timer;function msg(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3800)}
const cv=$('paper'),c=cv.getContext('2d'),blue='#265cf6',red='#ed4641',keys=['零件名','颜色','表面工艺','材质'],fields=['公司名称','物料名称','物料编号','文件编号','日期','版本','页次','规格说明','设计','审核','审批'],rev=['序号','版本','修改内容','修改日期','修订人']
let D,img,sel=0,tab=0,mode=0,z=1,box,hits=[],past=[],future=[],db,drag,saveTimer
// Original canvas sample. Store a self-contained PNG in every new project.
function sample() {
  const graphic = canvas(600, 960);
  const ctx = graphic.getContext('2d');
  function band(x,y,w,h,r,colors) {
    const gradient = ctx.createLinearGradient(x,0,x+w,0);
    colors.forEach((color,i) => gradient.addColorStop(i/(colors.length-1), color));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }
  const navy = ['#182838','#36566A','#284558','#162535'];
  const metal = ['#725639','#ECD2AB','#C6A77E','#87633F'];
  band(138,72,324,116,38,navy);
  band(108,200,384,674,86,navy);
  band(108,278,384,21,4,metal);
  band(112,833,376,62,26,['#1A2531','#33414B','#16212B']);
  band(244,374,112,112,56,metal);
  band(253,383,94,94,47,navy);
  band(277,520,46,9,4,['#A7EFE8','#B2F6EB']);
  for(let y=618;y<770;y+=18) band(180,y,240,7,3,['#101C27','#172933']);
  return {
    src:graphic.toDataURL('image/png'),
    meta:['','便携音箱 · 示例','','',new Date().toLocaleDateString('zh-CN'),'1.0','1','示意图，颜色以实物签样为准','','',''],
    rev:[['','','','','']],
    p:[
      ['顶盖',.35,.14,0,'#36566A','雾蓝','细砂纹','ABS'],
      ['装饰环',.72,.30,1,'#C6A77E','香槟金','拉丝','铝合金'],
      ['音量旋钮',.415,.45,0,'#ECD2AB','浅金色','阳极氧化','铝合金'],
      ['指示灯',.50,.546,1,'#B2F6EB','薄荷绿','透光','PC'],
      ['前面板',.26,.70,0,'#284558','深蓝','哑光','ABS'],
      ['底座',.70,.90,1,'#16212B','炭黑','磨砂','硅胶']
    ].map(([name,x,y,s,h,color,finish,material])=>({x,y,s,h,v:[name,color,finish,material]}))
  };
}
let current='',entries=new Map(),cache=new Map(),thumb='',job,serial=0
function request(key){return new Promise((ok,no)=>{let q=db.transaction('draft').objectStore('draft').get(key);q.onsuccess=()=>ok(q.result);q.onerror=no})}
function storeDoc(id,data,card){
 return new Promise((ok,no)=>{
 if(!db)return no()
 let t=db.transaction('draft','readwrite'),s=t.objectStore('draft')
 t.oncomplete=ok;t.onabort=no
 s.put(data,'doc:'+id);s.put(card,'card:'+id);s.put(id,'active')
 })
}
function dirty(){
 clearTimeout(saveTimer)
 let n=++serial
 $('save').textContent='保存中…'
 saveTimer=setTimeout(commit,260)
}
function commit(){
 clearTimeout(saveTimer);saveTimer=null
 if(!D)return
 let id=current,n=serial,card={id,name:D.meta[1]||'未命名工艺图',count:D.p.length,thumb,time:Date.now()}
 entries.set(id,card)
 let data=structuredClone(D)
 job=storeDoc(id,data,card).then(()=>{
 cache.delete(id)
 if(n===serial)$('save').innerHTML=icon('check')+'已保存到本机'
 }).catch(()=>{
 cache.set(id,data)
 if(n===serial){$('save').textContent='仅本次会话';msg('本机存储不可用，请导出工程备份')}
 })
 return job
}
window.addEventListener('pagehide',()=>{if(saveTimer)commit()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer)commit()})
function renderProjects(){
 let l=$('projects'),q=$('search').value.trim().toLowerCase();l.replaceChildren()
 $('total').textContent=entries.size
 for(let a of [...entries.values()].sort((a,b)=>b.time-a.time)){
 if(!a.name.toLowerCase().includes(q))continue
 let b=document.createElement('button')
 b.innerHTML='<img alt=""><div><span></span><small></small></div>'
 b.querySelector('img').src=a.thumb;b.querySelector('span').textContent=a.name;b.title=a.name
 b.querySelector('small').textContent=a.count+' 个零件　'+new Date(a.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
 if(a.id===current){b.className='active';b.insertAdjacentHTML('beforeend',icon('check'))}
 b.onclick=async()=>{hideList();if(a.id===current)return
 try{await job;let d=cache.get(a.id)||await request('doc:'+a.id);await load(d,false,a.id)}catch{msg('无法读取该项目，已保留当前图纸')}}
 l.append(b)
 }
 if(!l.children.length)l.textContent='没有匹配的产品'
}
function hideList(){$('library').hidden=true;$('products').setAttribute('aria-expanded','false')}
$('products').onclick=()=>{
 if(!$('library').hidden)return hideList()
 if(saveTimer)commit()
 $('library').hidden=false;$('products').setAttribute('aria-expanded','true');$('search').value='';renderProjects()
}
$('search').oninput=renderProjects
$('newProduct').onclick=()=>{hideList();$('file').click()}
document.addEventListener('click',e=>{if(!e.target.closest('#library,#products'))hideList()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideList()})
let title=$('title')
function displayName(name){title.value=name||'';title.title=name||'点击修改项目名';title.style.width=Math.max(140,Math.min(700,32+[...title.value].reduce((n,c)=>n+(c.charCodeAt(0)>255?15:8.3),0)))+'px'}
function editName(){title.focus();title.select()}
$('editName').onclick=editName
title.onfocus=()=>{title.dataset.before=D.meta[1];title.select()}
title.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Escape'){title.value=title.dataset.before;title.blur();e.stopPropagation()}if(e.key==='Enter')title.blur()}
title.onblur=()=>{if(!D)return;let name=title.value.trim()||D.meta[1]||'未命名工艺图'
 if(name!==D.meta[1]){record();D.meta[1]=name;sync()}
 displayName(name)}
async function start(){
 try{
 db=await new Promise((ok,no)=>{let req=indexedDB.open('cmf-studio-local',1);req.onupgradeneeded=()=>req.result.createObjectStore('draft');req.onerror=no;req.onsuccess=()=>ok(req.result)})
 let cards=await new Promise((ok,no)=>{let req=db.transaction('draft').objectStore('draft').getAll(IDBKeyRange.bound('card:','card:~'));req.onsuccess=()=>ok(req.result);req.onerror=no})
 cards.forEach(a=>entries.set(a.id,a))
 let id=await request('active')||cards[0]?.id
 if(id){await load(await request('doc:'+id),false,id);return}
 let legacy=await request(1)
 await load(legacy||sample())
 }catch{await load(sample())}
}
function snap(){return JSON.stringify([D.p,D.meta,D.rev,sel,D.size])}
function record(){past.push(snap());if(past.length>50)past.shift();future=[]}
function back(a,b){if(!a.length)return;b.push(snap());[D.p,D.meta,D.rev,sel,D.size]=JSON.parse(a.pop());sync()}
$('undo').onclick=()=>back(past,future);$('redo').onclick=()=>back(future,past)
let subject
function findSubject(){
 const {W,H,d}=pixels
 let l=W,t=H,r=-1,b=-1
 for(let i=0;i<W*H;i++){
  let k=i*4
  if(d[k+3]<5||Math.min(d[k],d[k+1],d[k+2])>248)continue
  let x=i%W,y=Math.floor(i/W)
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 if(r<0)return [0,0,1,1]
 return [Math.max(0,(l-2)/W),Math.max(0,(t-2)/H),Math.min(1,(r+3)/W),Math.min(1,(b+3)/H)]
}
function imageLayout(top){
 let [l,t,r,b]=subject||[0,0,1,1]
 for(let p of D.p){l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)}
 const [sx,sy,ex,ey]=subject||[0,0,1,1]
 const ah=1002-top,base=Math.min(714/img.width,ah/img.height)
 const max=Math.max(100,Math.floor(100*Math.min(734/((r-l)*img.width),(ah+24)/((b-t)*img.height))/base))
 const pct=Math.min(max,Math.max(20,Number(D.size)||100))
 const w=img.width*base*pct/100,h=img.height*base*pct/100
 // Centre visible artwork independently of asymmetric white or transparent padding.
 // Constrain the translation only when a user anchor extends past the subject.
 const mid=(top+1002)/2
 const x=Math.max(473-l*w,Math.min(1207-r*w,840-(sx+ex)*w/2))
 const y=Math.max(top-12-t*h,Math.min(1014-b*h,mid-(sy+ey)*h/2))
 const left=Math.max(x,473),upper=Math.max(y,top-12)
 const W=Math.min(1207,x+w)-left,H=Math.min(1014,y+h)-upper
 return {x,y,w,h,left,upper,W,H,pct,max}
}
function arrangeNotes(parts,box,top,bounds){
 const {x,y,w,h,left,W}=box
 const cols=[[],[]],bottom=1008,room=bottom-top
 let edgeL=x+bounds[0]*w,edgeR=x+bounds[2]*w
 parts.forEach((p,i)=>{
  const X=x+p.x*w,Y=y+p.y*h
  cols[p.s].push({...p,i,X,Y})
  edgeL=Math.min(edgeL,X);edgeR=Math.max(edgeR,X)
 })
 const centerY=y+(bounds[1]+bounds[3])*h/2
 const artHeight=h*(bounds[3]-bounds[1])
 // Break near-horizontal ties using the distance to the outside edge.
 for(const rows of cols){
  rows.sort((a,b)=>a.Y-b.Y||a.i-b.i)
  for(let i=0;i<rows.length;){
   let j=i+1
   while(j<rows.length&&rows[j].y-rows[i].y<.012*(bounds[3]-bounds[1]))j++
   if(j>i+1){
    const dir=(rows[i].Y>=centerY?1:-1)*(rows[i].s?-1:1)
    rows.splice(i,j-i,...rows.slice(i,j).sort((a,b)=>dir*(a.X-b.X)||a.i-b.i))
   }
   i=j
  }
 }
 // Both columns share a card size, type scale and baseline grid.
 const count=Math.max(1,...cols.map(rows=>rows.length))
 const block=Math.min(111,room/count)
 const fs=Math.min(18.5,block*.187)
 const span=Math.max(0,...cols.filter(rows=>rows.length>1).map(rows=>rows.at(-1).Y-rows[0].Y))
 const pitch=count===1?0:Math.min((room-block)/(count-1),count<=3?166:count<=5?146:126,
  Math.max(block,Math.max(span,Math.min(artHeight*.91,span+block))/(count-1)))
 const half=(count-1)*pitch/2
 const all=cols.flat()
 if(!all.length)return cols
 const mean=all.reduce((total,p)=>total+p.Y,0)/all.length
 const focus=Math.min(.92,span/Math.max(1,artHeight)*1.35)
 const mid=Math.max(top+block/2+half,Math.min(bottom-block/2-half,mean+(centerY-mean)*focus))
 for(const rows of cols){
  if(!rows.length)continue
  const avg=rows.reduce((total,p)=>total+p.Y,0)/rows.length
  const delta=count-rows.length
  const start=pitch?Math.max(0,Math.min(delta,Math.round((avg-mid)/pitch+delta/2))):0
  let first=mid-half+start*pitch
  // A sparse or distant column can remain close to its anchors.
  if(rows.length===1||Math.abs(first+pitch*(rows.length-1)/2-avg)>pitch*1.45){
   first=Math.max(top+block/2,Math.min(bottom-block/2-(rows.length-1)*pitch,avg-pitch*(rows.length-1)/2))
  }
  rows.forEach((p,i)=>{p.t=first+i*pitch;p.block=block;p.fontSize=fs})
 }
 // Allocate one width for the whole page. Never indent individual short notes.
 const space=Math.min(edgeL-91,1589-edgeR)
 const maxWidth=Math.min(368,space-64)
 let longest=0
 for(const p of all)for(let j=0;j<4;j++){
  c.font=(j?'400 '+fs:'700 '+fs*1.23)+'px Arial,"Microsoft YaHei",sans-serif'
  const text=j>1?keys[j]+'：'+(p.v[j]||'—'):p.v[j]||(j?'—':'未命名')
  longest=Math.max(longest,c.measureText(text).width+(j===1?4.22*fs:0))
 }
 const width=Math.min(maxWidth,Math.max(Math.min(200,fs*10),Math.ceil(longest)+3))
 const gap=Math.min(space-width,Math.max(78,Math.min(196,(space-width)*.59)))
 for(const p of all){
  p.labelWidth=width
  p.column=p.s?edgeR+gap:edgeL-gap-width
 }
 return cols
}
const slider=$('imageSize')
function resizeProduct(size,save=true){
 if(!D)return
 if(save)record()
 D.size=Math.min(box.max,Math.max(20,Math.round(size)))
 draw();dirty()
}
let sizing=false
slider.oninput=()=>{resizeProduct(+slider.value,!sizing);sizing=true}
slider.onchange=slider.onblur=()=>sizing=false
$('resetSize').onclick=()=>resizeProduct(100)
$('fitSize').onclick=()=>resizeProduct(box.max)

function xmlText(value){
 return String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
}
function makeSVG(){
 const out=['<?xml version="1.0" encoding="UTF-8"?>','<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="297mm" height="210mm" viewBox="0 0 1680 1188">','<title>'+xmlText(D.meta[1])+'</title>','<rect width="1680" height="1188" fill="#fff"/>']
 const emit=s=>out.push(s)
 try{draw(true,emit)}finally{draw()}
 return out.join('\n')+'\n</svg>'
}
$('svgExport').onclick=()=>{
 try{download(new Blob([makeSVG()],{type:'image/svg+xml;charset=utf-8'}),'svg')}
 catch(err){console.error(err);msg('矢量图导出失败，请重新打开工程后重试')}
}
function draw(clean=false,emit=null){
function line(x,y,X,Y,col='#333944',w=1.1){
 if(emit)return emit(`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${col}" stroke-width="${w}"/>`)
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function rect(x,y,w,h,col='#252b35'){
 if(emit)return emit(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${col}" stroke-width="1.15"/>`)
 c.strokeStyle=col;c.lineWidth=1.15;c.strokeRect(x,y,w,h)
}
function txt(v,x,y,size=15,w=400,max=1500,color='#161a20',align='left'){
 if(!v)return
 c.fillStyle=color;c.font=w+' '+size+'px Arial,"Microsoft YaHei",sans-serif';c.textAlign=align;c.textBaseline='middle'
 if(emit){
  const scale=Math.min(1,max/Math.max(1,c.measureText(v).width))
  return emit(`<text transform="translate(${x} ${y+size*.35}) scale(${scale} 1)" text-anchor="${align==='center'?'middle':'start'}" font-family="Arial, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="${size}" font-weight="${w}" xml:space="preserve" fill="${color}">${xmlText(v)}</text>`)
 }
 c.fillText(v,x,y,max)
}
function cell(v,x,y,w,h,size=14){rect(x,y,w,h);txt(v,x+w/2,y+h/2,size,400,w-8,'#222832','center')}
if(!D)return
c.setTransform(2,0,0,2,0,0);c.fillStyle='white';c.fillRect(0,0,1680,1188);hits=[]
emit?.('<g id="frame">')
rect(19,19,1642,1150);rect(41,41,1598,1106)
for(let i=0;i<9;i++){let x=19+i*1642/9;for(let y of [19,1147]){if(i)line(x,y,x,y+22);txt(String(i+1),x+87,y+12,15)}}
for(let i=0;i<6;i++){let y=19+i*1150/6;for(let x of [19,1639]){if(i)line(x,y,x+22,y);txt('ABCDEF'[i],x+6,y+96,15)}}
emit?.('</g><g id="revisions">')
let X=929;rev.forEach((k,i)=>{let w=[50,68,365,122,105][i];cell(k,X,41,w,26);D.rev.forEach((r,j)=>cell(r[i],X,67+j*28,w,28));X+=w})
emit?.('</g><g id="title-block">')
let m=D.meta
function field(i,x,y,w,h){rect(x,y,w,h);txt(fields[i]+'：',x+6,y+11,13,400,w-8);txt(m[i],x+w/2,y+h-11,15,500,w-9,'#20242b','center')}
field(7,855,1027,391,40);[8,9,10].forEach((k,i)=>field(k,1246+131*i,1027,131,40))
cell(m[0],855,1067,285,80,20);cell('页次',1140,1067,70,34);cell(m[6],1140,1101,70,46)
field(1,1210,1067,266,40);field(2,1210,1107,266,40);field(3,1476,1067,163,40);field(4,1476,1107,99,40);field(5,1575,1107,64,40)
let top=90+D.rev.length*28
box=imageLayout(top)
const {x,y,w,h,left,upper,W,H,pct,max}=box
slider.max=max;slider.value=pct;slider.setAttribute('aria-valuetext',pct+'%')
$('resetSize').textContent=pct+'%'
if(emit){
 const raster=canvas(img.naturalWidth,img.naturalHeight)
 raster.getContext('2d').drawImage(img,0,0)
 emit(`</g><defs><clipPath id="render-window"><rect x="${left}" y="${upper}" width="${W}" height="${H}"/></clipPath></defs><image clip-path="url(#render-window)" id="product" x="${x}" y="${y}" width="${w}" height="${h}" xlink:href="${raster.toDataURL('image/png')}"/>`)
}else {c.save();c.beginPath();c.rect(left,upper,W,H);c.clip();c.drawImage(img,x,y,w,h);c.restore()}
const groups=arrangeNotes(D.p,box,top,subject||[0,0,1,1])
for(let a of groups){
for(let p of a){
const step=p.block,s=p.s
emit?.(`<g id="part-${p.i+1}"><title>${xmlText(p.v[0])}</title>`)
let active=!clean&&mode!==2&&!tab&&sel===p.i,col=active?blue:red,L=p.column,T=p.t-step*.46,fs=p.fontSize,H=step*.92
if(active){c.fillStyle='#eff4ff';c.beginPath();c.roundRect(L-12,T,p.labelWidth+24,H,9);c.fill();rect(L-12,T,3,H,blue)}
let E=s?L-15:L+p.labelWidth+15,K=s?E-22:E+22
line(p.X,p.Y,K,p.t,col,1.55);line(K,p.t,E,p.t,col,1.55)
if(emit)emit(`<circle cx="${p.X}" cy="${p.Y}" r="4" fill="${col}"/>`)
else {c.fillStyle=col;c.beginPath();c.arc(p.X,p.Y,active?8:4,0,7);c.fill()}if(active){c.strokeStyle='white';c.lineWidth=3;c.stroke();c.beginPath();c.arc(p.X,p.Y,14,0,7);c.strokeStyle=blue;c.lineWidth=2;c.stroke()}
txt(p.v[0]||'未命名',L,p.t-1.84*fs,fs*1.23,700,p.labelWidth,active?blue:'#13171e')
let cy=p.t-.35*fs*1.22,cx=L+3.43*fs
txt('颜色：',L,cy,fs)
if(emit)emit(`<circle cx="${cx}" cy="${cy}" r="${fs*.46}" fill="${p.h}" stroke="#263042" stroke-opacity=".33" stroke-width=".95"/>`)
else {c.beginPath();c.arc(cx,cy,fs*.46,0,Math.PI*2);c.fillStyle=p.h;c.fill()
c.strokeStyle='#26304255';c.lineWidth=.95;c.stroke()}
txt(p.v[1]||'—',L+4.22*fs,cy,fs,400,p.labelWidth-4.22*fs)
for(let j=2;j<4;j++)txt(keys[j]+'：'+(p.v[j]||'—'),L,p.t+(j-1.35)*fs*1.22,fs,400,p.labelWidth)
emit?.('</g>')
hits.push({...p,L,T,H,cx,cy,fs})
}}
if(document.activeElement!==title)displayName(m[1]);$('undo').disabled=!past.length;$('redo').disabled=!future.length
}
function input(parent,k,obj,i,type='text',fn){let l=document.createElement('label');l.textContent=k;let f=document.createElement('input');f.type=type;f.value=obj[i];f.placeholder='填写'+k;f.onfocus=record;f.oninput=()=>{obj[i]=f.value;draw();dirty();if(fn)fn()};l.append(f);parent.append(l);return l}
const num=i=>String(i+1).padStart(2,'0')
function list(){let l=$('list');l.replaceChildren();$('count').textContent='零件清单  ·  '+D.p.length
D.p.forEach((p,i)=>{let b=document.createElement('button');b.className=i===sel?'active':'';b.innerHTML='<small>'+num(i)+'</small><i></i><span></span><div class=grow></div>';b.children[1].style.backgroundColor=p.h;b.children[2].textContent=p.v[0]||'未命名';if(sel===i)b.insertAdjacentHTML('beforeend',icon('check'));b.onclick=()=>select(i);l.append(b)})}
function hexOf(t){
 let m=t.trim().match(/^#([0-9a-f]{6}|[0-9a-f]{3})$/i)
 if(!m)return ''
 return '#'+(m[1].length===3?[...m[1]].map(v=>v+v).join(''):m[1]).toUpperCase()
}
function colorControls(row,p){
 let sw=input(row,'色样',p,'h','color').querySelector('input')
 let label=input(row,'颜色',p.v,1);label.className='grow'
 let field=label.querySelector('input');field.id='colorText';field.placeholder='#BC1848 或颜色名称'
 sw.id='colorWell';sw.title='选择色样'
 function refresh(){sw.value=p.h;sw.title=p.h;list();draw();dirty()}
 sw.oninput=()=>{
 p.h=sw.value.toUpperCase()
 if(!p.v[1].trim()||hexOf(p.v[1]))field.value=p.v[1]=p.h
 refresh()
 }
 field.oninput=()=>{
 p.v[1]=field.value
 let hex=hexOf(field.value);if(hex)p.h=hex
 refresh()
 }
 field.onblur=()=>{let h=hexOf(field.value)
 if(h||!field.value.trim()){field.value=p.v[1]=h||p.h;draw();dirty()}}
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)field.blur()}
 let sampleBtn=document.createElement('button')
 sampleBtn.id='resample';sampleBtn.title='从当前标注点重新取色，替换颜色文字';sampleBtn.textContent='重新取色'
 sampleBtn.onclick=()=>{record();field.value=p.v[1]=p.h=color(p.x,p.y);refresh()}
 row.append(sampleBtn)
}
function panel(){
$('parts').className=tab?'':'on';$('sheet').className=tab?'on':''
for(let k of ['editor','list','count'])$(k).hidden=!!tab
let I=$('info');I.hidden=!tab
if(tab){
I.innerHTML='<h4>图签 · 右下角</h4>';fields.forEach((k,i)=>input(I,k,D.meta,i))
I.insertAdjacentHTML('beforeend','<h4>修订记录 · 右上角</h4>')
D.rev.forEach((r,j)=>{let a=document.createElement('article');a.style.padding='8px 0 18px';I.append(a);rev.forEach((k,i)=>input(a,k,r,i));if(D.rev.length>1){let b=document.createElement('button');b.textContent='删除记录';b.onclick=()=>{record();D.rev.splice(j,1);sync()};a.append(b)}})
if(D.rev.length<4){let b=document.createElement('button');b.textContent='＋ 添加修订记录';b.onclick=()=>{record();D.rev.push(rev.map(()=>''));sync();I.scrollTop=I.scrollHeight};I.append(b)}return}
list();let p=D.p[sel],e=$('editor');e.innerHTML=''
if(!p){e.innerHTML='<article>点击「添加标注」，再点击图中零件。</article>';return}
e.innerHTML='<article><div class=row><span class=tag>'+num(sel)+'</span><strong>零件详情</strong><div class=grow></div><button id=side title="切换引线方向">'+(p.s?'右侧 →':'← 左侧')+'</button><button id=del title=删除标注>'+icon('del')+'</button></div></article>'
let a=e.firstChild;input(a,keys[0],p.v,0,'text',list);let row=document.createElement('div');row.className='row';a.append(row);colorControls(row,p);input(a,keys[2],p.v,2);input(a,keys[3],p.v,3)
$('del').onclick=()=>{record();D.p.splice(sel,1);sel=Math.max(0,sel-1);sync()};$('side').onclick=()=>{record();p.s=1-p.s;sync()}
}
function sync(){panel();draw();dirty()}
function setMode(i){mode=i;['pick','add','preview'].forEach((k,j)=>$(k).classList.toggle('active',i===j));$('help').textContent=['点击零件或文字编辑 · 拖动圆点实时取色','在产品图上点击要标注的位置','出图预览 · 点击「选择」继续编辑'][i];draw()}
function select(i){tab=0;sel=i;setMode(0);panel();let l=$('list'),b=l.children[i];if(b&&l.scrollHeight>l.clientHeight)l.scrollTop+=b.getBoundingClientRect().top-l.getBoundingClientRect().top-55}
$('pick').onclick=()=>setMode(0);$('add').onclick=()=>setMode(mode===1?0:1);$('preview').onclick=()=>setMode(mode===2?0:2)
$('parts').onclick=()=>select(sel);$('sheet').onclick=()=>{tab=1;setMode(0);panel();$('info').scrollTop=0}
function fit(f=z){z=Math.min(4,Math.max(.5,f));let v=$('view'),pad=parseFloat(getComputedStyle(v).paddingLeft)*2;cv.style.width=Math.min(v.clientWidth-pad,(v.clientHeight-32)*1680/1188)*z+'px';cv.style.height=parseFloat(cv.style.width)*1188/1680+'px';$('zoom').textContent=Math.round(z*100)+'%'}
$('zoom').onclick=$('fit').onclick=()=>fit(1);$('plus').onclick=()=>fit(z+.25);$('minus').onclick=()=>fit(z-.25);new ResizeObserver(()=>fit()).observe($('view'))
function canvas(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
let pixels,regions
function scan(){
let r=420/Math.max(img.width,img.height),W=Math.max(1,Math.round(img.width*r)),H=Math.max(1,Math.round(img.height*r)),a=canvas(W,H),g=a.getContext('2d');g.drawImage(img,0,0,W,H)
let d=g.getImageData(0,0,W,H).data,N=W*H,mask=new Uint8Array(N),bg=[0,W-1,N-W,N-1]
pixels={W,H,d}
function diff(i,j){return Math.max(...[0,1,2,3].map(k=>Math.abs(d[i*4+k]-d[j*4+k])))}
let total=0
for(let i=0;i<N;i++)if(d[4*i+3]>90&&bg.every(j=>diff(i,j)>23)){mask[i]=1;total++}
let groups=[]
for(let i=0;i<N;i++)if(mask[i]){
let q=[i];mask[i]=0
for(let j=0;j<q.length;j++){let k=q[j];for(let t of [k-1,k+1,k-W,k+W])if(mask[t]&&Math.abs(t%W-k%W)<=1){mask[t]=0;q.push(t)}}
if(q.length>Math.max(24,total*.004))groups.push(q)}
let segments=[]
function split(q,depth){
let best=0,axis,cut
for(let vertical of [true,false]){
let pos=i=>vertical?Math.floor(i/W):i%W,counts=new Float32Array(421),edges=counts.slice(),lo=420,hi=0
for(let i of q){let t=pos(i);lo=Math.min(lo,t);hi=Math.max(hi,t);counts[t]++;let j=i-(vertical?W:1);if(t>0)edges[t]+=Math.min(1,diff(i,j)/48)}
let margin=Math.max(7,Math.round((hi-lo)*.105)),sum=0
for(let t=lo;t<=hi;t++){sum+=counts[t];if(t<lo+margin||t>hi-margin||Math.min(sum,q.length-sum)<Math.max(42,total*.016))continue
let n=counts[t],val=edges[t]/(n||1),neck=1-n/Math.max(1,Math.min(counts[t-margin],counts[t+margin]))
let score=(val+.73*Math.max(0,neck))*Math.min(1,n/10)*(.82+.18*(hi-lo)/Math.max(W,H))
if(score>best){best=score;axis=pos;cut=t}}
}
if(depth<4&&best>.29+depth*.032&&q.length>180){split(q.filter(i=>axis(i)<cut),depth+1);split(q.filter(i=>axis(i)>=cut),depth+1)}else segments.push(q)}
groups.sort((a,b)=>b.length-a.length).slice(0,16).forEach(q=>split(q,0))
regions=new Uint8Array(N);let result=segments.sort((a,b)=>b.length-a.length).slice(0,16).map((q,id)=>{for(let k of q)regions[k]=id+1;
let X=0,Y=0;for(let i of q){X+=i%W;Y+=Math.floor(i/W)}X/=q.length;Y/=q.length
let best=Infinity,k;for(let i of q){let dist=(i%W-X)**2+(Math.floor(i/W)-Y)**2;if(dist<best){best=dist;k=i}}
let x=(k%W+.5)/W,y=(Math.floor(k/W)+.5)/H;return {x,y,region:id+1,s:+(x>.5),h:color(x,y)}
}).sort((a,b)=>a.y-b.y)
let side=[0,0];result.forEach((p,i)=>{if(Math.abs(p.x-.5)<.12||side[p.s]>=9)p.s=+(side[1]<side[0]);side[p.s]++;p.v=['外观件 '+num(i),p.h,'','']});return result}
const sampler=canvas(1,1).getContext('2d',{willReadFrequently:true})
function color(x,y){
 const u=Math.min(img.width-1,Math.max(0,Math.floor(x*img.width)))
 const v=Math.min(img.height-1,Math.max(0,Math.floor(y*img.height)))
 sampler.fillStyle='#fff';sampler.fillRect(0,0,1,1)
 sampler.drawImage(img,u,v,1,1,0,0,1,1)
 return '#'+Array.from(sampler.getImageData(0,0,1,1).data.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
}
function point(e){let r=cv.getBoundingClientRect(),X=(e.clientX-r.left)*1680/r.width,Y=(e.clientY-r.top)*1188/r.height;return {X,Y,x:(X-box.x)/box.w,y:(Y-box.y)/box.h}}
cv.onpointerdown=e=>{
if(mode===2||!D)return
let {X,Y,x,y}=point(e)
if(X>929&&Y<68+D.rev.length*28||X>855&&Y>1027){$('sheet').click();$('info').scrollTop=Y<500?$('info').scrollHeight:0;return}
let hit=hits.find(p=>X>p.L-14&&X<p.L+p.labelWidth+14&&Y>p.T&&Y<p.T+p.H)
if(hit){
 select(hit.i)
 if(Math.abs(Y-hit.cy)<hit.fs*.61){
 if(Math.abs(X-hit.cx)<hit.fs*.68)$('colorWell').click()
 else $('colorText').select()
 }
 return
}
let near=hits.map(p=>[Math.hypot(p.X-X,p.Y-Y),p.i]).sort((a,b)=>a[0]-b[0])[0]
if((X<box.left||X>box.left+box.W||Y<box.upper||Y>box.upper+box.H)&&!(near?.[0]<22))return
if(mode===1||!near){
if(D.p.length>=24)return msg('本页最多放置 24 个标注')
x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1,y));record();let h=color(x,y);D.p.push({x,y,v:['外观件 '+num(D.p.length),h,'',''],s:+(x>.5),h});select(D.p.length-1);dirty();$('editor').querySelector('input').select();return}
let region=regions[Math.floor(y*pixels.H)*pixels.W+Math.floor(x*pixels.W)],idx=region?D.p.findIndex(p=>p.region===region):-1;select(idx>=0&&near[0]>27?idx:near[1]);if(near[0]<27){drag={i:sel,start:true,id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)}}
function movePoint(e){
 if(!drag||drag.id!==e.pointerId||drag.i!==sel)return
 if(drag.start){
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<2)return
  record();drag.start=false
 }
 const {x,y}=point(e),p=D.p[drag.i]
 p.x=Math.max(0,(box.left-box.x)/box.w,Math.min(1,x,(box.left+box.W-box.x)/box.w))
 p.y=Math.max(0,(box.upper-box.y)/box.h,Math.min(1,y,(box.upper+box.H-box.y)/box.h))
 p.h=color(p.x,p.y)
 if(!p.v[1].trim()||hexOf(p.v[1]))p.v[1]=p.h
 $('colorText').value=p.v[1]
 $('colorWell').value=$('colorWell').title=p.h
 const dot=$('list').children[sel]?.querySelector('i')
 if(dot)dot.style.backgroundColor=p.h
 draw();dirty()
}
cv.onpointermove=movePoint
cv.onpointerup=e=>{if(drag?.id===e.pointerId){movePoint(e);drag=null}}
cv.onpointercancel=cv.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
function read(src){return new Promise((ok,no)=>{let a=new Image;a.onload=()=>ok(a);a.onerror=no;a.src=src})}
async function load(data,auto=false,id){
let a=await read(data.src)
if(document.activeElement===title)title.blur()
if(saveTimer)commit()
current=id||crypto.randomUUID()
D=data;img=a;for(let part of D.p){let h=hexOf(part.v[1]);if(h)part.h=h;}let t=canvas(92,92),r=90/Math.max(a.width,a.height);t.getContext('2d').drawImage(a,(92-a.width*r)/2,(92-a.height*r)/2,a.width*r,a.height*r);thumb=t.toDataURL()
drag=null;let found=scan();subject=findSubject();if(auto){D.p=found;notice()}past=[];future=[];select(0);fit(1);commit();if(auto)editName()}
function notice(){msg(D.p.length?'找到 '+D.p.length+' 个候选区域，颜色为图像取样，请核对名称和边界。':'未检测到清晰轮廓，请点击产品添加标注。')}
$('auto').onclick=()=>{if(D.p.length&&!confirm('重新识别会替换本页零件标注，可撤销。继续吗？'))return;record();D.p=scan();select(0);dirty();notice()}
$('demo').onclick=()=>{load(sample())}
$('upload').onclick=()=>$('file').click();$('open').onclick=()=>$('json').click()
async function upload(f){
if(!f)return
let u=URL.createObjectURL(f)
try{let a=await read(u),r=Math.min(1,2800/Math.max(a.width,a.height)),b=canvas(Math.max(1,Math.round(a.width*r)),Math.max(1,Math.round(a.height*r)));b.getContext('2d').drawImage(a,0,0,b.width,b.height)
let meta=['','','','','','1.0','1','','','',''];meta[0]=D?.meta[0]||'';meta[1]=f.name.replace(/\.[^.]+$/,'')+' 工艺图';meta[4]=new Date().toLocaleDateString('zh-CN');await load({src:b.toDataURL('image/webp',.97),meta,rev:[rev.map(()=>'')],p:[]},true)}catch{msg('无法读取，请使用 PNG、JPG 或 WebP 图片')}finally{URL.revokeObjectURL(u)}}
$('file').onchange=e=>{upload(e.target.files[0]);e.target.value=''}
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();upload(e.dataTransfer.files[0])}
window.onpaste=e=>{let f=e.clipboardData.files[0];if(f?.type.startsWith('image/'))upload(f)}
$('json').onchange=async e=>{try{let a=await readCMF(e.target.files[0]);let strings=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(t=>typeof t==='string')
if(!(/^data:image\/(png|jpeg|webp);base64,/.test(a.src))||!strings(a.meta,11)||!Array.isArray(a.rev)||!a.rev.length||a.rev.length>4||!a.rev.every(r=>strings(r,5))||!Array.isArray(a.p)||a.p.length>24||!a.p.every(p=>strings(p.v,4)&&[0,1].includes(p.s)&&[p.x,p.y].every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&/^#[0-9a-f]{6}$/i.test(p.h)))throw Error()
await load(a)}catch{msg('未找到有效工程，请使用原始 AI 或 JSON 备份')}e.target.value=''}
$('exportBtn').onclick=()=>$('menu').hidden=!$('menu').hidden
document.addEventListener('click',e=>{if(!e.target.closest('#exportBtn'))$('menu').hidden=true})
function download(b,ext){let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(D.meta[1]||'CMF').replace(/[\\/:*?"<>|]/g,'_')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
$('project').onclick=()=>download(new Blob([JSON.stringify(D)],{type:'application/json'}),'json')
$('png').onclick=()=>{draw(true);cv.toBlob(b=>download(b,'png'));draw()}
$('pdf').onclick=()=>{
draw(true);let bytes=Uint8Array.from(atob(cv.toDataURL('image/jpeg',.99).split(',')[1]),x=>x.charCodeAt(0));draw()
let arr=[],offset=[0],len=0;function put(s){arr.push(s);len+=s.length}function obj(s){offset.push(len);put((offset.length-1)+' 0 obj\n'+s+'\n')}
put('%PDF-1.4\n');obj('<< /Type /Catalog /Pages 2 0 R >>\nendobj');obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj')
obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Pic 4 0 R >> >> /Contents 5 0 R >>\nendobj')
obj('<< /Type /XObject /Subtype /Image /Width 3360 /Height 2376 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream');put(bytes);put('\nendstream\nendobj\n')
let stream='q 841.89 0 0 595.28 0 0 cm /Pic Do Q\n';obj('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream\nendobj')
let start=len;put('xref\n0 6\n0000000000 65535 f \n');offset.slice(1).forEach(n=>put(String(n).padStart(10,'0')+' 00000 n \n'));put('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');download(new Blob(arr,{type:'application/pdf'}),'pdf')}
document.onkeydown=e=>{if(e.key==='Escape'){setMode(0);$('menu').hidden=true}if((e.ctrlKey||e.metaKey)&&e.key==='z'&&e.target.tagName!=='INPUT'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}}
start()
