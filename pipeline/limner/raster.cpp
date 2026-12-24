// Smallest possible depth-buffer renderer for ink.py. Build: clang++ -O3 -shared -fPIC -o raster.dylib raster.cpp
#include <cmath>
#include <algorithm>
extern "C" void raster(const float*p,const int*tri,int nt,int w,int h,float*depth,int*id,float*bary){
  for(int t=0;t<nt;t++){
    const float*a=p+3*tri[3*t],*b=p+3*tri[3*t+1],*c=p+3*tri[3*t+2];
    float area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(std::fabs(area)<1e-9f)continue;
    int x0=std::max(0,(int)std::floor(std::min({a[0],b[0],c[0]}))),x1=std::min(w-1,(int)std::ceil(std::max({a[0],b[0],c[0]})));
    int y0=std::max(0,(int)std::floor(std::min({a[1],b[1],c[1]}))),y1=std::min(h-1,(int)std::ceil(std::max({a[1],b[1],c[1]})));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float X=x+.5f,Y=y+.5f;
      float u=((b[0]-X)*(c[1]-Y)-(b[1]-Y)*(c[0]-X))/area,v=((c[0]-X)*(a[1]-Y)-(c[1]-Y)*(a[0]-X))/area,q=1-u-v;
      if(u<-1e-5f||v<-1e-5f||q<-1e-5f)continue;
      float z=u*a[2]+v*b[2]+q*c[2];int i=y*w+x;
      if(z<depth[i]){depth[i]=z;id[i]=t;bary[2*i]=u;bary[2*i+1]=v;}
    }
  }
}
