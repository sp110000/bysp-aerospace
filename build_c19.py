"""Generate the C19 cover from the same profile law as the approved artwork."""
import manifold3d as mf,numpy as np,subprocess,json,trimesh,base64
M=mf.Manifold
raw=subprocess.check_output(['node','-e',"""let s=require('fs').readFileSync('master.js','utf8');eval(s.slice(s.indexOf('  function cowl'),s.indexOf('  function bench'))+';console.log(JSON.stringify(cowl(72,32,45,2)))')"""])
t=trimesh.Trimesh(**trimesh.triangles.to_kwargs(np.array(json.loads(raw))))
c=M(mf.Mesh(t.vertices.astype('f'),t.faces.astype('I')))
for s in [-1,1]:
 c+=M.cube([15,32,2.5]).translate([29 if s>0 else -44,-16,0])
 for k in [-1,1]:
  c-=M.cylinder(5,1.7,1.7,32).translate([39*s,k*10,-1])
# Narrow transverse air openings above the rear portion of the housing.
for y in [34,40,46]:
 c-=M.cube([28,2.6,30]).translate([-14,y,23])
mesh=c.to_mesh()
v=mesh.vert_properties[:,:3].astype('<f4');f=mesh.tri_verts.astype('<u2')
a=trimesh.Trimesh(v,f,process=False)
assert a.is_volume and a.body_count==1
print(len(v),a.volume)
open('c19-skin.js','w').write('const C19Skin=['+str(len(v))+',"'+base64.b64encode(v.tobytes()+f.tobytes()).decode()+'"];if(typeof module==="object")module.exports=C19Skin;\n')
