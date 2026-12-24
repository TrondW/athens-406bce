// The heavy geometry of the statue pipeline (stone.py builds and calls it).
//   cc -O3 -ffast-math -shared -fPIC stone.c -o stone.dylib
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#define MIN(a,b) ((a)<(b)?(a):(b))
#define MAX(a,b) ((a)>(b)?(a):(b))
#define HANDS 4
typedef float F;typedef double D;
static inline F dot(const F*a,const F*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static inline void crs(const F*a,const F*b,F*o){F x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];o[0]=x;o[1]=y;o[2]=z;}
static inline void unit(F*a){F l=sqrtf(dot(a,a));if(l>1e-20f){a[0]/=l;a[1]/=l;a[2]/=l;}}

// ---------- looking at the stone from far away: depth from one direction ----------
static void depth(const F*v,int nv,const int*f,int nf,const F*d,const F*c,F s,int R,F*P,F*z,int*id){
  F a[3]={0,0,0},u[3],w[3];a[fabsf(d[0])<.6f?0:1]=1;crs(a,d,u);unit(u);crs(d,u,w);
  for(int i=0;i<nv;i++){F q[3]={v[3*i]-c[0],v[3*i+1]-c[1],v[3*i+2]-c[2]};P[3*i]=dot(q,u)*s+R*.5f;P[3*i+1]=dot(q,w)*s+R*.5f;P[3*i+2]=dot(q,d);}
  for(int i=0;i<R*R;i++)z[i]=-1e9f;if(id)memset(id,255,sizeof(int)*(size_t)R*R);
  for(int t=0;t<nf;t++){const F*p=P+3*f[3*t],*q=P+3*f[3*t+1],*r=P+3*f[3*t+2];
    F A=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(fabsf(A)<1e-9f)continue;F iA=1.f/A;
    int x0=MAX(0,(int)ceilf(MIN(p[0],MIN(q[0],r[0]))-.5f)),x1=MIN(R-1,(int)floorf(MAX(p[0],MAX(q[0],r[0]))-.5f)),y0=MAX(0,(int)ceilf(MIN(p[1],MIN(q[1],r[1]))-.5f)),y1=MIN(R-1,(int)floorf(MAX(p[1],MAX(q[1],r[1]))-.5f));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){F X=x+.5f-p[0],Y=y+.5f-p[1],b=(X*(r[1]-p[1])-Y*(r[0]-p[0]))*iA,g=((q[0]-p[0])*Y-(q[1]-p[1])*X)*iA;if(b<-1e-4f||g<-1e-4f||b+g>1.0001f)continue;
      F h=p[2]+b*(q[2]-p[2])+g*(r[2]-p[2]);int i=y*R+x;if(h>z[i]){z[i]=h;if(id)id[i]=t;}}}
}
typedef struct{const F*v,*n,*dir,*c;const int*f;int nv,nq,nf,nd,R,hand;F s;D*acc;unsigned char*seen;}Job;
static void*shade_(void*x){Job*j=x;size_t R=j->R;F*P=malloc(sizeof(F)*3*j->nv),*z=malloc(sizeof(F)*R*R);
  for(int k=j->hand;k<j->nd;k+=HANDS){const F*d=j->dir+3*k;depth(j->v,j->nv,j->f,j->nf,d,j->c,j->s,R,P,z,0);
    for(int i=0;i<j->nq;i++){F c=dot(j->n+3*i,d);if(c<=.01f)continue;D*a=j->acc+5*(size_t)i;a[1]+=c;
      F x=P[3*i]-.5f,y=P[3*i+1]-.5f;int X=(int)floorf(x),Y=(int)floorf(y);if(X<0||Y<0||X>=(int)R-1||Y>=(int)R-1){a[0]+=c;continue;}
      F fx=x-X,fy=y-Y,tn=sqrtf(MAX(0,1-c*c))/MAX(c,.12f),h=P[3*i+2]+(1.1f+1.3f*tn)/j->s,*q=z+Y*R+X;
      F s=(1-fy)*((1-fx)*(q[0]<=h)+fx*(q[1]<=h))+fy*((1-fx)*(q[R]<=h)+fx*(q[R+1]<=h));a[0]+=c*s;a[2]+=d[0]*c*s;a[3]+=d[1]*c*s;a[4]+=d[2]*c*s;}}
  free(P);free(z);return 0;}
static void*seen_(void*x){Job*j=x;size_t R=j->R;F*P=malloc(sizeof(F)*3*j->nv),*z=malloc(sizeof(F)*R*R);int*id=malloc(sizeof(int)*R*R);
  for(int k=j->hand;k<j->nd;k+=HANDS){depth(j->v,j->nv,j->f,j->nf,j->dir+3*k,j->c,j->s,R,P,z,id);for(size_t i=0;i<R*R;i++)if(id[i]>=0)j->seen[id[i]]=1;}
  free(P);free(z);free(id);return 0;}
static F ball(const F*v,int nv,F*c){F lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9},r=0;for(int i=0;i<nv;i++)for(int k=0;k<3;k++){lo[k]=MIN(lo[k],v[3*i+k]);hi[k]=MAX(hi[k],v[3*i+k]);}for(int k=0;k<3;k++)c[k]=(lo[k]+hi[k])/2;
  for(int i=0;i<nv;i++){F q[3]={v[3*i]-c[0],v[3*i+1]-c[1],v[3*i+2]-c[2]};r=MAX(r,dot(q,q));}return sqrtf(r);}
// share of the sky each of the first nq corners sees (weighted by the cosine), and the middle direction of that light
void occlusion(const F*v,const F*n,int nv,int nq,const int*f,int nf,const F*dir,int nd,int R,F*ao,F*bent){
  F c[3],r=ball(v,nq,c);pthread_t t[HANDS];Job j[HANDS];
  for(int h=0;h<HANDS;h++){j[h]=(Job){v,n,dir,c,f,nv,nq,nf,nd,R,h,(R*.5f-2)/r,calloc(5*(size_t)nq,sizeof(D)),0};pthread_create(t+h,0,shade_,j+h);}
  for(int h=0;h<HANDS;h++)pthread_join(t[h],0);
  for(int i=0;i<nq;i++){D a[5]={0};for(int h=0;h<HANDS;h++)for(int k=0;k<5;k++)a[k]+=j[h].acc[5*(size_t)i+k];ao[i]=a[1]>0?a[0]/a[1]:0;F b[3]={a[2],a[3],a[4]};unit(b);for(int k=0;k<3;k++)bent[3*i+k]=b[k];}
  for(int h=0;h<HANDS;h++)free(j[h].acc);
}
// which triangles can be seen at all
void seen(const F*v,int nv,int nq,const int*f,int nf,const F*dir,int nd,int R,unsigned char*out){
  F c[3],r=ball(v,nq,c);pthread_t t[HANDS];Job j[HANDS];memset(out,0,nf);
  for(int h=0;h<HANDS;h++){j[h]=(Job){v,0,dir,c,f,nv,0,nf,nd,R,h,(R*.5f-2)/r,0,calloc(nf,1)};pthread_create(t+h,0,seen_,j+h);}
  for(int h=0;h<HANDS;h++){pthread_join(t[h],0);for(int i=0;i<nf;i++)out[i]|=j[h].seen[i];free(j[h].seen);}
}

// ---------- fewer triangles: cheapest edges collapse first (Garland and Heckbert 1997) ----------
typedef struct{F c;int a,b,s;}Item;
static Item*hp;static int hn,hm;
static void push(Item x){if(hn==hm){hm=hm?hm*2:1<<20;hp=realloc(hp,sizeof(Item)*hm);}int i=hn++;while(i){int p=(i-1)/2;if(hp[p].c<=x.c)break;hp[i]=hp[p];i=p;}hp[i]=x;}
static Item pop(void){Item o=hp[0],x=hp[--hn];int i=0;for(;;){int c=2*i+1;if(c>=hn)break;if(c+1<hn&&hp[c+1].c<hp[c].c)c++;if(hp[c].c>=x.c)break;hp[i]=hp[c];i=c;}hp[i]=x;return o;}
typedef struct{D*v,*q;int*f,*first,*next,*stamp;char*dead,*gone;D even;F*w;}Net;
static void addq(D*q,const D*n,D d,D w){q[0]+=w*n[0]*n[0];q[1]+=w*n[0]*n[1];q[2]+=w*n[0]*n[2];q[3]+=w*n[0]*d;q[4]+=w*n[1]*n[1];q[5]+=w*n[1]*n[2];q[6]+=w*n[1]*d;q[7]+=w*n[2]*n[2];q[8]+=w*n[2]*d;q[9]+=w*d*d;}
static D err(const D*q,const D*p){return p[0]*p[0]*q[0]+2*p[0]*p[1]*q[1]+2*p[0]*p[2]*q[2]+2*p[0]*q[3]+p[1]*p[1]*q[4]+2*p[1]*p[2]*q[5]+2*p[1]*q[6]+p[2]*p[2]*q[7]+2*p[2]*q[8]+q[9];}
static D best(Net*m,int a,int b,D*p){D q[10];for(int i=0;i<10;i++)q[i]=m->q[10*a+i]+m->q[10*b+i];const D*x=m->v+3*a,*y=m->v+3*b;D l=0;for(int k=0;k<3;k++)l+=(x[k]-y[k])*(x[k]-y[k]);
  D c0=q[4]*q[7]-q[5]*q[5],c1=q[2]*q[5]-q[1]*q[7],c2=q[1]*q[5]-q[2]*q[4],det=q[0]*c0+q[1]*c1+q[2]*c2,tr=q[0]+q[4]+q[7],e=1e300;
  if(fabs(det)>1e-5*tr*tr*tr){D i=-1/det;p[0]=i*(c0*q[3]+c1*q[6]+c2*q[8]);p[1]=i*(c1*q[3]+(q[0]*q[7]-q[2]*q[2])*q[6]+(q[1]*q[2]-q[0]*q[5])*q[8]);p[2]=i*(c2*q[3]+(q[1]*q[2]-q[0]*q[5])*q[6]+(q[0]*q[4]-q[1]*q[1])*q[8]);
    D o=0;for(int k=0;k<3;k++){D h=p[k]-(x[k]+y[k])/2;o+=h*h;}if(o<l)e=err(q,p);}
  if(e>1e299)for(int i=0;i<3;i++){D t=i*.5,r[3]={x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t,x[2]+(y[2]-x[2])*t},g=err(q,r);if(g<e){e=g;memcpy(p,r,sizeof r);}}
  return MAX(e,0)+m->even*l*l*m->w[a]*m->w[b];}
static int flips(Net*m,int a,int b,const D*p){ // would a triangle round a turn over or become a needle?
  for(int c=m->first[a];c>=0;c=m->next[c]){int t=c/3;if(m->dead[t])continue;int i=m->f[3*t+(c+1)%3],j=m->f[3*t+(c+2)%3];if(i==b||j==b)continue;const D*o=m->v+3*a,*x=m->v+3*i,*y=m->v+3*j;D u[3],w[3],n[3],r[3],s[3],g[3];
    for(int k=0;k<3;k++){u[k]=x[k]-o[k];w[k]=y[k]-o[k];r[k]=x[k]-p[k];s[k]=y[k]-p[k];}
    n[0]=u[1]*w[2]-u[2]*w[1];n[1]=u[2]*w[0]-u[0]*w[2];n[2]=u[0]*w[1]-u[1]*w[0];g[0]=r[1]*s[2]-r[2]*s[1];g[1]=r[2]*s[0]-r[0]*s[2];g[2]=r[0]*s[1]-r[1]*s[0];
    D nn=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]),gg=sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2]),e=0,L=0;for(int k=0;k<3;k++){e+=r[k]*r[k]+s[k]*s[k];D h=x[k]-y[k];L+=h*h;}e+=L;
    if(n[0]*g[0]+n[1]*g[1]+n[2]*g[2]<.25*nn*gg&&nn>1e-14)return 1;if(gg<.012*e)return 1;}
  return 0;}
static int mark_;static int*mk;
static int bad(Net*m,int a,int b){ // the collapse must not pinch the surface
  int s=0;mark_++;for(int c=m->first[a];c>=0;c=m->next[c]){int t=c/3;if(m->dead[t])continue;for(int k=0;k<3;k++)mk[m->f[3*t+k]]=mark_;}
  int o=mark_++;for(int c=m->first[b];c>=0;c=m->next[c]){int t=c/3;if(m->dead[t])continue;for(int k=0;k<3;k++){int x=m->f[3*t+k];if(x!=a&&x!=b&&mk[x]==o){mk[x]=mark_;s++;}}}
  int e=0;for(int c=m->first[a];c>=0;c=m->next[c]){int t=c/3;if(m->dead[t])continue;if(m->f[3*t]==b||m->f[3*t+1]==b||m->f[3*t+2]==b)e++;}return s!=e;}
int decimate(F*v,int nv,int*f,int nf,const F*w,int goal,D even){
  Net m={malloc(sizeof(D)*3*nv),calloc(10*(size_t)nv,sizeof(D)),f,malloc(sizeof(int)*nv),malloc(sizeof(int)*3*nf),calloc(nv,sizeof(int)),calloc(nf,1),calloc(nv,1),even,malloc(sizeof(F)*nv)};memcpy(m.w,w,sizeof(F)*nv);mk=calloc(nv,sizeof(int));mark_=0;hn=0;
  for(int i=0;i<3*nv;i++)m.v[i]=v[i];for(int i=0;i<nv;i++)m.first[i]=-1;for(int c=0;c<3*nf;c++){m.next[c]=m.first[f[c]];m.first[f[c]]=c;}
  for(int t=0;t<nf;t++){const D*a=m.v+3*f[3*t],*b=m.v+3*f[3*t+1],*c=m.v+3*f[3*t+2];D u[3],z[3],n[3];for(int k=0;k<3;k++){u[k]=b[k]-a[k];z[k]=c[k]-a[k];}n[0]=u[1]*z[2]-u[2]*z[1];n[1]=u[2]*z[0]-u[0]*z[2];n[2]=u[0]*z[1]-u[1]*z[0];D l=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(l<1e-16)continue;for(int k=0;k<3;k++)n[k]/=l;
    D d=-(n[0]*a[0]+n[1]*a[1]+n[2]*a[2]);for(int k=0;k<3;k++){int i=f[3*t+k];addq(m.q+10*i,n,d,l*.5*w[i]*w[i]);}
    for(int k=0;k<3;k++){int i=f[3*t+k],j=f[3*t+(k+1)%3],alone=1;for(int c2=m.first[i];c2>=0&&alone;c2=m.next[c2]){int s=c2/3;if(s!=t&&(f[3*s]==j||f[3*s+1]==j||f[3*s+2]==j))alone=0;}
      if(alone){const D*x=m.v+3*i,*y=m.v+3*j;D e[3]={y[0]-x[0],y[1]-x[1],y[2]-x[2]},g[3]={e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]},q=sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2]);if(q>1e-12){for(int r=0;r<3;r++)g[r]/=q;D h=-(g[0]*x[0]+g[1]*x[1]+g[2]*x[2]);addq(m.q+10*i,g,h,q*q*4);addq(m.q+10*j,g,h,q*q*4);}}}}
  D p[3];for(int t=0;t<nf;t++)for(int k=0;k<3;k++){int a=f[3*t+k],b=f[3*t+(k+1)%3];if(a<b){Item x={best(&m,a,b,p),a,b,0};push(x);}}
  int live=nf;while(live>goal&&hn){Item x=pop();int a=x.a,b=x.b;if(m.gone[a]||m.gone[b]||x.s!=m.stamp[a]+m.stamp[b])continue;best(&m,a,b,p);if(bad(&m,a,b)||flips(&m,a,b,p)||flips(&m,b,a,p))continue;
    for(int k=0;k<3;k++)m.v[3*a+k]=p[k];for(int i=0;i<10;i++)m.q[10*a+i]+=m.q[10*b+i];m.gone[b]=1;m.w[a]=MAX(m.w[a],m.w[b]);m.stamp[a]+=m.stamp[b]+1;
    int last=-1,h=-1;for(int s=0;s<2;s++)for(int c=m.first[s?b:a],n;c>=0;c=n){n=m.next[c];int t=c/3;if(m.dead[t])continue;f[c]=a;if((f[3*t]==a)+(f[3*t+1]==a)+(f[3*t+2]==a)>1){m.dead[t]=1;live--;continue;}if(last<0)h=c;else m.next[last]=c;last=c;m.next[c]=-1;}m.first[a]=h;
    // a corner list may still hold triangles that died by their other corner: they are skipped when read
    mark_++;mk[a]=mark_;for(int c=m.first[a];c>=0;c=m.next[c]){int t=c/3;if(m.dead[t])continue;for(int k=0;k<3;k++){int o=f[3*t+k];if(mk[o]==mark_)continue;mk[o]=mark_;Item y={best(&m,a,o,p),a,o,m.stamp[a]+m.stamp[o]};push(y);}}}
  int o=0;for(int t=0;t<nf;t++)if(!m.dead[t]){for(int k=0;k<3;k++)f[3*o+k]=f[3*t+k];o++;}for(int i=0;i<3*nv;i++)v[i]=m.v[i];
  free(m.v);free(m.q);free(m.first);free(m.next);free(m.stamp);free(m.dead);free(m.gone);free(m.w);free(mk);return o;}

// ---------- charts: neighbours join while they face one way and stay compact ----------
typedef struct{int*e;int n,m;}List;
static int root(int*p,int i){while(p[i]!=i)i=p[i]=p[p[i]];return i;}
// ed: pairs of triangles, len: length of the edge they share, lim: cosine of the widest angle to the chart's direction
int clusters(int nf,const F*nr,const F*ar,const F*per,int ne,const int*ed,const F*len,F shape,F lim,F small,F lim2,int*out){
  int*p=malloc(sizeof(int)*nf),*st=calloc(nf,sizeof(int)),*nx=malloc(sizeof(int)*nf),*tl=malloc(sizeof(int)*nf);D*N=malloc(sizeof(D)*3*nf),*A=malloc(sizeof(D)*nf),*P=malloc(sizeof(D)*nf);List*L=calloc(nf,sizeof(List));F*sh=calloc(nf,sizeof(F));int*tch=malloc(sizeof(int)*nf);
  for(int i=0;i<nf;i++){p[i]=i;nx[i]=-1;tl[i]=i;A[i]=ar[i];P[i]=per[i];for(int k=0;k<3;k++)N[3*i+k]=nr[3*i+k]*ar[i];}
  for(int e=0;e<ne;e++)for(int k=0;k<2;k++){List*l=L+ed[2*e+k];if(l->n==l->m){l->m=l->m?l->m*2:4;l->e=realloc(l->e,sizeof(int)*l->m);}l->e[l->n++]=e;}
  int count=nf;
  for(int pass=0;pass<2;pass++){F lm=pass?lim2:lim;hn=0;
    #define COST(a,b,s) ({D x=N[3*a]+N[3*b],y=N[3*a+1]+N[3*b+1],z=N[3*a+2]+N[3*b+2],q=A[a]+A[b],r=P[a]+P[b]-2*(s);(F)(q-sqrt(x*x+y*y+z*z)+shape*MAX(0,r*r/12.566-q));})
    #define ROUND(a_) {int c_=a_,m_=0;for(int g=0;g<L[c_].n;g++){int e=L[c_].e[g],b=root(p,ed[2*e]);if(b==c_)b=root(p,ed[2*e+1]);if(b==c_){L[c_].e[g]=L[c_].e[--L[c_].n];g--;continue;}if(sh[b]==0)tch[m_++]=b;sh[b]+=len[e];}\
      for(int g=0;g<m_;g++){int b=tch[g];if(!pass||A[c_]<small||A[b]<small){Item x={COST(c_,b,sh[b]),c_,b,st[c_]+st[b]};push(x);}sh[b]=0;}}
    for(int i=0;i<nf;i++)if(p[i]==i)ROUND(i)
    while(hn){Item x=pop();int a=x.a,b=x.b;if(p[a]!=a||p[b]!=b||x.s!=st[a]+st[b])continue;D n[3]={N[3*a]+N[3*b],N[3*a+1]+N[3*b+1],N[3*a+2]+N[3*b+2]},l=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(l<1e-12)continue;int ok=1;
      for(int s=0;s<2&&ok;s++)for(int t=s?b:a;t>=0;t=nx[t])if((nr[3*t]*n[0]+nr[3*t+1]*n[1]+nr[3*t+2]*n[2])<lm*l){ok=0;break;}if(!ok)continue;
      if(L[a].n<L[b].n){int t=a;a=b;b=t;}D s=0;for(int i=0;i<L[b].n;i++){int e=L[b].e[i],u=root(p,ed[2*e]),w=root(p,ed[2*e+1]);if((u==a&&w==b)||(u==b&&w==a))s+=len[e];}
      for(int k=0;k<3;k++)N[3*a+k]=n[k];A[a]+=A[b];P[a]+=P[b]-2*s;p[b]=a;nx[tl[a]]=b;tl[a]=tl[b];st[a]+=st[b]+1;count--;
      if(L[a].n+L[b].n>L[a].m){L[a].m=(L[a].n+L[b].n)*3/2;L[a].e=realloc(L[a].e,sizeof(int)*L[a].m);}memcpy(L[a].e+L[a].n,L[b].e,sizeof(int)*L[b].n);L[a].n+=L[b].n;free(L[b].e);L[b].e=0;L[b].n=0;ROUND(a)}}
  for(int i=0;i<nf;i++){out[i]=root(p,i);free(L[i].e);}free(p);free(st);free(nx);free(tl);free(N);free(A);free(P);free(L);free(sh);free(tch);return count;}

// ---------- maps: which triangle lies under a texel, and what lies nearest on the full stone ----------
void unfold(const F*uv,int nt,int R,int*tri,F*bar){ // uv: three corners of each triangle, in texels
  for(int t=0;t<nt;t++){const F*p=uv+6*t,*q=p+2,*r=p+4;F A=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(fabsf(A)<1e-12f)continue;F iA=1.f/A;
    int x0=MAX(0,(int)ceilf(MIN(p[0],MIN(q[0],r[0]))-.5f)),x1=MIN(R-1,(int)floorf(MAX(p[0],MAX(q[0],r[0]))-.5f)),y0=MAX(0,(int)ceilf(MIN(p[1],MIN(q[1],r[1]))-.5f)),y1=MIN(R-1,(int)floorf(MAX(p[1],MAX(q[1],r[1]))-.5f));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){F X=x+.5f-p[0],Y=y+.5f-p[1],b=(X*(r[1]-p[1])-Y*(r[0]-p[0]))*iA,g=((q[0]-p[0])*Y-(q[1]-p[1])*X)*iA;if(b<-1e-4f||g<-1e-4f||b+g>1.0001f)continue;int i=y*R+x;tri[i]=t;bar[2*i]=b;bar[2*i+1]=g;}}}
static F onto(const F*p,const F*a,const F*b,const F*c,F*o,F*w){ // nearest point of a triangle (Ericson 2005, 5.1.5)
  F ab[3],ac[3],ap[3];for(int k=0;k<3;k++){ab[k]=b[k]-a[k];ac[k]=c[k]-a[k];ap[k]=p[k]-a[k];}F d1=dot(ab,ap),d2=dot(ac,ap),v,u;
  if(d1<=0&&d2<=0){v=u=0;goto end;}{F bp[3]={p[0]-b[0],p[1]-b[1],p[2]-b[2]},d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3){v=1;u=0;goto end;}F vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){v=d1/(d1-d3);u=0;goto end;}
  F cp[3]={p[0]-c[0],p[1]-c[1],p[2]-c[2]},d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6){v=0;u=1;goto end;}F vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){v=0;u=d2/(d2-d6);goto end;}
  F va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){u=(d4-d3)/((d4-d3)+(d5-d6));v=1-u;goto end;}F i=1/(va+vb+vc);v=vb*i;u=vc*i;}
end:w[0]=v;w[1]=u;F s=0;for(int k=0;k<3;k++){o[k]=a[k]+ab[k]*v+ac[k]*u;s+=(p[k]-o[k])*(p[k]-o[k]);}return s;}
typedef struct{const F*q,*qn,*v,*n;const int*f,*first,*next,*near;int nq,k,hand;int*tri;F*w;}Near;
static void*near_(void*x){Near*j=x;for(int i=j->hand;i<j->nq;i+=HANDS){F best=1e30f;int bt=-1;F bw[2]={0,0};const F*q=j->q+3*i,*m=j->qn+3*i;
    for(int h=0;h<j->k;h++){int s=j->near[i*j->k+h];for(int c=j->first[s];c>=0;c=j->next[c]){int t=c/3;const int*f=j->f+3*t;F o[3],w[2],d=onto(q,j->v+3*f[0],j->v+3*f[1],j->v+3*f[2],o,w),g[3];for(int k=0;k<3;k++)g[k]=j->n[3*f[0]+k]*(1-w[0]-w[1])+j->n[3*f[1]+k]*w[0]+j->n[3*f[2]+k]*w[1];
        F a=dot(g,m);d=(d+1e-9f)*(a<0?40.f:1.f+3.f*(1-a)*(1-a));if(d<best){best=d;bt=t;bw[0]=w[0];bw[1]=w[1];}}}
    j->tri[i]=bt;j->w[2*i]=bw[0];j->w[2*i+1]=bw[1];}return 0;}
void nearest(const F*q,const F*qn,int nq,const F*v,const F*n,int nv,const int*f,int nf,const int*near,int k,int*tri,F*w){
  int*first=malloc(sizeof(int)*nv),*next=malloc(sizeof(int)*3*nf);for(int i=0;i<nv;i++)first[i]=-1;for(int c=0;c<3*nf;c++){next[c]=first[f[c]];first[f[c]]=c;}
  pthread_t t[HANDS];Near j[HANDS];for(int h=0;h<HANDS;h++){j[h]=(Near){q,qn,v,n,f,first,next,near,nq,k,h,tri,w};pthread_create(t+h,0,near_,j+h);}for(int h=0;h<HANDS;h++)pthread_join(t[h],0);free(first);free(next);}

// ---------- packing: shapes, not boxes, each at the lowest free place, as large as all will fit ----------
#include <stdint.h>
typedef uint64_t W64;
typedef struct{int w,h,*run,*at;}Shape;   // run: start and end of each filled stretch; at: first stretch of each row
static int cmpk(const void*a,const void*b){const F*x=a,*y=b;return x[0]<y[0]?1:x[0]>y[0]?-1:0;}
static Shape shapeof(const F*uv,const int*tris,int n,F s,int rot,F*ox,F*oy){
  F lo[2]={1e30f,1e30f},hi[2]={-1e30f,-1e30f};F*p=malloc(sizeof(F)*6*n);
  for(int i=0;i<n;i++)for(int c=0;c<3;c++){F x=uv[6*tris[i]+2*c]*s,y=uv[6*tris[i]+2*c+1]*s,X=rot==0?x:rot==1?-y:rot==2?-x:y,Y=rot==0?y:rot==1?x:rot==2?-y:-x;p[6*i+2*c]=X;p[6*i+2*c+1]=Y;lo[0]=MIN(lo[0],X);lo[1]=MIN(lo[1],Y);hi[0]=MAX(hi[0],X);hi[1]=MAX(hi[1],Y);}
  int w=(int)ceilf(hi[0]-lo[0])+3,h=(int)ceilf(hi[1]-lo[1])+3;unsigned char*b=calloc((size_t)w*h,1);*ox=1-lo[0];*oy=1-lo[1];
  for(int i=0;i<n;i++){F q[6];for(int c=0;c<3;c++){q[2*c]=p[6*i+2*c]+*ox;q[2*c+1]=p[6*i+2*c+1]+*oy;}   // every cell the triangle touches, and half a cell round it
    F A=(q[2]-q[0])*(q[5]-q[1])-(q[3]-q[1])*(q[4]-q[0]);F sg=A<0?-1:1;int x0=MAX(0,(int)floorf(MIN(q[0],MIN(q[2],q[4]))-.5f)),x1=MIN(w-1,(int)floorf(MAX(q[0],MAX(q[2],q[4]))+.5f)),y0=MAX(0,(int)floorf(MIN(q[1],MIN(q[3],q[5]))-.5f)),y1=MIN(h-1,(int)floorf(MAX(q[1],MAX(q[3],q[5]))+.5f));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){if(b[y*w+x])continue;int in=1;for(int c=0;c<3&&in;c++){int d=(c+1)%3;F ex=q[2*d]-q[2*c],ey=q[2*d+1]-q[2*c+1],k=sg*(ex*(y+.5f-q[2*c+1])-ey*(x+.5f-q[2*c]));if(k+1.f*(fabsf(ex)+fabsf(ey))<0)in=0;}if(in)b[y*w+x]=1;}}
  Shape o={w,h,malloc(sizeof(int)*2*(size_t)(w/2+2)*h),malloc(sizeof(int)*(h+1))};int r=0;for(int y=0;y<h;y++){o.at[y]=r;for(int x=0;x<w;){while(x<w&&!b[y*w+x])x++;if(x==w)break;int a=x;while(x<w&&b[y*w+x])x++;o.run[2*r]=a;o.run[2*r+1]=x;r++;}}o.at[h]=r;free(b);free(p);return o;}
static void right(const W64*a,int s,int n,W64*o){int q=s>>6,r=s&63;for(int i=0;i<n;i++){W64 l=i+q<n?a[i+q]:~0ull,h=i+q+1<n?a[i+q+1]:~0ull;o[i]=r?(l>>r)|(h<<(64-r)):l;}}   // beyond the edge all is taken
static int place(const Shape*s,W64*occ,int G,int n,int ytop,int*X,int*Y){W64 m[64],t[64],u[64];
  for(int y=0;y+s->h<=G&&y+s->h<ytop;y++){memset(m,0,sizeof(W64)*n);int full=0;
    for(int r=0;r<s->h&&!full;r++)for(int k=s->at[r];k<s->at[r+1];k++){int a=s->run[2*k],L=s->run[2*k+1]-a;memcpy(t,occ+(size_t)(y+r)*n,sizeof(W64)*n);
        for(int d=1;d<L;){int e=MIN(d,L-d);right(t,e,n,u);for(int i=0;i<n;i++)t[i]|=u[i];d+=e;}right(t,a,n,u);W64 all=~0ull;for(int i=0;i<n;i++){m[i]|=u[i];all&=m[i];}if(all==~0ull){full=1;break;}}
    if(full)continue;for(int i=0;i<n;i++)if(~m[i]){*X=i*64+__builtin_ctzll(~m[i]);*Y=y;return 1;}}
  return 0;}
F pack(const F*uv,const int*chart,int nt,int nc,int G,F s,F*out){ // out: turn, x, y of each chart; the scale comes back
  int n=G/64,*cnt=calloc(nc+1,sizeof(int)),*tr=malloc(sizeof(int)*nt),*fill;for(int t=0;t<nt;t++)cnt[chart[t]+1]++;for(int i=0;i<nc;i++)cnt[i+1]+=cnt[i];fill=malloc(sizeof(int)*nc);memcpy(fill,cnt,sizeof(int)*nc);for(int t=0;t<nt;t++)tr[fill[chart[t]]++]=t;free(fill);
  W64*occ=malloc(sizeof(W64)*n*(size_t)G);F*key=malloc(sizeof(F)*2*nc);
  for(int tries=0;tries<60;tries++,s*=.975f){memset(occ,0,sizeof(W64)*n*(size_t)G);int ok=1;
    Shape*S=malloc(sizeof(Shape)*4*nc);F*O=malloc(sizeof(F)*8*nc);
    for(int c=0;c<nc;c++){for(int r=0;r<4;r++)S[4*c+r]=shapeof(uv,tr+cnt[c],cnt[c+1]-cnt[c],s,r,O+8*c+2*r,O+8*c+2*r+1);key[2*c]=MAX(S[4*c].w,S[4*c].h)*1.f+.25f*MIN(S[4*c].w,S[4*c].h);key[2*c+1]=c;}
    qsort(key,nc,sizeof(F)*2,cmpk);
    for(int i=0;i<nc&&ok;i++){int c=(int)key[2*i+1],br=-1,bx=0,by=0,top=G+1;for(int r=0;r<4;r++){int x,y;if(place(S+4*c+r,occ,G,n,top,&x,&y)){br=r;bx=x;by=y;top=y+S[4*c+r].h;}}
      if(br<0){ok=0;break;}Shape*q=S+4*c+br;for(int r=0;r<q->h;r++)for(int k=q->at[r];k<q->at[r+1];k++)for(int x=q->run[2*k]+bx;x<q->run[2*k+1]+bx;x++)occ[(size_t)(by+r)*n+(x>>6)]|=1ull<<(x&63);
      out[3*c]=br;out[3*c+1]=bx+O[8*c+2*br];out[3*c+2]=by+O[8*c+2*br+1];}
    for(int c=0;c<4*nc;c++){free(S[c].run);free(S[c].at);}free(S);free(O);if(ok)break;}
  free(occ);free(key);free(cnt);free(tr);return s;}
