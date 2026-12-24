// Stone from a field of distances: the hollows nobody can reach are filled, then the skin is drawn (surface nets, S. F. Gibson,
// Constrained Elastic Surface Nets, MERL TR99-24, 1999: written anew here). Built by round.py with clang++.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>
typedef float F;typedef int32_t I;
static std::vector<F> V;static std::vector<I> T;
extern "C"{
// d: negative inside, row by row (x fastest). Cells above nought that the outer air does not reach become stone.
void fill(F*d,I nx,I ny,I nz,F value){
  long N=(long)nx*ny*nz,sx=1,sy=nx,sz=(long)nx*ny;std::vector<uint8_t> air(N,0);std::vector<long> q;q.reserve(1<<20);
  auto push=[&](long i){if(!air[i]&&d[i]>0){air[i]=1;q.push_back(i);}};
  for(I z=0;z<nz;z++)for(I y=0;y<ny;y++)for(I x=0;x<nx;x++)if(!x||!y||!z||x==nx-1||y==ny-1||z==nz-1)push(((long)z*ny+y)*nx+x);
  while(!q.empty()){long i=q.back();q.pop_back();I x=i%nx,y=(i/nx)%ny,z=i/sz;if(x)push(i-sx);if(x<nx-1)push(i+sx);if(y)push(i-sy);if(y<ny-1)push(i+sy);if(z)push(i-sz);if(z<nz-1)push(i+sz);}
  for(long i=0;i<N;i++)if(!air[i]&&d[i]>0)d[i]=value;
}
long nets(const F*d,const F*o,F h,I nx,I ny,I nz){
  V.clear();T.clear();long L=(long)nx*ny;std::vector<I> a(L,-1),b(L,-1);
  static const int E[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
  auto quad=[&](I p,I q,I r,I s,bool turn){
    if(p<0||q<0||r<0||s<0)return;if(turn)std::swap(q,s);
    auto dist=[&](I i,I j){F x=V[3*i]-V[3*j],y=V[3*i+1]-V[3*j+1],z=V[3*i+2]-V[3*j+2];return x*x+y*y+z*z;};
    if(dist(p,r)<dist(q,s)){T.insert(T.end(),{p,q,r,p,r,s});}else{T.insert(T.end(),{p,q,s,q,r,s});}};
  for(I z=0;z<nz-1;z++){
    std::fill(b.begin(),b.end(),-1);const F*D=d+(long)z*L;
    for(I y=0;y<ny-1;y++)for(I x=0;x<nx-1;x++){
      const F*c0=D+(long)y*nx+x;F c[8]={c0[0],c0[1],c0[nx],c0[nx+1],c0[L],c0[L+1],c0[L+nx],c0[L+nx+1]};int m=0;for(int k=0;k<8;k++)m|=(c[k]<0)<<k;if(!m||m==255)continue;
      F s[3]={0,0,0};int n=0;for(auto&e:E){int p=e[0],q=e[1];if((m>>p&1)==(m>>q&1))continue;F t=c[p]/(c[p]-c[q]);for(int k=0;k<3;k++){F u=p>>k&1,w=q>>k&1;s[k]+=u+(w-u)*t;}n++;}
      b[(long)y*nx+x]=(I)(V.size()/3);V.push_back(o[0]+(x+s[0]/n)*h);V.push_back(o[1]+(y+s[1]/n)*h);V.push_back(o[2]+(z+s[2]/n)*h);}
    for(I y=1;y<ny-1;y++)for(I x=1;x<nx-1;x++){
      long i=(long)y*nx+x;F c=D[i];bool in=c<0;
      if(in!=(D[i+1]<0))quad(a[i-nx],a[i],b[i],b[i-nx],!in);
      if(in!=(D[i+nx]<0))quad(a[i-1],b[i-1],b[i],a[i],!in);
      if(in!=(D[i+L]<0))quad(b[i-nx-1],b[i-nx],b[i],b[i-1],!in);}
    a.swap(b);}
  return (long)(V.size()/3);
}
long faces(){return (long)(T.size()/3);}
void take(F*v,I*t){std::copy(V.begin(),V.end(),v);std::copy(T.begin(),T.end(),t);V.clear();T.clear();V.shrink_to_fit();T.shrink_to_fit();}
}
