"""Piezas de los 19 estudios a partir de las superficies exactas de aero.js.

Uso: python build_modules.py [CODIGO ...]
Cada superficie cerrada es un sólido y todas se unen. Hasta la versión 23 las
piezas salían de una malla de vóxeles, con facetas visibles.
"""
import struct,subprocess,numpy as np,manifold3d as mf,trimesh,pathlib
from scipy.spatial import cKDTree
M=mf.Manifold
SUP=None
def solido(s):
 g=np.array(s['filas'])[:,:-1]
 if s['toro']:g=g[:-1]
 r,m=g.shape[:2];v=list(g.reshape(-1,3));t=[]
 for i in range(r if s['toro'] else r-1):
  for j in range(m):
   a,b,c,d=i*m+j,(i+1)%r*m+j,(i+1)%r*m+(j+1)%m,i*m+(j+1)%m
   t+=[(a,b,c),(a,c,d)]
 if not s['toro']:
  for i,paso in ((0,1),(r-1,-1)):
   v.append(g[i].mean(0))
   t+=[(len(v)-1,i*m+j,i*m+(j+1)%m)[::paso] for j in range(m)]
 u,inv=np.unique(np.array(v).round(4),axis=0,return_inverse=True)
 t=inv.reshape(-1)[np.array(t)]
 t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
 q=u[t]
 if np.einsum('ij,ij->',q[:,0],np.cross(q[:,1],q[:,2]))<0:t=t[:,::-1]
 a=M(mf.Mesh(u.astype('f'),t.astype('I')))
 assert a.volume()>0,a.status()
 return a
def barra(p,q,r):
 d=np.array(q)-p;l=np.linalg.norm(d)
 giro=[0,np.degrees(np.arccos(d[2]/l)),np.degrees(np.arctan2(d[1],d[0]))]
 return M.cylinder(l,r,r,20).rotate(giro).translate(list(map(float,p)))
def load(c):
 global SUP
 if SUP is None:SUP=json.loads(subprocess.check_output(['node',str(pathlib.Path(__file__).parent/'tools/superficies.cjs')]))
 a=M.batch_boolean([solido(s) for s in SUP[c]],mf.OpType.Add)
 if c=='DF':
  # Estátor de tres brazos: une el buje del ventilador con su conducto.
  for x in (-64,64):
   for g in np.radians([90,210,330]):a+=barra([x,0,1],[x+40*np.cos(g),40*np.sin(g),1],1.3)
 # Une las plumas y el rotor de cola que quedan separados del cuerpo.
 while len(l:=sorted(a.decompose(),key=lambda s:-s.volume()))>1:
  v=[np.array(s.to_mesh().vert_properties[:,:3],float) for s in l[:2]]
  d,i=cKDTree(v[0]).query(v[1]);j=d.argmin()
  p,q=v[0][i[j]],v[1][j];e=(q-p)/max(d[j],1e-6)*1.5
  assert d[j]<12,(c,d[j])
  a+=barra(p-e,q+e,1.3)
 return a.scale([ESCALA[c]]*3)
# Inert multipart visual studies. No mechanical fits or electrical connections.
import json,sys
ESCALA={c:v[3] for c,v in json.load(open("display_origins.json")).items()}
def block(x,y,z,w,d,h):
 return M.cube([w,d,h]).translate([x-w/2,y-d/2,z])
def center(a):
 box=np.array(a.bounding_box());return (box[:3]+box[3:])/2
def sl(a,axis,d):
 n=[0.,0.,0.];n[axis]=1.
 return a.split_by_plane(n,d)
def pieces(a):
 return sorted(a.decompose(),key=lambda s:tuple(center(s)))
def build(code):
 a=load(code)
 parts=[]
 def add(label,g,m,vec,shade):
  assert m.volume()>0 and len(m.decompose())==1,(label,m.status(),m.volume(),len(m.decompose()))
  if label.startswith('Rotor fijo'):label='Rotor fijo '+str(1+len(parts))
  parts.append((label,g,m,vec,shade))
 def group(label,g,mesh,shade):
  for i,s in enumerate(pieces(mesh)):
   pt=center(s);vec=pt/max(np.linalg.norm(pt),1)
   if g=='Propulsión':vec[2]+=.72
   add(label.rstrip('.') if label.endswith('.') and len(pieces(mesh))==1 else label+' '+str(i+1),g,s,vec.tolist(),shade)
 white='#e2e9f3';silver='#97a9bd';dark='#253b57';red='#d51938';green='#158176';gold='#e89136'
 # Separate ornamental rotor groups where the source actually has them.
 if code in ['TS','TR','TW','AF','D18']:
  a,r=sl(a,1,{'TS':-47,'TR':-32,'TW':-40,'AF':-72,'D18':-40}[code]+.183)
  for i,m in enumerate(pieces(r)):
   if abs(center(m)[0])<18 and code!='AF':a+=m
   else:group("Rotor fijo "+str(i+1)+'.',"Propulsión",m,dark)
 if code in ['CX','H1','TA']:
  r,a=sl(a,2,{'CX':34,'H1':34,'TA':32}[code]+.17)
  if code=='CX':
   top,r=sl(r,2,50.57)
   group("Corona superior fija","Propulsión",top,dark)
  group("Corona fija","Propulsión",r,dark)
 if code in ('X4','X6','X8','Y3'):
  # Retain the centre while separating the projecting arms outside it.
  top,a=sl(a,2,13.3)
  for i,m in enumerate(pieces(top)):
   if np.linalg.norm(center(m)[:2])<35:a+=m
   else:group('Rotor fijo '+str(i+1)+'.','Propulsión',m,dark)
  a,rest=a.split(M.cylinder(200,64,64,64).translate([0,0,-100]))
  for t in pieces(a):
   if t.volume()<50:a-=t;rest+=t
  for t in pieces(rest):
   if t.volume()<50:
    rest-=t
    for j,(l,g,m,v,col) in enumerate(parts):
     if len((m+t).decompose())==1:
      parts[j]=(l,g,m+t,v,col);break
    else:raise RuntimeError("fragment")
  group('Brazo','Estructura',rest,white)
 elif code in ('H1','CX','TA','AE'):
  tail,a=sl(a,1,{'H1':69,'CX':69,'TA':48,'AE':72}[code]+.34)
  group('Conjunto trasero','Estructura',tail,white)
 else:
  half={'O1':48.5,'TS':30,'L19':20,'D18':33,'DF':32,'AV':22,'OR':23}.get(code,21)
  right,a=sl(a,0,half+.143)
  a,left=sl(a,0,-half-.143)
  for side,w in [('izq.',left),('der.',right)]:
   if code=='TS':
    upper,w=sl(w,2,28.1)
    w,lower=sl(w,2,-11.2)
    group('Deriva alta '+side,'Estructura',upper,silver)
    group('Deriva baja '+side,'Estructura',lower,silver)
   label={'O1':'Arco','DF':'Aro','OR':'Ala articulada'}.get(code,'Ala')
   group(label+' '+side,'Estructura',w,white)
 if code=='O1':
  tail,a=sl(a,1,86.21)
  group('Remate posterior','Propulsión',tail,dark)
 if code in ['L19','AF','VTOL','TR','TW']:
  tail,a=sl(a,1,39.71)
  group('Cola','Estructura',tail,white)
 # Solid relief inserts for the removable graphic cutaway.
 y=-36 if code in ('CX','H1') else -3
 opening=block(0,y,-5.4,14.6,50.4,105)
 lid,a=a.split(opening)
 cover,discard=sl(lid,2,5.13)
 cover=cover^block(0,y,5.13,13.8,49.6,100)
 # El hueco puede rozar un pilón y dejar una esquirla suelta. Se descarta.
 trozos=sorted(cover.decompose(),key=lambda t:-t.volume())
 cover=trozos[0]
 assert sum(t.volume() for t in trozos[1:])<10,code
 cuerpos=sorted(a.decompose(),key=lambda t:-t.volume())
 assert sum(t.volume() for t in cuerpos[1:])<1,(code,[t.volume() for t in cuerpos])
 a=cuerpos[0]
 add('Chasis central','Estructura',a,[0,0,-.5],white)
 add('Cubierta superior','Cubierta',cover,[0,0,2.35],silver)
 add('Bandeja interior','Interior',block(0,y,-5.4,13.6,49,2),[0,0,.31],dark)
 z=-3.4
 bat=block(0,y-14,z,11.6,17,5.6)
 for yi in [-18,-10]:bat+=block(0,y+yi,z+5,11.6,2.2,1.6)
 add('Batería · volumen','Electrónica',bat,[0,-.6,1.1],silver)
 pcb=block(0,y+2,z,12,12,2)+block(0,y+2,z+1,6,6,3.3)
 for x in [-4.8,4.8]:pcb+=block(x,y+2,z+1,1.6,9,2.2)
 add('Controladora · volumen','Electrónica',pcb,[0,0,1.3],green)
 esc=block(0,y+16,z,11.8,12,2.5)
 for j in [-4,0,4]:esc+=block(j,y+16,z+2,2,10,2.3)
 add('Regulador · volumen','Electrónica',esc,[0,.65,1.55],gold)
 # Standalone inert samples are separate from the external geometry.
 motor=M.cylinder(3,7,7,28)+M.cylinder(8,5.7,5.7,28)+M.cylinder(10,3,3,28)
 for ang in range(0,360,30):
  motor+=block(5.8,0,3,1.3,1.4,4.7).rotate([0,0,ang])
 add('Motor · muestra sólida','Muestrario',motor,[0,0,0],gold)
 ring=M.cylinder(2,16,16,52)+M.cylinder(5,4,3,32)
 for ang in range(0,360,45):
  blade=block(8,0,1,12,2.4,2.6).rotate([0,0,15]).translate([0,-2,0])
  ring+=blade.rotate([0,0,ang])
 add('Ventilador · relieve fijo','Muestrario',ring.translate([0,0,10]),[0,0,.8],red)
 meta=[];out=bytearray()
 for i,(label,g,p,vec,color) in enumerate(parts):
  mesh=p.simplify(.03).to_mesh()
  v=np.array(mesh.vert_properties[:,:3],'<f4')
  f=np.array(mesh.tri_verts,'<u2')
  t=trimesh.Trimesh(v,f,process=False)
  assert t.is_volume and t.body_count==1,(label,'mesh',t.is_volume,t.body_count)
  if t.area_faces.min()<.000005 or p.volume()<35:print(code,label,'quality',t.area_faces.min(),round(p.volume()),flush=True)
  if g!='Muestrario':
   for L,G,P,_,_ in parts[:i]:
    if G!='Muestrario': assert (p^P).volume()<.01,(label,L,'cross')
  meta.append([label,g,vec,color,len(v),len(f)])
  out+=v.tobytes()+f.tobytes()
 header=json.dumps(meta,separators=(',',':')).encode()
 pathlib.Path('modules17',code+'.bin').write_bytes(struct.pack('<I',len(header))+header+out)
 print(code,len(parts),[i[0] for i in meta[:-8]],flush=True)
for code in sys.argv[1:] or sorted(json.load(open("display_origins.json"))):
 try:build(code)
 except AssertionError as e: print('FAIL',code,e.args)
