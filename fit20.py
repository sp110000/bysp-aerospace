import numpy as np,manifold3d as mf,trimesh,subprocess,json
raw=subprocess.check_output(['node','-e',"""
const m=require('./master').Master,a=require('./aero'),fs=require('fs')
let result={}
for(const [id] of a.catalog){
let d=m.types[id]?m.bench(m.template(id)):m.parametric(id,Uint8Array.from(fs.readFileSync('modules17/'+id+'.bin')).buffer)
result[id]=d.items.map(t=>[t.id,t.group,t.f])
}
console.log(JSON.stringify(result))
"""])
for code,rows in json.loads(raw).items():
 solids=[]
 for id,g,f in rows:
  t=trimesh.Trimesh(**trimesh.triangles.to_kwargs(np.array(f)))
  m=mf.Manifold(mf.Mesh(t.vertices.astype('f'),t.faces.astype('I')))
  if not t.is_volume: print(code,id,'mesh',t.is_volume)
  solids.append((id,g,m))
 for id,g,m in solids:
  if id=='C1' or g=='Interior':
   for I,G,M in solids:
    if I==id:continue
    vol=(m^M).volume()
    if vol>0.001:print(code,id,I,'overlap',round(vol,6))
    if G=='Cubierta' or I in ('01','02','03','05'):print(code,id,I,'gap',round(m.min_gap(M,10),4))
