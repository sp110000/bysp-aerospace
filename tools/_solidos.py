"""Sólidos a partir de las superficies cerradas de aero.js."""
import numpy as np, manifold3d as mf

M = mf.Manifold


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
