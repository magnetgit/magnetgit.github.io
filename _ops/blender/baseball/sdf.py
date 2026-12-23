import numpy as np
from skimage import measure
def V(*a): return np.array(a,float)
def cone(P,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);ba=b-a;t=np.clip(((P-a)@ba)/(ba@ba),0,1)
    return np.linalg.norm(P-a-t[...,None]*ba,axis=-1)-(ra+(rb-ra)*t)
def ell(P,c,r,R=None):
    q=P-np.array(c,float)
    if R is not None: q=q@R
    r=np.array(r,float);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1)
    return k0*(k0-1)/np.maximum(k1,1e-9)
def box(P,c,h,rd,R=None):
    q=P-np.array(c,float)
    if R is not None:q=q@R
    q=np.abs(q)-(np.array(h,float)-rd)
    return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-rd
def su(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k)
def si(a,b,k): return -su(-a,-b,k)
def rot(ax,deg):
    t=np.radians(deg);c,s=np.cos(t),np.sin(t)
    return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def mesh(f,lo,hi,h):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);d=f(G)
    v,fc,n,_=measure.marching_cubes(d,0,spacing=(h,h,h));return v+np.array(lo),fc

def vol(v,f):
    v=np.asarray(v,float);f=np.asarray(f);c=v.mean(0);a,b,d=v[f[:,0]]-c,v[f[:,1]]-c,v[f[:,2]]-c;return (np.cross(a,b)*d).sum()
def mnor(v,f):
    v=np.asarray(v,float);f=np.asarray(f);return np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]).sum(0)
