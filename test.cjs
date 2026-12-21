const s=require('node:fs').readFileSync(__dirname+'/app.js','utf8')
const vm=require('node:vm')
const {parts,geometry}=vm.runInNewContext(s.slice(s.indexOf('const parts'),s.indexOf('let k='))+s.slice(s.indexOf('function geometry'),s.indexOf('function draw'))+';({parts,geometry})')
let count=0
parts.forEach((p,k)=>{
 for(let m=0;m<=2**p[1].length;m++){
 const {f,volume}=geometry(k,p[1].map((d,i)=>d[m===2**p[1].length?3:1+((m>>i)&1)]))
 const edges=new Set()
 let v=0
 for(const tri of f){
 const [a,b,c]=tri
 for(let j=0;j<3;j++){
 const x=tri[j],y=tri[(j+1)%3]
 if(!edges.delete(y+'|'+x))edges.add(x+'|'+y)
 v+=a[j]*(b[(j+1)%3]*c[(j+2)%3]-b[(j+2)%3]*c[(j+1)%3])/6
 }}
 if(edges.size||volume<=0||Math.abs(volume-v)>1e-6)throw Error('Malla inválida')
 count++
 }})
console.log(count,'mallas correctas')
