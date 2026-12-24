// The heavy sums for the relief workshop: seeing a mesh from the front (with what lies behind it),
// the distance field of a body, cloth that hangs on it, and small meshes from thick slabs.
// Built by native.py with clang++; called from Python through ctypes.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdlib>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <functional>
#include <queue>
#include <thread>
#include <unordered_map>
#include <vector>
using std::vector;typedef float F;typedef int32_t I;
static int threads(){static int n=std::max(1,getenv("RELIEFS_THREADS")?atoi(getenv("RELIEFS_THREADS")):1);return n;}
template<class Fn>static void parallel(long n,long grain,Fn fn){
  if(n<=grain){fn(0,n);return;}
  std::atomic<long> at(0);auto run=[&]{for(long a;(a=at.fetch_add(grain))<n;)fn(a,std::min(n,a+grain));};
  vector<std::thread> t;int k=std::min<long>(threads(),(n+grain-1)/grain);for(int i=1;i<k;i++)t.emplace_back(run);run();for(auto&x:t)x.join();
}
// Helpers that join in when they have a core; nobody waits for one that is asleep.
struct Crew{
  vector<std::thread> t;std::atomic<uint32_t> st{0};std::atomic<long> at{0};std::atomic<bool> quit{false};long n=0,grain=1;std::function<void(long,long)> fn;
  void work(){for(long a;(a=at.fetch_add(grain))<n;)fn(a,std::min(n,a+grain));}
  Crew(int k){for(int i=1;i<k;i++)t.emplace_back([this]{int idle=0;while(!quit){uint32_t s=st.load();if(!(s&1)||at.load()>=n){if(++idle>3000)std::this_thread::sleep_for(std::chrono::microseconds(40));else if(idle>300)std::this_thread::yield();continue;}
    if(!st.compare_exchange_weak(s,s+2))continue;idle=0;work();st.fetch_sub(2);}});}
  ~Crew(){quit=true;for(auto&x:t)x.join();}
  template<class Fn>void go(long m,long g,Fn f){if(m<=g||t.empty()){f(0,m);return;}fn=f;n=m;grain=g;at=0;st.store(1);work();st.fetch_and(~1u);while(st.load())std::this_thread::yield();}
};
struct V3{F x,y,z;V3 operator+(V3 b)const{return{x+b.x,y+b.y,z+b.z};}V3 operator-(V3 b)const{return{x-b.x,y-b.y,z-b.z};}V3 operator*(F s)const{return{x*s,y*s,z*s};}};
static inline F dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V3 cross(V3 a,V3 b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline F len(V3 a){return std::sqrt(dot(a,a));}
extern "C"{
// --- seen from the front ----------------------------------------------------------------------
// v: x,y in pixels (row 0 at the top), z towards the eye. cull>0 keeps faces turned to the eye, 0 keeps all.
// ceil: where given, only what lies more than gap below it counts: the layer behind.
void raster(const F*v,const I*f,long nf,I W,I H,I cull,const F*ceil,F gap,F*z,I*id,F*b1,F*b2){
  const int S=16;const I band=(H+S-1)/S;vector<vector<I>> bins(band);
  for(long t=0;t<nf;t++){const F*a=v+3*f[3*t],*b=v+3*f[3*t+1],*c=v+3*f[3*t+2];F lo=std::min({a[1],b[1],c[1]}),hi=std::max({a[1],b[1],c[1]});
    if(!(hi>=0)||!(lo<H))continue;for(I k=std::max(0,(I)std::floor(lo)/S);k<=std::min(band-1,(I)std::ceil(hi)/S);k++)bins[k].push_back((I)t);}
  parallel(band,1,[&](long k0,long k1){for(long k=k0;k<k1;k++){I r0=(I)k*S,r1=std::min(H,r0+S);
    for(I t:bins[k]){const F*a=v+3*f[3*t],*b=v+3*f[3*t+1],*c=v+3*f[3*t+2];
      F area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(area==0)continue;
      if(cull>0&&area>0)continue;   // rows run down, so faces turned to the eye have negative area here
      F ia=1/area;I y0=std::max(r0,(I)std::ceil(std::min({a[1],b[1],c[1]}))),y1=std::min(r1-1,(I)std::floor(std::max({a[1],b[1],c[1]})));
      I x0=std::max(0,(I)std::ceil(std::min({a[0],b[0],c[0]}))),x1=std::min(W-1,(I)std::floor(std::max({a[0],b[0],c[0]})));
      for(I y=y0;y<=y1;y++)for(I x=x0;x<=x1;x++){
        F w1=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))*ia,w2=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))*ia;
        if(w1<-1e-5f||w2<-1e-5f||w1+w2>1.00001f)continue;F q=a[2]+(b[2]-a[2])*w1+(c[2]-a[2])*w2;long i=(long)y*W+x;
        if(ceil&&!(q<ceil[i]-gap))continue;if(q>z[i]){z[i]=q;id[i]=t;b1[i]=w1;b2[i]=w2;}}
    }}});
}
// --- the distance field of a closed body --------------------------------------------------------
static F tri_dist(V3 p,V3 a,V3 b,V3 c){
  V3 ab=b-a,ac=c-a,ap=p-a;F d1=dot(ab,ap),d2=dot(ac,ap);if(d1<=0&&d2<=0)return len(ap);
  V3 bp=p-b;F d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return len(bp);
  F vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return len(p-(a+ab*(d1/(d1-d3))));
  V3 cp=p-c;F d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return len(cp);
  F vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return len(p-(a+ac*(d2/(d2-d6))));
  F va=d3*d6-d5*d4;if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0)return len(p-(b+(c-b)*((d4-d3)/((d4-d3)+(d5-d6)))));
  F dn=1/(va+vb+vc);return len(p-(a+ab*(vb*dn)+ac*(vc*dn)));
}
static void distances(const F*v,const I*f,long nf,const F*o,F h,I nx,I ny,I nz,I band,F*out){
  F far=band*h;long N=(long)nx*ny*nz;parallel(N,1<<18,[&](long a,long b){std::fill(out+a,out+b,far);});
  // Slabs of z are worked by one thread each.
  parallel(nz,4,[&](long z0,long z1){for(long t=0;t<nf;t++){const F*A=v+3*f[3*t],*B=v+3*f[3*t+1],*C=v+3*f[3*t+2];
    F lz=std::min({A[2],B[2],C[2]})-far,hz=std::max({A[2],B[2],C[2]})+far;I k0=std::max((I)z0,(I)std::ceil((lz-o[2])/h)),k1=std::min((I)z1-1,(I)std::floor((hz-o[2])/h));if(k0>k1)continue;
    F lx=std::min({A[0],B[0],C[0]})-far,hx=std::max({A[0],B[0],C[0]})+far,ly=std::min({A[1],B[1],C[1]})-far,hy=std::max({A[1],B[1],C[1]})+far;
    I i0=std::max(0,(I)std::ceil((lx-o[0])/h)),i1=std::min(nx-1,(I)std::floor((hx-o[0])/h)),j0=std::max(0,(I)std::ceil((ly-o[1])/h)),j1=std::min(ny-1,(I)std::floor((hy-o[1])/h));
    V3 a{A[0],A[1],A[2]},b{B[0],B[1],B[2]},c{C[0],C[1],C[2]};
    for(I k=k0;k<=k1;k++)for(I j=j0;j<=j1;j++)for(I i=i0;i<=i1;i++){long q=((long)k*ny+j)*nx+i;V3 p{o[0]+i*h,o[1]+j*h,o[2]+k*h};F d=tri_dist(p,a,b,c);if(d<out[q])out[q]=d;}
  }});
}
void sheet_field(const F*v,const I*f,long nf,const F*o,F h,I nx,I ny,I nz,I band,F*out){distances(v,f,nf,o,h,nx,ny,nz,band,out);}
void body_field(const F*v,const I*f,long nf,const F*o,F h,I nx,I ny,I nz,I band,F*out){
  distances(v,f,nf,o,h,nx,ny,nz,band,out);
  // Inside is where a line along x has crossed more skins inwards than outwards. A hair's offset keeps it off the corners.
  vector<vector<std::pair<F,I>>> hit((size_t)ny*nz);const F ey=h*.00137f,ez=h*.00211f;
  for(long t=0;t<nf;t++){const F*A=v+3*f[3*t],*B=v+3*f[3*t+1],*C=v+3*f[3*t+2];F ar=(B[1]-A[1])*(C[2]-A[2])-(B[2]-A[2])*(C[1]-A[1]);if(ar==0)continue;F ia=1/ar;
    I j0=std::max(0,(I)std::ceil((std::min({A[1],B[1],C[1]})-o[1]-ey)/h)),j1=std::min(ny-1,(I)std::floor((std::max({A[1],B[1],C[1]})-o[1]-ey)/h)),k0=std::max(0,(I)std::ceil((std::min({A[2],B[2],C[2]})-o[2]-ez)/h)),k1=std::min(nz-1,(I)std::floor((std::max({A[2],B[2],C[2]})-o[2]-ez)/h));
    for(I k=k0;k<=k1;k++)for(I j=j0;j<=j1;j++){F y=o[1]+j*h+ey,z=o[2]+k*h+ez;F w1=((y-A[1])*(C[2]-A[2])-(z-A[2])*(C[1]-A[1]))*ia,w2=((B[1]-A[1])*(z-A[2])-(B[2]-A[2])*(y-A[1]))*ia;
      if(w1<0||w2<0||w1+w2>=1)continue;hit[(size_t)k*ny+j].push_back({A[0]+(B[0]-A[0])*w1+(C[0]-A[0])*w2,ar>0?-1:1});}}
  parallel((long)ny*nz,256,[&](long a,long b){for(long q=a;q<b;q++){auto&L=hit[q];if(L.empty())continue;std::sort(L.begin(),L.end());int w=0;size_t e=0;
    for(I i=0;i<nx;i++){F x=o[0]+i*h;while(e<L.size()&&L[e].first<=x)w+=L[e++].second;if(w>0)out[q*nx+i]=-out[q*nx+i];}}});
}
// --- cloth --------------------------------------------------------------------------------------
// Threads are distances kept between points (in groups that share no point), pins hold still or are led.
struct Field{const F*d;F o[3],h;I n[3];
  F at(V3 p)const{F x=(p.x-o[0])/h,y=(p.y-o[1])/h,z=(p.z-o[2])/h;I i=(I)std::floor(x),j=(I)std::floor(y),k=(I)std::floor(z);if(i<0||j<0||k<0||i>=n[0]-1||j>=n[1]-1||k>=n[2]-1)return 1;x-=i;y-=j;z-=k;
    const F*q=d+((long)k*n[1]+j)*n[0]+i;long a=n[0],b=(long)n[0]*n[1];auto L=[](F u,F v,F t){return u+(v-u)*t;};
    return L(L(L(q[0],q[1],x),L(q[a],q[a+1],x),y),L(L(q[b],q[b+1],x),L(q[a+b],q[a+b+1],x),y),z);}
  V3 grad(V3 p)const{F e=h*.75f;V3 g{at({p.x+e,p.y,p.z})-at({p.x-e,p.y,p.z}),at({p.x,p.y+e,p.z})-at({p.x,p.y-e,p.z}),at({p.x,p.y,p.z+e})-at({p.x,p.y,p.z-e})};F l=len(g);return l>1e-9f?g*(1/l):V3{0,0,0};}
};
// p: points (also returned). inv: 0 for a pin. tether: index of the pin a point hangs from (-1: none) and its longest reach.
// wind: a steady acceleration per point (gravity included). skin: thickness kept off the body. friction 0..1.
void cloth(F*p,const F*inv,const F*lead,long n,const I*pair,const F*rest,const F*give,const long*group,I groups,const I*tether,const F*reach,
           const F*force,const F*field,const F*origin,F h,const I*dims,F skin,F friction,F floor,I steps,F dt,I passes,F drag,F selfd,I selfevery,const F*memory){
  Field S{field,{origin[0],origin[1],origin[2]},h,{dims[0],dims[1],dims[2]}};vector<V3> x(n),o(n),v(n,{0,0,0}),st(n);for(long i=0;i<n;i++)st[i]=x[i]={p[3*i],p[3*i+1],p[3*i+2]};
  Crew crew(std::min(threads(),3));vector<F> lam(group[groups]);
  vector<vector<I>> near;   // for keeping folds from passing through each other
  for(I s=0;s<steps;s++){
    F lead_t=std::min(1.f,(s+1)/(F)std::max(1,(int)(steps*.6f)));lead_t=lead_t*lead_t*(3-2*lead_t);
    crew.go(n,2048,[&](long a,long b){for(long i=a;i<b;i++){o[i]=x[i];if(inv[i]==0){V3 e{lead[3*i],lead[3*i+1],lead[3*i+2]};x[i]=st[i]+(e-st[i])*lead_t;}
      else{v[i]=v[i]*drag+V3{force[3*i],force[3*i+1],force[3*i+2]}*dt;F q=len(v[i]);if(q>3)v[i]=v[i]*(3/q);x[i]=x[i]+v[i]*dt;if(memory)x[i]=x[i]+(st[i]-x[i])*memory[i];}}});
    if(selfd>0&&s%selfevery==0){
      F c=selfd*2.f;std::unordered_map<long long,vector<I>> cell;cell.reserve(n);auto key=[&](V3 q){return ((long long)std::floor(q.x/c)*73856093LL)^((long long)std::floor(q.y/c)*19349663LL)^((long long)std::floor(q.z/c)*83492791LL);};
      for(long i=0;i<n;i++)cell[key(x[i])].push_back((I)i);near.assign(n,{});
      crew.go(n,1024,[&](long a,long b){for(long i=a;i<b;i++){V3 q=x[i];for(int dx=-1;dx<=1;dx++)for(int dy=-1;dy<=1;dy++)for(int dz=-1;dz<=1;dz++){auto it=cell.find(key({q.x+dx*c,q.y+dy*c,q.z+dz*c}));if(it==cell.end())continue;
        for(I j:it->second)if(j!=(I)i&&len(x[j]-q)<selfd*1.8f&&len(st[j]-st[i])>selfd*1.2f&&near[i].size()<24)near[i].push_back(j);}}});
    }
    std::fill(lam.begin(),lam.end(),0.f);
    for(I it=0;it<passes;it++){
      for(I g=0;g<groups;g++)crew.go(group[g+1]-group[g],3072,[&](long a,long b){for(long k=group[g]+a;k<group[g]+b;k++){I i=pair[2*k],j=pair[2*k+1];F w=inv[i]+inv[j];if(w==0)continue;V3 d=x[j]-x[i];F l=len(d);if(l<1e-9f)continue;
        F C=l-rest[k];if(give[2*k+1]<0&&C<0)continue;   // slack thread
        F al=give[2*k]/(dt*dt),dl=(-C-al*lam[k])/(w+al);lam[k]+=dl;V3 m=d*(dl/l);x[i]=x[i]-m*inv[i];x[j]=x[j]+m*inv[j];}});
      if(!near.empty())crew.go(n,2048,[&](long a,long b){for(long i=a;i<b;i++)if(inv[i]>0)for(I j:near[i]){V3 d=x[i]-x[j];F l=len(d);if(l<selfd&&l>1e-7f)x[i]=x[i]+d*(.35f*(selfd-l)/l);}});
      crew.go(n,2048,[&](long a,long b){for(long i=a;i<b;i++){if(inv[i]==0)continue;
        if(tether[i]>=0){V3 d=x[i]-x[tether[i]];F l=len(d);if(l>reach[i])x[i]=x[i]-d*((l-reach[i])/l);}
        F q=S.at(x[i])-skin;if(q<0){V3 g=S.grad(x[i]);x[i]=x[i]-g*q;V3 m=x[i]-o[i];V3 tn=m-g*dot(m,g);F l=len(tn),mu=friction*-q*1.f;if(l>1e-9f)x[i]=x[i]-tn*std::min(1.f,(mu+friction*.0006f)/l);}
        if(x[i].y<floor){x[i].y=floor;x[i].x=o[i].x+(x[i].x-o[i].x)*.4f;x[i].z=o[i].z+(x[i].z-o[i].z)*.4f;}}});
    }
    crew.go(n,2048,[&](long a,long b){for(long i=a;i<b;i++)v[i]=(x[i]-o[i])*(1/dt);});
  }
  for(long i=0;i<n;i++){p[3*i]=x[i].x;p[3*i+1]=x[i].y;p[3*i+2]=x[i].z;}
}
// --- from depth to stone --------------------------------------------------------------------------
// The slab: every column of pixels is stone from the back up to low, and again from under to top where a head or an
// arm stands free (top<=under: nothing free). Off the slab low is below back. step: pixels between the sample points.
// px: metres a pixel. Returns a closed mesh, joined where stone meets air; positions in metres, y up.
struct Net{vector<F> v;vector<I> t;};static Net net;
static vector<F> qv;static vector<I> qt;
long stone(const F*low,const F*under,const F*top,I W,I H,I step,F px,F back,F dz){
  I nx=(W-1)/step+3,ny=(H-1)/step+3;F hi=back;for(long i=0;i<(long)W*H;i++)hi=std::max(hi,std::max(low[i],top[i]>under[i]?top[i]:low[i]));I nz=(I)std::ceil((hi-back)/dz)+4;F z0=back-dz*1.5f;
  auto solid=[&](long x,long y,F z)->bool{if(x<0||y<0||x>=W||y>=H)return false;long i=y*W+x;if(z<back)return false;if(low[i]>back&&z<=low[i])return true;return top[i]>under[i]&&z>=under[i]&&z<=top[i];};
  auto P=[&](I i){return (long)(i-1)*step;};   // sample -> pixel
  long N=(long)nx*ny*nz;vector<uint8_t> in(N);auto id=[&](I x,I y,I z){return ((long)z*ny+y)*nx+x;};
  parallel(nz,1,[&](long a,long b){for(long k=a;k<b;k++)for(I j=0;j<ny;j++)for(I i=0;i<nx;i++)in[id(i,j,k)]=solid(P(i),P(j),z0+k*dz);});
  vector<I> cell(N,-1);net.v.clear();net.t.clear();
  auto crossz=[&](I i,I j,I k)->F{long x=P(i),y=P(j),q=y*W+x;F a=z0+k*dz,b=a+dz;F c[4]={back,low[q],under[q],top[q]};for(int n=0;n<4;n++)if(c[n]>=a&&c[n]<=b)return (c[n]-a)/dz;return .5f;};
  auto crossx=[&](I i,I j,I k,I dx,I dy)->F{bool s=in[id(i,j,k)];F z=z0+k*dz;for(I n=1;n<=step;n++)if(solid(P(i)+dx*n,P(j)+dy*n,z)!=s)return (n-.5f)/step;return .5f;};
  for(I k=0;k+1<nz;k++)for(I j=0;j+1<ny;j++)for(I i=0;i+1<nx;i++){
    int m=0;for(int c=0;c<8;c++)m|=in[id(i+(c&1),j+(c>>1&1),k+(c>>2))]<<c;if(m==0||m==255)continue;F s[3]={0,0,0};int n=0;
    for(int c=0;c<8;c++)for(int a=0;a<3;a++){if(c>>a&1)continue;int d=c|1<<a;if((m>>c&1)==(m>>d&1))continue;I x=i+(c&1),y=j+(c>>1&1),z=k+(c>>2);F p[3]={(F)(c&1),(F)(c>>1&1),(F)(c>>2)};
      p[a]+=a==2?crossz(x,y,z):crossx(x,y,z,a==0,a==1);for(int q=0;q<3;q++)s[q]+=p[q];n++;}
    cell[id(i,j,k)]=(I)(net.v.size()/3);net.v.push_back((P(i)+s[0]/n*step)*px);net.v.push_back((H-1-(P(j)+s[1]/n*step))*px);net.v.push_back(z0+(k+s[2]/n)*dz);}
  auto quad=[&](I a,I b,I c,I d,bool f){if(a<0||b<0||c<0||d<0)return;if(f){net.t.insert(net.t.end(),{a,b,c,a,c,d});}else net.t.insert(net.t.end(),{a,c,b,a,d,c});};
  for(I k=0;k+1<nz;k++)for(I j=0;j+1<ny;j++)for(I i=0;i+1<nx;i++){bool s=in[id(i,j,k)];
    if(j&&k&&s!=(bool)in[id(i+1,j,k)])quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!s);
    if(i&&k&&s!=(bool)in[id(i,j+1,k)])quad(cell[id(i-1,j,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i-1,j,k)],s);
    if(i&&j&&s!=(bool)in[id(i,j,k+1)])quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!s);}
  return (long)net.v.size()/3;
}
long stone_faces(){return (long)net.t.size()/3;}
void stone_take(F*v,I*t){std::copy(net.v.begin(),net.v.end(),v);std::copy(net.t.begin(),net.t.end(),t);}
// --- fewer triangles: edges are drawn together where that costs the least shape (Garland and Heckbert 1997) ----
struct Q{double a[10];Q(){std::fill(a,a+10,0);}void add(const Q&o,double w=1){for(int i=0;i<10;i++)a[i]+=w*o.a[i];}
  double at(double x,double y,double z)const{return a[0]*x*x+2*a[1]*x*y+2*a[2]*x*z+2*a[3]*x+a[4]*y*y+2*a[5]*y*z+2*a[6]*y+a[7]*z*z+2*a[8]*z+a[9];}
  bool best(double*o)const{double A=a[4]*a[7]-a[5]*a[5],B=a[2]*a[5]-a[1]*a[7],C=a[1]*a[5]-a[2]*a[4],d=a[0]*A+a[1]*B+a[2]*C;if(std::fabs(d)<1e-14)return false;double E=a[0]*a[7]-a[2]*a[2],G=a[1]*a[2]-a[0]*a[5],J=a[0]*a[4]-a[1]*a[1];
    o[0]=-(A*a[3]+B*a[6]+C*a[8])/d;o[1]=-(B*a[3]+E*a[6]+G*a[8])/d;o[2]=-(C*a[3]+G*a[6]+J*a[8])/d;return true;}};
long simplify(F*v,long nv,I*t,long nt,long goal,double most,const F*care){
  struct P3{double x,y,z;};vector<P3> p(nv);for(long i=0;i<nv;i++)p[i]={v[3*i],v[3*i+1],v[3*i+2]};vector<Q> q(nv);vector<vector<I>> at(nv);vector<uint8_t> dead(nt,0),gone(nv,0);vector<I> ver(nv,0);
  auto nrm=[&](I a,I b,I c,double*n){double ux=p[b].x-p[a].x,uy=p[b].y-p[a].y,uz=p[b].z-p[a].z,wx=p[c].x-p[a].x,wy=p[c].y-p[a].y,wz=p[c].z-p[a].z;n[0]=uy*wz-uz*wy;n[1]=uz*wx-ux*wz;n[2]=ux*wy-uy*wx;double l=std::sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(l>0){n[0]/=l;n[1]/=l;n[2]/=l;}return l;};
  double mean=0;for(long i=0;i<nt;i++){double n[3];mean+=nrm(t[3*i],t[3*i+1],t[3*i+2],n);}mean/=std::max(1L,nt);
  for(long i=0;i<nt;i++){double n[3],l=nrm(t[3*i],t[3*i+1],t[3*i+2],n)/mean;P3&o=p[t[3*i]];double d=-(n[0]*o.x+n[1]*o.y+n[2]*o.z);Q k;double w[4]={n[0],n[1],n[2],d};int c=0;for(int a=0;a<4;a++)for(int b=a;b<4;b++)k.a[c++]=w[a]*w[b];for(int e=0;e<3;e++){I u=t[3*i+e];q[u].add(k,l*(care?care[u]:1));at[u].push_back((I)i);}}
  struct E{double c;I a,b,va,vb;P3 o;I tries;bool operator<(const E&e)const{return c>e.c;}};std::priority_queue<E> h;
  auto push=[&](I a,I b){Q s=q[a];s.add(q[b]);double o[3];P3 m{(p[a].x+p[b].x)/2,(p[a].y+p[b].y)/2,(p[a].z+p[b].z)/2};double L=std::pow(p[a].x-p[b].x,2)+std::pow(p[a].y-p[b].y,2)+std::pow(p[a].z-p[b].z,2);P3 z=m;double c=s.at(m.x,m.y,m.z);
    if(s.best(o)&&std::pow(o[0]-m.x,2)+std::pow(o[1]-m.y,2)+std::pow(o[2]-m.z,2)<L*1.0){double k=s.at(o[0],o[1],o[2]);if(k<c){c=k;z={o[0],o[1],o[2]};}}
    for(I e:{a,b}){double k=s.at(p[e].x,p[e].y,p[e].z);if(k<c){c=k;z=p[e];}}h.push({std::max(c,0.)+L*1e-7,a,b,ver[a],ver[b],z,0});};
  for(long i=0;i<nt;i++)for(int e=0;e<3;e++){I a=t[3*i+e],b=t[3*i+(e+1)%3];if(a<b)push(a,b);}
  long left=nt;vector<I> seen(nv,-1);
  while(left>goal&&!h.empty()){E e=h.top();h.pop();if(e.c>most)break;if(gone[e.a]||gone[e.b]||ver[e.a]!=e.va||ver[e.b]!=e.vb)continue;I a=e.a,b=e.b;
    // Keep the skin whole: exactly two common neighbours, and no face may turn over.
    int common=0;for(I f:at[a])if(!dead[f])for(int k=0;k<3;k++)seen[t[3*f+k]]=a;for(I f:at[b])if(!dead[f])for(int k=0;k<3;k++){I u=t[3*f+k];if(u!=a&&u!=b&&seen[u]==a){common++;seen[u]=-2;}}for(I f:at[a])if(!dead[f])for(int k=0;k<3;k++)seen[t[3*f+k]]=-1;for(I f:at[b])if(!dead[f])for(int k=0;k<3;k++)seen[t[3*f+k]]=-1;
    if(common>(e.tries>2?6:2)){if(e.tries<5){e.tries++;e.c=e.c*2+mean*1e-3;h.push(e);}continue;}bool bad=false;
    for(I s:{a,b}){for(I f:at[s]){if(dead[f])continue;I*u=t+3*f;bool A=u[0]==a||u[1]==a||u[2]==a,B=u[0]==b||u[1]==b||u[2]==b;if(A&&B)continue;double n[3],m[3];double l=nrm(u[0],u[1],u[2],n);P3 keep=p[s];p[s]=e.o;double r=nrm(u[0],u[1],u[2],m);p[s]=keep;if(l>0&&(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<(e.tries>3?-.2:.2)||r<l*1e-4)){bad=true;break;}}if(bad)break;}
    if(bad){if(e.tries<7){e.tries++;e.c=e.c*4+mean*1e-4;h.push(e);}continue;}
    p[a]=e.o;q[a].add(q[b]);gone[b]=1;ver[a]++;for(I f:at[b]){if(dead[f])continue;I*u=t+3*f;if(u[0]==a||u[1]==a||u[2]==a){dead[f]=1;left--;}else{for(int k=0;k<3;k++)if(u[k]==b)u[k]=a;at[a].push_back(f);}}
    vector<I> live;for(I f:at[a])if(!dead[f])live.push_back(f);at[a]=live;at[b].clear();for(I f:at[a])for(int k=0;k<3;k++){I u=t[3*f+k];if(u!=a&&seen[u]!=a){seen[u]=a;push(a,u);}}for(I f:at[a])for(int k=0;k<3;k++)seen[t[3*f+k]]=-1;
  }
  long o=0;for(long i=0;i<nt;i++)if(!dead[i]){for(int k=0;k<3;k++)t[3*o+k]=t[3*i+k];o++;}for(long i=0;i<nv;i++){v[3*i]=(F)p[i].x;v[3*i+1]=(F)p[i].y;v[3*i+2]=(F)p[i].z;}return o;
}
// How much sky a point of a height field sees: the steepest rise in some directions. r: pixels to look, px: metres a pixel.
void open_sky(const F*z,I W,I H,F px,I dirs,I steps,F grow,F*out){
  parallel(H,8,[&](long y0,long y1){for(long y=y0;y<y1;y++)for(I x=0;x<W;x++){F s=0,h=z[y*W+x];for(I d=0;d<dirs;d++){F a=6.2831853f*(d+.31f*((x*7+y*13)%5)/5)/dirs,c=std::cos(a),q=std::sin(a),m=0,r=1.5f;for(I k=0;k<steps;k++,r*=grow){I u=(I)(x+c*r+.5f),w=(I)(y+q*r+.5f);if(u<0||w<0||u>=W||w>=H)break;m=std::max(m,(z[w*W+u]-h)/(r*px));}s+=1-m/std::sqrt(1+m*m);}out[y*W+x]=s/dirs;}});
}
}
