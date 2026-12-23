// Illustrator 7 PostScript interchange: independent vector objects, embedded RGB and outlined labels.
const encAI=new TextEncoder()
const fmt=n=>String(Math.round(n*1000)/1000)
const pxAI=x=>fmt(x*297*72/25.4/1680),pyAI=y=>fmt((1188-y)*210*72/25.4/1188)
const xyAI=(x,y)=>pxAI(x)+' '+pyAI(y)
const rgbAI=h=>h.slice(1,7).match(/../g).map(v=>fmt(parseInt(v,16)/255)).join(' ')
const headAI=`%!PS-Adobe-3.0 EPSF-3.0
%%Creator: Adobe Illustrator(TM) 7.0 (CMF Studio compatible writer)
%%Title: CMF Studio
%%BoundingBox: 0 0 842 596
%%HiResBoundingBox: 0 0 841.88976 595.27559
%%DocumentData: Clean7Bit
%%Pages: 1
%%LanguageLevel: 2
%AI5_FileFormat 3
%AI3_ColorUsage: Color
%AI7_ImageSettings: 1
%%EndComments
%%BeginProlog
/CMFdict 60 dict def CMFdict begin
/m {moveto} bind def /L {lineto} bind def /C {curveto} bind def
/w {setlinewidth} bind def /S {stroke} bind def /s {closepath stroke} bind def
/Xa {setrgbcolor} bind def /XA {setrgbcolor} bind def
/u {} def /U {} def /multi false def
/*u {/multi true def} def /*U {/multi false def eofill} def
/f {closepath multi not {eofill} if} def
/XI {
  pop pop pop pop pop pop pop pop
  /oh exch def /ow exch def pop pop /mt exch def
  gsave mt concat ow oh scale
  /row ow 3 mul string def /buf 256 string def
  /channel currentfile def
  /fetch {channel buf readline pop dup length 0 eq {pop ()} {dup length 1 sub 1 exch getinterval} ifelse} bind def
  /raw /fetch load /ASCIIHexDecode filter def
  ow oh 8 [ow 0 0 oh neg 0 oh] {raw row readstring pop} false 3 colorimage
  grestore
} bind def
%%EndProlog
%%Page: 1 1
`
function rasterAI(source,area){
 const {x,y,w,h,left,upper,W,H}=area
 const scale=Math.min(source.width/w,source.height/h,4)
 const nx=Math.max(1,Math.round(W*scale)),ny=Math.max(1,Math.round(H*scale))
 const ctx=canvas(nx,ny).getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,nx,ny)
 ctx.drawImage(source,(x-left)*nx/W,(y-upper)*ny/H,w*nx/W,h*ny/H)
 const d=ctx.getImageData(0,0,nx,ny).data,hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0').toUpperCase())
 let out=['%AI5_File:', '%AI5_BeginRaster','[ '+(W*297*72/25.4/1680/nx).toFixed(8)+' 0 0 '+(H*210*72/25.4/1188/ny).toFixed(8)+' '+xyAI(left,upper+H)+' ] 0 0 '+nx+' '+ny+' '+nx+' '+ny+' 8 3 0 0 0 0 XI']
 for(let i=0;i<d.length;){
  let line='%'
  for(let j=0;j<32&&i<d.length;j++,i+=4)line+=hex[d[i]]+hex[d[i+1]]+hex[d[i+2]]
  out.push(line)
 }
 out.push('%AI5_EndRaster')
 return out.join('\n')
}
// Trace the boundaries of a supersampled text mask. Inner contours retain opposite winding.
function traceAI(data,W,H){
 const edges=new Map(),stride=W+1
 function edge(a,b){let q=edges.get(a);if(q)q.push(b);else edges.set(a,[b])}
 const on=i=>data[4*i+3]>=128
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let i=y*W+x;if(!on(i))continue
  let k=y*stride+x
  if(!y||!on(i-W))edge(k,k+1)
  if(x===W-1||!on(i+1))edge(k+1,k+1+stride)
  if(y===H-1||!on(i+W))edge(k+1+stride,k+stride)
  if(!x||!on(i-1))edge(k+stride,k)
 }
 const paths=[]
 for(let start of edges.keys()){
  while(edges.has(start)){
   let k=start,last=0,points=[]
   do{
    const next=edges.get(k),to=next.pop()
    if(!next.length)edges.delete(k)
    if(to-k!==last)points.push([k%stride,Math.floor(k/stride)])
    last=to-k;k=to
   }while(k!==start)
   if(points.length>=3)paths.push(points)
  }
 }
 return paths
}
function outlineAI(el){
 const get=k=>el.getAttribute(k),s=+get('font-size'),str=el.textContent
 const [x,y,sx]=get('transform').match(/-?[\d.]+(?:e[+-]?\d+)?/gi).map(Number)
 const k=5,pad=8,font=get('font-weight')+' '+s*k+'px Arial,"Microsoft YaHei",sans-serif'
 let ctx=canvas(1,1).getContext('2d');ctx.font=font
 const len=ctx.measureText(str).width,base=Math.ceil(s*k*1.4)
 const W=Math.min(4200,Math.ceil(len)+pad*2),H=Math.ceil(s*k*2)
 ctx=canvas(W,H).getContext('2d');ctx.font=font
 ctx.fillText(str,pad,base,W-2*pad)
 const paths=traceAI(ctx.getImageData(0,0,W,H).data,W,H)
 if(!paths.length)return ''
 const x0=x-(get('text-anchor')==='middle'?len*sx/(2*k):0),dx=sx*Math.max(1,len/(W-2*pad))/k
 let out=[rgbAI(get('fill'))+' Xa','*u']
 for(let path of paths){
  path.forEach(([a,b],i)=>out.push(xyAI(x0+(a-pad)*dx,y+(b-base)/k)+(i?' L':' m')))
  out.push('f')
 }
 return out.concat('*U').join('\n')
}
function vectorAI(el){
 const val=k=>+el.getAttribute(k),tag=el.localName
 const stroke=()=>rgbAI(el.getAttribute('stroke'))+' XA\n'+pxAI(val('stroke-width'))+' w\n'
 if(tag==='text')return outlineAI(el)
 if(tag==='g')return 'u\n'+Array.from(el.children,vectorAI).join('\n')+'\nU'
 if(tag==='line')return stroke()+xyAI(val('x1'),val('y1'))+' m\n'+xyAI(val('x2'),val('y2'))+' L\nS'
 if(tag==='rect'&&el.hasAttribute('stroke')){
  let x=val('x'),y=val('y'),X=x+val('width'),Y=y+val('height')
  return stroke()+[xyAI(x,y)+' m',xyAI(X,y)+' L',xyAI(X,Y)+' L',xyAI(x,Y)+' L','s'].join('\n')
 }
 if(tag==='circle'){
  let x=val('cx'),y=val('cy'),r=val('r'),q=.55228475*r
  const curve=(a,b,c,d,e,f)=>[xyAI(a,b),xyAI(c,d),xyAI(e,f),'C'].join(' ')
  const path=[xyAI(x+r,y)+' m',curve(x+r,y+q,x+q,y+r,x,y+r),curve(x-q,y+r,x-r,y+q,x-r,y),curve(x-r,y-q,x-q,y-r,x,y-r),curve(x+q,y-r,x+r,y-q,x+r,y)].join('\n')
  return rgbAI(el.getAttribute('fill'))+' Xa\n'+path+'\nf'+(el.hasAttribute('stroke')?'\n0.48 0.48 0.48 XA\n0.28 w\n'+path+'\ns':'')
 }
 return ''
}
async function packedAI(bytes,type){
 const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream(type))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function backupAI(json){
 const data=await packedAI(json,'gzip'),out=['%CMF-Studio-Begin-1']
 for(let i=0;i<data.length;i+=144)out.push('%CMF:'+btoa(String.fromCharCode(...data.subarray(i,i+144))))
 return out.concat('%CMF-Studio-End').join('\n')
}
async function readCMF(file){
 const text=await file.text()
 if(!text.startsWith('%!PS'))return JSON.parse(text)
 const block=text.split('%CMF-Studio-Begin-1')[1]?.split('%CMF-Studio-End')[0]
 if(!block)throw Error()
 const bytes=Uint8Array.from(atob(block.replace(/%CMF:|\s/g,'')),c=>c.charCodeAt(0))
 return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
}
function renderAI(data,picture){
 const saved={D,img,subject,pixels,regions,box,hits}
 try{
  D=data;img=picture
  if(picture!==saved.img){scan();subject=findSubject()}
  const xml=new DOMParser().parseFromString(makeSVG(),'image/svg+xml')
  if(xml.querySelector('parsererror'))throw Error('SVG')
  const art=rasterAI(picture,box)
  const vectors=Array.from(xml.documentElement.children,vectorAI).join('\n')
  return [headAI,art,vectors,'end\nshowpage\n%%Trailer']
 }finally{
  ;({D,img,subject,pixels,regions,box,hits}=saved)
  draw()
 }
}
const crcTableAI=Array.from({length:256},(_,v)=>{for(let i=0;i<8;i++)v=(v&1)?(v>>>1)^0xedb88320:v>>>1;return v>>>0})
function crcAI(a){let n=-1;for(let i=0;i<a.length;i++)n=crcTableAI[(n^a[i])&255]^(n>>>8);return (n^-1)>>>0}
function zipAI(){
 const files=[],index=[]
 let offset=0,count=0,total=0
 const now=new Date(),dt=(now.getFullYear()-1980)*512+(now.getMonth()+1)*32+now.getDate(),tm=now.getHours()*2048+now.getMinutes()*32+(now.getSeconds()>>1)
 function header(...args){
  let a=new Uint8Array(100),v=new DataView(a.buffer),i=0
  for(const item of args)if(Array.isArray(item)){v.setUint32(i,item[0],true);i+=4}else{v.setUint16(i,item,true);i+=2}
  return a.slice(0,i)
 }
 return {
  async add(name,bytes){
   const n=encAI.encode(name),compressed=await packedAI(bytes,'deflate-raw')
   const args=[20,2048,8,tm,dt,[crcAI(bytes)],[compressed.length],[bytes.length],n.length,0]
   const local=header([0x04034b50],...args),central=header([0x02014b50],20,...args,0,0,0,[0],[offset])
   files.push(local,n,compressed);index.push(central,n)
   offset+=local.length+n.length+compressed.length;total+=central.length+n.length
   if(++count>65535||offset+total>0xffffffff)throw Error('ZIP 超过容量限制')
  },
  finish(){return new Blob([...files,...index,header([0x06054b50],0,0,count,count,[total],[offset],0)],{type:'application/zip'})}
 }
}
function safeAI(name){
 let n=Array.from(name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim()).slice(0,70).join('').replace(/[. ]+$/,'')||'CMF'
 return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)?'_'+n:n
}
function sendAI(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
let busyAI=false
async function exportAI(all){
 if(!D||busyAI)return
 busyAI=true
 const button=$('exportBtn'),progress=document.createElement('dialog')
 progress.style.cssText='border:1px solid #dde3ee;border-radius:14px;padding:24px;color:#26324a;box-shadow:0 15px 50px #10234822'
 progress.oncancel=e=>e.preventDefault()
 document.body.append(progress);progress.showModal();button.disabled=true
 let name=''
 try{
  const active=current,snapshot=structuredClone(D)
  const ids=all?Array.from(new Set([active,...entries.keys()])):[active],zip=all?zipAI():null
  if(saveTimer)commit()
  await job
  for(let i=0;i<ids.length;i++){
   const id=ids[i]
   name=entries.get(id)?.name||'CMF'
   progress.textContent='正在生成 AI　'+(i+1)+' / '+ids.length+'　'+name.slice(0,36)
   await new Promise(ok=>setTimeout(ok,25))
   const data=id===active?snapshot:structuredClone(cache.get(id)||await request('doc:'+id))
   const picture=id===active?img:await read(data.src)
   const base=safeAI(data.meta[1]),json=encAI.encode(JSON.stringify(data))
   const chunks=renderAI(data,picture)
   chunks.push(await backupAI(json),'%%EOF\n')
   const bytes=encAI.encode(chunks.join('\n'))
   if(all){
    const stem=String(i+1).padStart(3,'0')+'_'+base
    await zip.add(stem+'.ai',bytes);await zip.add('CMF_Backup/'+stem+'.json',json)
   }else sendAI(new Blob([bytes],{type:'application/postscript'}),base+'.ai')
  }
  if(all)sendAI(zip.finish(),'CMF_全部项目_'+ids.length+'.zip')
  msg(all?'已生成 '+ids.length+' 份 AI 和对应工程备份':'AI 已生成，原文件可导回工作台。请保留原件。')
 }catch(error){console.error(error);msg('导出未完成，请检查「'+name+'」并使用最新版 Chrome 或 Edge 重试')}
 finally{progress.close();progress.remove();button.disabled=false;busyAI=false}
}
$('aiOne').onclick=()=>exportAI(false)
$('aiAll').onclick=()=>exportAI(true)
$('aiOne').title='Illustrator 7 兼容格式，内含完整工程数据，请妥善保管'
$('aiAll').title='本浏览器的全部项目，每个项目各一份 AI 和 JSON，未加密'
