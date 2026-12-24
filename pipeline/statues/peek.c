// A quick picture of a mesh: depth buffer, smooth shading, colours on the corners.
// cc -O3 -ffast-math -shared -fPIC peek.c -o peek.dylib     (peek.py builds it when needed)
#include <math.h>
#include <stdlib.h>
#define MIN(a,b) ((a)<(b)?(a):(b))
#define MAX(a,b) ((a)>(b)?(a):(b))
// v: x y depth of each corner in pixels and metres; a: values carried by each corner (k of them)
void raster(const float*v,const int*f,int nf,const float*a,int k,int W,int H,float*z,float*out,int*tri){
  for(int t=0;t<nf;t++){
    const float*p=v+3*f[3*t],*q=v+3*f[3*t+1],*r=v+3*f[3*t+2];
    float area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(fabsf(area)<1e-9f)continue;
    int x0=MAX(0,(int)floorf(MIN(p[0],MIN(q[0],r[0])))),x1=MIN(W-1,(int)ceilf(MAX(p[0],MAX(q[0],r[0]))));
    int y0=MAX(0,(int)floorf(MIN(p[1],MIN(q[1],r[1])))),y1=MIN(H-1,(int)ceilf(MAX(p[1],MAX(q[1],r[1]))));
    float ia=1.f/area;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float X=x+.5f,Y=y+.5f,b=((X-p[0])*(r[1]-p[1])-(Y-p[1])*(r[0]-p[0]))*ia,c=((q[0]-p[0])*(Y-p[1])-(q[1]-p[1])*(X-p[0]))*ia,w=1.f-b-c;
      if(b<-1e-5f||c<-1e-5f||w<-1e-5f)continue;
      float d=w*p[2]+b*q[2]+c*r[2];int i=y*W+x;if(d<=z[i])continue;z[i]=d;if(tri)tri[i]=t;
      if(out)for(int j=0;j<k;j++)out[i*k+j]=w*a[f[3*t]*k+j]+b*a[f[3*t+1]*k+j]+c*a[f[3*t+2]*k+j];
    }
  }
}
