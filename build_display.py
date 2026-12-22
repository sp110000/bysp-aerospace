"""Bake solid, nonfunctional display miniatures from the catalog scene."""
import json, subprocess, sys, pathlib, struct
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import trimesh, manifold3d as mf

def node(s):
    return subprocess.check_output(['node','-e','const A=require("./aero.js");'+s])

def bake(code):
    raw=node('for(const [i,g] of A.geometry('+json.dumps(code)+').entries()){let a=new Float32Array(g.f.length*10);g.f.forEach((t,j)=>{a.set(t.flat(),10*j);a[10*j+9]=parseInt(g.color.slice(1),16)});process.stdout.write(Buffer.from(a.buffer))}')
    arr=np.frombuffer(raw,dtype='<f4').reshape(-1,10)
    tris=arr[:,:9].reshape(-1,3,3).astype(float)
    lo=tris.min((0,1));hi=tris.max((0,1))
    scale=264/max(hi-lo)
    tris=(tris-(hi+lo)/2)*scale
    center=np.ceil((hi-lo)*scale/2).astype(int)+7
    filled=np.zeros(center*2+1,bool)
    # Sample triangle interiors on a barycentric grid, including skinny faces.
    n=np.ceil(np.linalg.norm(tris-np.roll(tris,1,1),axis=2).max(1)*1.65).astype(int).clip(1)
    sample=[];paints=[]
    for steps in np.unique(n):
        a,b=np.tril_indices(steps+1)
        weights=np.array([steps-a,a-b,b]).T/steps
        pts=(weights@tris[n==steps]).reshape(-1,3)
        filled[tuple((np.rint(pts).astype(int)+center).T)]=True
        sample.append(pts[::3]);paints.append(arr[n==steps,9].repeat(len(a))[::3])
    tree=cKDTree(np.concatenate(sample));palette=np.concatenate(paints).astype(int)
    filled=nd.binary_fill_holes(nd.binary_dilation(filled))
    # Fuse floating decorative elements to the nearest visible surface.
    for attempt in range(40):
        labels,k=nd.label(filled)
        if k==1:break
        ids=np.argsort(np.bincount(labels.ravel())[1:])[::-1]+1
        core=labels==ids[0]
        border=np.argwhere(core^nd.binary_erosion(core))
        near=cKDTree(border)
        for idx in ids[1:]:
            pts=np.argwhere(labels==idx)
            dist,ind=near.query(pts)
            j=dist.argmin()
            y=border[ind[j]];x=pts[j]
            if dist[j]>25: raise ValueError((code,dist[j]))
            coords=np.linspace(x,y,int(dist[j]*3+4)).round().astype(int)
            for off in np.ndindex(5,5,5):
                v=np.array(off)-2
                if v@v<=5:filled[tuple((coords+v).T)]=True
    field=nd.gaussian_filter(nd.binary_fill_holes(filled).astype('f'),.87)
    if code in ["O1","H1","X8"]:
        # Keep intersections away from lattice corners to avoid sliver triangles.
        field=np.where(field<.43,np.minimum(field,.406),np.maximum(field,.454))
    v,f,_,_=marching_cubes(field,.43,allow_degenerate=False)
    mesh=trimesh.Trimesh(v-center,f,process=False)
    if mesh.volume<0:mesh.invert()
    mesh=max(mesh.split(only_watertight=False),key=lambda t:t.volume) if mesh.body_count>1 else mesh
    assert mesh.is_volume,(code,mesh.euler_number)
    mesh=mesh.simplify_quadric_decimation(face_count=6080 if code=="O1" else 5600)
    solid=mf.Manifold(mf.Mesh(np.array(mesh.vertices,dtype='f'),np.array(mesh.faces,dtype='I')))
    assert solid.volume()>0,(code,solid.status())
    # Split down the centre for a pair of flat mating surfaces.
    for cut in [.037,.29,-.57,.88,1.28,-1.83,2.44,-3.9,4.44,5.3,-6.2,7.61,-8.39,9.27,10.42,12.9]:
        halves=solid.split_by_plane((1,0,0),cut)
        def usable(p):
            if len(p.decompose())!=1:return False
            m=p.to_mesh()
            t=trimesh.Trimesh(m.vert_properties[:,:3],m.tri_verts,process=False)
            return t.is_volume and t.area_faces.min()>(.0000038 if code in ["X8","H1","X6","DF"] else .00005)
        if all(usable(p) for p in halves):break
    else:
        print('single',code,flush=True)
        halves=[solid];cut=0
    out=bytearray()
    for h in halves:
        m=h.to_mesh()
        vs=np.array(m.vert_properties[:,:3],dtype='<f4')
        vs[:,0]-=cut
        vs[np.abs(vs[:,0])<1e-6,0]=0
        fs=np.array(m.tri_verts,dtype='<u2')
        t=trimesh.Trimesh(vs,fs,process=False)
        assert t.is_volume and t.area_faces.min()>1e-7,(code,t.area_faces.min(),t.is_volume)
        rgb=palette[tree.query(t.triangles_center)[1]]
        rgb[np.all(vs[fs,0]==0,axis=1)]=0xa4afba
        out+=struct.pack('<HH',len(vs),len(fs))+vs.tobytes()+fs.tobytes()+rgb.astype('<u4').tobytes()
    pathlib.Path('models16',code+'.bin').write_bytes(out)
    print(code,len(out),flush=True)
for code in sys.argv[1:] or json.loads(node('console.log(JSON.stringify(A.catalog.map(c=>c[0])))')):
    try:bake(code)
    except Exception as e:print('FAIL',code,repr(e),flush=True)
