// Triangles to pixels: nearest triangle and its weights for every pixel. Used by clay.py.
#include <math.h>
void raster(const float *p,const int *t,int nt,int W,int H,float *z,int *id,float *b){
  for(int i=0;i<W*H;i++){z[i]=1e30f;id[i]=-1;}
  for(int k=0;k<nt;k++){
    const float *A=p+3*t[3*k],*B=p+3*t[3*k+1],*C=p+3*t[3*k+2];
    float d=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(fabsf(d)<1e-12f)continue;float q=1/d;
    float lx=fminf(A[0],fminf(B[0],C[0])),hx=fmaxf(A[0],fmaxf(B[0],C[0])),ly=fminf(A[1],fminf(B[1],C[1])),hy=fmaxf(A[1],fmaxf(B[1],C[1]));
    int x0=(int)ceilf(lx-.5f),x1=(int)floorf(hx-.5f),y0=(int)ceilf(ly-.5f),y1=(int)floorf(hy-.5f);
    if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=H)y1=H-1;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float px=x+.5f-A[0],py=y+.5f-A[1];
      float u=(px*(C[1]-A[1])-(C[0]-A[0])*py)*q,v=((B[0]-A[0])*py-px*(B[1]-A[1]))*q;
      if(u<-1e-5f||v<-1e-5f||u+v>1.00001f)continue;
      float w=A[2]+u*(B[2]-A[2])+v*(C[2]-A[2]);int i=y*W+x;
      if(w<z[i]){z[i]=w;id[i]=k;b[2*i]=u;b[2*i+1]=v;}
    }
  }
}
