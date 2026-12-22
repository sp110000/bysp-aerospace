const $=s=>document.querySelector(s),c=$('canvas'),ctx=c.getContext('2d')
const parts=[
['Marco de sensor',[['Largo',40,120,72],['Ancho',26,80,46],['Borde',2,10,6],['Altura',2,25,8]],'Marco rectangular para comprobar el espacio disponible alrededor de un sensor.'],
['Separador',[['Diámetro exterior',10,40,16],['Orificio',2,8,4],['Altura',3,45,14]],'Casquillo para probar la separación entre una placa electrónica y su base.'],
['Protector de lente',[['Diámetro interior',12,80,36],['Pared',2,8,3],['Altura',5,36,17]],'Aro abierto para comprobar el ajuste sobre el cuerpo de una cámara.']]
let k=0,vals=parts.map(p=>p[1].map(x=>x[3])),a,b,faces=[]

function geometry(k,v){
let [x,y,t,h]=v,ix=x-2*t,iy=y-2*t
if(k){h=t;ix=iy=k===1?y:x;x=y=k===1?x:x+2*y}
let f=[],n=k?96:4
function point(i,inside,z){
let u=i*2*Math.PI/n,r=inside?ix:x,s=inside?iy:y
return k?[r*Math.cos(u)/2,r*Math.sin(u)/2,z]:[[-1,1,1,-1][i]*r/2,[-1,-1,1,1][i]*s/2,z]}
function quad(a,b,c,d,tone){f.push([a,b,c,tone],[a,c,d,tone])}
for(let i=0;i<n;i++){
let j=(i+1)%n,[A,B,C,D]=[point(i,0,0),point(j,0,0),point(j,1,0),point(i,1,0)], [E,F,G,H]=[A,B,C,D].map(([x,y])=>[x,y,h])
quad(A,B,F,E,1);quad(C,D,H,G,2);quad(E,F,G,H,0);quad(D,C,B,A,0)}
return {f,x,y,h,volume:h*(x*y-ix*iy)*(k?n*Math.sin(2*Math.PI/n)/8:1)}}
function draw(){
let {f,x,y,h,volume}=geometry(k,vals[k]);faces=f;$('#cost').textContent=cop(volume*$('#mat').value*$('#price').value/1e6)
$('#size').textContent=[x,y,h].join(' × ')+' mm'
$('output').textContent=(volume*$('#mat').value/1000).toFixed(2).replace('.',',')+' g'
let w=c.width=c.clientWidth*2,l=c.height=c.clientHeight*2,s=Math.min(w*.81,l*.63)/Math.hypot(x,k?0:y,h)
function project([X,Y,Z]){let u=X*Math.cos(a)-Y*Math.sin(a),v=X*Math.sin(a)+Y*Math.cos(a);return [w/2+s*u,l/2-s*(v*Math.sin(b)+(Z-h/2)*Math.cos(b))]}
for(let t of [2,1,0])for(let i=0;i<f.length;i+=2){
if(f[i][3]!==t)continue
let [A,B,C,D]=[...f[i].slice(0,3),f[i+1][2]].map(project)
if((B[0]-A[0])*(C[1]-A[1])>=(B[1]-A[1])*(C[0]-A[0]))continue
ctx.beginPath();ctx.moveTo(...A);for(let p of [B,C,D])ctx.lineTo(...p);ctx.closePath()
let light=45+16*Math.cos(Math.atan2(B[1]-A[1],B[0]-A[0])+1)-(t===2?15:0)
const tone=[212,170,23,351][Family.color()];
ctx.fillStyle=ctx.strokeStyle=t?'hsl('+tone+' 74% '+light+'%)':['#a9ccff','#546b83','#d2dae3','#edf3fc'][Family.color()];ctx.fill();ctx.stroke()
}}
function update(){draw();persist()}
function home(){a=-.54;b=.73;draw()}
function setup(){
$('#partTypes').innerHTML='';parts.forEach(([name],i)=>{let el=document.createElement('button');el.textContent=name;el.className=i===k?'active':'';el.onclick=()=>{k=i;setup()};$('#partTypes').append(el)})
$('#id').textContent='BSP / 00'+(k+1);$('#note').textContent=parts[k][2];$('#controls').innerHTML=''
parts[k][1].forEach(([name,min,max],i)=>{let label=document.createElement('label');label.innerHTML='<div class="row">'+name+' (mm)<input type="number"></div><input type="range">'
let inputs=label.querySelectorAll('input');inputs.forEach(el=>{Object.assign(el,{min,max,step:0.1,value:vals[k][i]});el.oninput=()=>{if(!el.value||!el.validity.valid)return;vals[k][i]=+el.value;inputs.forEach(e=>e.value=el.value);update()};el.onchange=()=>el.value=vals[k][i]});$('#controls').append(label)})
home();update()}
$('#home').onclick=home;$('#reset').onclick=()=>{vals[k]=parts[k][1].map(x=>x[3]);setup()}
$('#mat').onchange=update
let px,py;c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);px=e.clientX;py=e.clientY}
c.onpointermove=e=>{if(!c.hasPointerCapture(e.pointerId))return;a+=(e.clientX-px)*.012;b=Math.max(.06,Math.min(Math.PI/2,b+(e.clientY-py)*.012));px=e.clientX;py=e.clientY;draw()}
$('#export').onclick=()=>{
let stl='solid ala\n'
for(let [A,B,C] of faces){let u=B.map((x,i)=>x-A[i]),v=C.map((x,i)=>x-A[i]),n=u.map((_,i)=>u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3])
stl+='facet normal '+n.map(x=>x/Math.hypot(...n)).join(' ')+'\nouter loop\n'+[A,B,C].map(p=>'vertex '+p.join(' ')+'\n').join('')+'endloop\nendfacet\n'}
let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([stl+'endsolid ala\n'],{type:'model/stl'}));el.download='BSP-00'+(k+1)+'_'+vals[k].join('-')+'.stl';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)}
new ResizeObserver(draw).observe(c)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>$('#status').textContent='Sin caché offline')
function cop(n){return '$'+Math.round(n).toLocaleString('es-CO')+' COP'}
const fresh=()=>({name:'Proyecto '+(db.items.length+1),vals:parts.map(p=>p[1].map(x=>x[3])),k:0,m:'1.24',price:80000,stock:[]})
let db={items:[],active:0},current
function valid(d){
 const index=i=>Number.isInteger(i)&&i>=0&&i<parts.length
 const dimensions=(v,i)=>Array.isArray(v)&&v.length===parts[i][1].length&&v.every((x,j)=>Number.isFinite(x)&&x>=parts[i][1][j][1]&&x<=parts[i][1][j][2]&&Math.abs(x*10-Math.round(x*10))<1e-7)
 const material=r=>['1.24','1.27','1.2'].includes(r.m)&&Number.isInteger(r.price)&&r.price>0&&r.price<=99999999
 return typeof d.name==='string'&&d.name.length<=60&&index(d.k)&&material(d)&&Array.isArray(d.vals)&&d.vals.length===parts.length&&d.vals.every(dimensions)&&Array.isArray(d.stock)&&d.stock.length<=1000&&d.stock.every(r=>index(r.k)&&dimensions(r.v,r.k)&&material(r)&&Number.isInteger(r.qty)&&r.qty>0&&r.qty<=9999)}
try{let d=JSON.parse(localStorage.getItem('bsp.v1'));if(d&&Number.isInteger(d.active)&&d.items[d.active]&&d.items.every(valid))db=d}catch{}
if(!db.items.length)db.items.push(fresh())
function persist(){
 Object.assign(current,{k,vals,m:$('#mat').value,price:+$('#price').value,name:$('#title').value})
 $('#projects').options[db.active].textContent=current.name||'Sin título'
 try{localStorage.setItem('bsp.v1',JSON.stringify(db));$('#status').textContent='✓ Guardado local'}catch{$('#status').textContent='Sin guardar · exporta JSON'}}
function select(i){
 db.active=i;current=db.items[i];k=current.k;vals=current.vals
 $('#projects').replaceChildren(...db.items.map((p,j)=>new Option(p.name||'Sin título',j)))
 $('#projects').value=i;$('#title').value=current.name;$('#mat').value=current.m;$('#price').value=current.price
 setup();inventory()}
function inventory(){
 let total=0,count=0,box=$('#list');box.replaceChildren()
 if(!current.stock.length)box.textContent='Añade una pieza para guardar sus medidas y su precio.'
 current.stock.forEach((r,i)=>{
 let line=document.createElement('div'),info=document.createElement('div');line.className='item'
 let cost=geometry(r.k,r.v).volume*r.m*r.price*r.qty/1e6;total+=cost;count+=r.qty
 info.textContent=parts[r.k][0]+' · '+r.v.join(' / ')+' mm · '+({'1.24':'PLA','1.27':'PETG','1.2':'TPU'})[r.m]+' · '+cop(cost)
 line.append(info)
 function btn(t,fn){let e=document.createElement('button');e.textContent=t;e.onclick=()=>{fn();persist();inventory()};line.append(e)}
 btn('Editar copia',()=>{k=r.k;vals[k]=r.v.slice();$('#mat').value=r.m;$('#price').value=r.price;setup();$('#partTypes').scrollIntoView()})
 btn('−',()=>{if(r.qty>1)r.qty--});line.append(String(r.qty));btn('+',()=>{if(r.qty<9999)r.qty++})
 btn('Quitar',()=>{if(confirm('¿Quitar esta línea del inventario?'))current.stock.splice(i,1)})
 box.append(line)})
 $('#total').textContent=count+' uds. · '+cop(total)}
$('#add').onclick=()=>{if(current.stock.length>=1000)return alert('Límite de 1000 líneas');current.stock.push({k,v:vals[k].slice(),price:current.price,m:current.m,qty:1});inventory();persist();$('#stock').scrollIntoView()}
$('#new').onclick=()=>{db.items.push(fresh());select(db.items.length-1);$('#title').select()}
$('#projects').onchange=e=>select(+e.target.value)
$('#title').oninput=persist
$('#price').oninput=e=>{if(e.target.value&&e.target.validity.valid)update()}
$('#price').onchange=e=>e.target.value=current.price
$('#save').onclick=()=>{let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([JSON.stringify(current)],{type:'application/json'}));el.download=(current.name||'BySP')+'.json';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)}
$('#open').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>2000000)throw Error();let p=JSON.parse(await f.text());if(!valid(p))throw Error();db.items.push(p);select(db.items.length-1)}catch{alert('Proyecto inválido o mayor de 2 MB')}e.target.value=''}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();$('#install').hidden=false;$('#install').onclick=()=>{e.prompt();$('#install').hidden=true}})
select(db.active)

const concept=Family.active();
$('#partFamily').textContent=concept[1]+' · '+Aero.finishes[Family.color()][0];
if(Aero.isStudy(concept[0]))$('#toBalance').textContent='Comparar siluetas →';
$('#toBalance').onclick=()=>{
 if(Aero.isStudy(concept[0])){location.href="./#ingenieria/"+concept[0];return}
 const part={code:concept[0],name:parts[k][0]+" "+vals[k].join("×")+" mm",g:+(geometry(k,vals[k]).volume*Number($("#mat").value)/1000).toFixed(6)};
 try{sessionStorage.setItem("bysp.transfer",JSON.stringify(part));location.href="./#ingenieria/"+concept[0]}catch{$("#status").textContent="Almacenamiento no disponible. Introduce la masa manualmente."}
};
