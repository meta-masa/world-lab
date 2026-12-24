'use strict'
const $=s=>document.getElementById(s),canvas=$('earth'),ctx=canvas.getContext('2d')
const regions=['アジア','ヨーロッパ','アフリカ','北アメリカ','南アメリカ','オセアニア']
const palette=['#ffbd79','#baa7fb','#f2da72','#73d8b1','#ed97ac','#75cdf4']
const ids=Object.keys(countries),points=world.points,english=new Intl.DisplayNames('en',{type:'region'})
const nameEn=c=>english.of(c),flag=c=>'data:image/svg+xml;base64,'+flags[c]
const symbol=s=>'<svg><use href="#'+s+'"/></svg>'
const sphere={type:'Sphere'},grid=geo.geoGraticule10()
let selected='JP',round=true,lon=123,lat=26,z=1,pan=[0,0],W,H,r,projection,paths=[],labels=[],frame,filter=-1
const stars=Array.from({length:460},()=>[Math.random(),Math.random(),Math.random()])
const big=ids.slice().sort((a,b)=>countries[b].area-countries[a].area)
function size(){
 W=canvas.clientWidth;H=canvas.clientHeight
 const ratio=Math.min(devicePixelRatio,2)
 canvas.width=W*ratio;canvas.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
 pan=[0,0];if(!round&&z>1)centerFlat();queue()
}
function base(){return Math.max(36,Math.min(W-42,H-104)/2)}
function flat(){return geo.geoEqualEarth().fitExtent([[18,36],[W-18,H-53]],sphere)}
function centerFlat(){
 let [x,y]=flat()(points[selected])
 pan=[(W/2-x)*z,(H/2-y)*z]
}
function queue(){if(!frame)frame=requestAnimationFrame(draw)}
let trip=null
function flyTo(code){
 const [x,y]=points[code]
 // 日付変更線をまたぐ場合も経度差が小さい方向へ回る
 const dx=((x-lon+180)%360+360)%360-180,dy=y-lat
 const duration=420+Math.min(900,Math.hypot(dx,dy)*6)
 trip={x:lon,y:lat,dx,dy,duration,start:null}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  lon=x;lat=y;trip=null
 }
}
function advance(time){
 const a=trip
 if(a.start===null)a.start=time
 const t=Math.min(1,(time-a.start)/a.duration)
 const ease=t*t*(3-2*t)
 lon=a.x+a.dx*ease;lat=a.y+a.dy*ease
 if(t<1)queue()
 else{[lon,lat]=points[selected];trip=null}
}
function draw(time){
 frame=0;if(!W||!H)return
 if(trip)advance(time)
 ctx.clearRect(0,0,W,H)
 for(let [x,y,b] of stars){ctx.fillStyle='rgba(200,230,255,'+(.1+b*.43)+')';ctx.fillRect(x*W,y*H,b*1.7,b*1.7)}
 const cx=W/2,cy=round?H/2:H/2-5
 r=base()*z
 if(round)projection=geo.geoOrthographic().translate([cx,cy]).rotate([-lon,-lat]).scale(r).precision(.5)
 else{
  let f=flat(),t=f.translate()
  projection=f.scale(f.scale()*z).translate([cx+(t[0]-cx)*z+pan[0],H/2+(t[1]-H/2)*z+pan[1]])
 }
 const path=geo.geoPath(projection,ctx)
 function trace(g){ctx.beginPath();path(g)}
 ctx.save();trace(sphere);ctx.shadowColor='#519ffe99';ctx.shadowBlur=28
 const ocean=ctx.createLinearGradient(0,0,0,H);ocean.addColorStop(0,'#2765a2');ocean.addColorStop(1,'#154279')
 ctx.fillStyle=ocean;ctx.fill();ctx.shadowBlur=0;ctx.clip()
 trace(grid);ctx.strokeStyle='#d5eeff36';ctx.lineWidth=.75;ctx.stroke()
 ctx.lineJoin='round'
 for(let pass=0;pass<=1;pass++)for(let [code,shape] of world.features){
   let chosen=code===selected
   if(chosen!==Boolean(pass))continue
   trace(shape);ctx.fillStyle=chosen?'#fffad5':code?palette[countries[code].region]:'#afc4cc'
   ctx.fill();ctx.lineWidth=chosen?1.9:.72;ctx.strokeStyle=chosen?'#e86420':'#24445a88';ctx.stroke()
 }
 if(round){
  let shade=ctx.createRadialGradient(cx-r*.18,cy-r*.27,r*.33,cx,cy,r)
  shade.addColorStop(0,'#ffffff09');shade.addColorStop(.86,'#07163317');shade.addColorStop(1,'#061b415e')
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 }
 ctx.restore()
 trace(sphere);ctx.strokeStyle='#a8ddffab';ctx.lineWidth=1.6;ctx.stroke()
 labels=[]
 for(let code of [selected,...big]){
  let active=code===selected
  if(active&&labels.length||round&&geo.geoDistance(points[code],[lon,lat])>1.56)continue
  let [x,y]=projection(points[code]),c=countries[code]
  if(x<0||x>W||y<0||y>H)continue
  if(!active&&c.area*z*z<(round?370000:850000)*Math.pow(610/Math.max(320,W),1.2))continue
  let fs=active?14:Math.min(14,Math.max(11,W/66))
  ctx.font='bold '+fs+'px sans-serif'
  let w=ctx.measureText(c.name).width+12,h=active?29:19
  if(!active&&(w>Math.min(155,90*z)||x<w/2||x>W-w/2||y<44||y>H-45))continue
  let tx=Math.max(w/2+3,Math.min(W-w/2-3,x)),ty=active?Math.max(49,Math.min(y-34,H-62)):y
  if(labels.some(l=>Math.abs(l.x-tx)<(w+l.w)/2+5&&Math.abs(l.y-ty)<(h+l.h)/2+5))continue
  ctx.textAlign='center';ctx.textBaseline='middle'
  if(active){
   ctx.fillStyle='#10253e';ctx.strokeStyle='#fff';ctx.lineWidth=1.6
   ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke()
   ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.stroke()
   ctx.beginPath();ctx.roundRect(tx-w/2-4,ty-h/2,w+8,h,9);ctx.fill();ctx.stroke();ctx.fillStyle='white'
  }else{
   ctx.strokeStyle='#ffffffb5';ctx.lineWidth=3;ctx.strokeText(c.name,tx,ty);ctx.fillStyle='#163554'
  }
  ctx.fillText(c.name,tx,ty);labels.push({code,x:tx,y:ty,w,h})
 }
}
function hit(x,y){
 let label=labels.find(t=>Math.abs(t.x-x)<t.w/2&&Math.abs(t.y-y)<t.h/2)
 if(label)return label.code
 if(round&&Math.hypot(x-W/2,y-H/2+5)>r)return
 let point=projection.invert([x,y])
 if(!point||point.some(a=>!isFinite(a)))return
 if(Math.hypot(...projection(point).map((v,i)=>v-[x,y][i]))>1)return
 let found=world.features.find(([id,g])=>id&&geo.geoContains(g,point))
 if(found)return found[0]
 return ids.find(c=>(!round||geo.geoDistance(points[c],[lon,lat])<1.55)&&Math.hypot(...projection(points[c]).map((v,i)=>v-[x,y][i]))<9)
}
function pop(n){
 let m=Math.round(n/10000)
 if(n<100000)return n.toLocaleString()
 return (m>=10000?Math.floor(m/10000)+'億':'')+(m%10000?(m%10000).toLocaleString()+'万':'')
}
function detail(){
 let c=countries[selected]
 function article(icon,title,body){return '<article><h3>'+symbol(icon)+title+'</h3><p>'+body+'</p></article>'}
 $('detail').innerHTML='<div class="row"><span class="badge"><i style="background:'+palette[c.region]+'"></i>'+regions[c.region]+'</span><button id="hide" aria-label="情報を閉じる">×</button></div>'+
 '<div class="identity"><img alt="'+c.name+'の旗" src="'+flag(selected)+'"><div><h1>'+c.name+'</h1><small>'+nameEn(selected)+'</small></div></div>'+
 '<div class="numbers"><div><h3>'+symbol('people')+'人口</h3><b>'+pop(c.population)+'<em>人</em></b></div><div><h3>'+symbol('flat')+'面積</h3><b>'+(c.area<10?c.area:Math.round(c.area).toLocaleString())+'<em>km²</em></b></div></div>'+
 '<small>概数 ・ 人口 2024年 ／ 面積 '+(special.includes(selected)?'外務省資料':'2023年')+'</small>'+
 article('lang','公用語・主な言語',c.language)+article('food','名産品・主な産物',c.products)+article('pin','有名な観光地',c.places)
 $('detail').scrollTop=0
 $('hide').onclick=()=>document.body.classList.add('fold')
}
const special=['CA','MC','NO','SE','DO','XK','VA','TW']
function select(code,move=true){
 if(!countries[code])return
 selected=code
 let hidden=document.body.classList.contains('fold')
 document.body.classList.remove('fold');detail()
 if(hidden)size()
 if(round)flyTo(code)
 else if(move&&z>1)centerFlat()
 queue()
}
function setMode(b){
 trip=null
 round=b;z=1;pan=[0,0]
 if(b)[lon,lat]=points[selected]
 for(let id of ['sphere','plane']){let a=(id==='sphere')===round;$(id).classList.toggle('active',a);$(id).setAttribute('aria-pressed',a)}
 $('tip').textContent=(round?'ドラッグで地球儀を回す':'ドラッグで地図を移動')+'　·　国をタップして調べる'
 queue()
}
function zoom(k,x=W/2,y=H/2){
 const t=Math.max(1,Math.min(z*k,round?13:27))
 if(!round)pan=pan.map((p,i)=>{let a=i?y-H/2:x-W/2;return a+(p-a)*t/z})
 z=t;limit();queue()
}
function limit(){
 pan=pan.map((v,i)=>{let max=(i?H:W)*z*.53;return Math.max(-max,Math.min(max,v))})
 lat=Math.min(89.99,Math.max(-89.99,lat));lon=((lon+540)%360+360)%360-180
}
let pts=new Map(),start
const xy=e=>[e.clientX-canvas.getBoundingClientRect().left,e.clientY-canvas.getBoundingClientRect().top]
function center(){
 let [a,b]=pts.values()
 return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:a
}
canvas.onpointerdown=e=>{
 if(pts.size>=2)return
 trip=null
 canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,xy(e));start=pts.size===1?xy(e):null
}
canvas.onpointermove=e=>{
 if(!pts.has(e.pointerId))return
 let [x,y]=xy(e)
 if(start&&Math.hypot(x-start[0],y-start[1])<4)return
 start=null
 let a=center();pts.set(e.pointerId,[x,y]);let b=center()
 if(b.length>2)zoom(b[2]/a[2],a[0],a[1])
 let dx=b[0]-a[0],dy=b[1]-a[1]
 if(round){lon-=dx*60/(base()*z);lat+=dy*60/(base()*z)}
 else{pan[0]+=dx;pan[1]+=dy}
 limit();queue()
}
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(!pts.delete(e.pointerId))return
 if(start&&e.type==='pointerup'){let code=hit(...start);if(code)select(code,false)}
 start=null
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey ? .01:.002)),...xy(e))}
$('sphere').onclick=()=>setMode(true);$('plane').onclick=()=>setMode(false)
$('plus').onclick=()=>zoom(1.45);$('minus').onclick=()=>zoom(1/1.45)
$('resetView').onclick=()=>setMode(round)
$('reopen').onclick=()=>select(selected)
$('prev').onclick=()=>select(ids[(ids.indexOf(selected)+ids.length-1)%ids.length])
$('next').onclick=()=>select(ids[(ids.indexOf(selected)+1)%ids.length])
$('random').onclick=()=>select(ids[(ids.indexOf(selected)+1+Math.floor(Math.random()*(ids.length-1)))%ids.length])
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/[ぁ-ゖ]/g,a=>String.fromCharCode(a.charCodeAt(0)+96)).replace(/[ ・]/g,'')
const aliases={JP:'にほん にっぽん',CN:'ちゅうごく 中華人民共和国',KR:'かんこく 大韓民国',TW:'たいわん',ZA:'みなみあふりか',GB:'英国 UK',US:'米国 USA',TL:'ひがしてぃもーる',SS:'みなみすーだん',CF:'ちゅうおうあふりか',KP:'きたちょうせん 北朝鮮',MK:'きたまけどにあ'}
function list(){
 let q=normalize($('query').value)
 let matches=ids.filter(c=>(filter<0||countries[c].region===filter)&&normalize([countries[c].name,nameEn(c),c,aliases[c]||''].join(' ')).includes(q))
 $('results').innerHTML=matches.map(c=>'<button data-code="'+c+'"><img alt="" src="'+flag(c)+'">'+countries[c].name+'</button>').join('')||'該当する国がありません'
 $('results').scrollTop=0
}
function region(n){
 filter=n
 $('filters').innerHTML=['すべて',...regions].map((name,i)=>'<button data-filter="'+(i-1)+'" class="'+(n===i-1?'active':'')+'">'+name+'</button>').join('')
 list()
}
$('query').oninput=list
$('filters').onclick=e=>{if(e.target.dataset.filter)region(+e.target.dataset.filter)}
$('results').onclick=e=>{let code=e.target.closest('button')?.dataset.code;if(code){$('picker').close();select(code)}}
$('search').onclick=()=>{$('query').value='';region(-1);$('picker').showModal();$('query').focus()}
$('about').onclick=()=>$('help').showModal()
for(let d of document.querySelectorAll('dialog'))d.querySelector('button').onclick=()=>d.close()
$('legend').innerHTML=regions.map((s,i)=>'<span><i style="background:'+palette[i]+'"></i>'+s+'</span>').join('')
$('stats').textContent='世界銀行 World Development Indicators（CC BY 4.0）の人口（2024年、SP.POP.TOTL）・表面積（2023年、AG.SRF.TOTL.K2）を丸めて表示。台湾・バチカンの人口および'+special.map(c=>countries[c].name).join('、')+'の面積は外務省の基礎データに基づきます。面積の集計範囲は資料で異なります。'
detail();size();setMode(true);new ResizeObserver(size).observe(canvas)
