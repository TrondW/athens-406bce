// Athens diffuse transport. Build with a C++17 compiler, -O3 and -pthread.
// All positions are metres in the exporter's Y-up coordinates. RGB is linear.
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>

namespace {
using U = std::uint32_t;
using Clock = std::chrono::steady_clock;
constexpr float pi = 3.14159265358979323846f, farT = 1.e30f;
constexpr U maxDepth = 32;

struct V {
    float x = 0, y = 0, z = 0;
    float operator[](int i) const { return i == 0 ? x : i == 1 ? y : z; }
    V operator+(V b) const { return {x+b.x, y+b.y, z+b.z}; }
    V operator-(V b) const { return {x-b.x, y-b.y, z-b.z}; }
    V operator*(V b) const { return {x*b.x, y*b.y, z*b.z}; }
    V operator*(float k) const { return {x*k, y*k, z*k}; }
    V& operator+=(V b) { return *this = *this+b; }
};
float dot(V a, V b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
V cross(V a, V b) { return {a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x}; }
V unit(V v) { return v * (1.f/std::sqrt(dot(v,v))); }
V lo(V a,V b) { return {std::min(a.x,b.x),std::min(a.y,b.y),std::min(a.z,b.z)}; }
V hi(V a,V b) { return {std::max(a.x,b.x),std::max(a.y,b.y),std::max(a.z,b.z)}; }
float high(V a) { return std::max({a.x,a.y,a.z}); }
float low(V a) { return std::min({a.x,a.y,a.z}); }
float bias(V p) {
    return std::max(.00025f, 1.5e-6f*std::max(high(p),-low(p)));
}

// ATI1 and ATO1 layouts use 32-bit little-endian fields without padding.
struct Header {
    U magic, faces, w, h, nx, ny, nz, version;
    V origin, step, sun, sunlight, sky;
    float reserved;
};
struct Surface { V p, n; };
struct Face { V a,b,c,albedo,emission; };
struct Probe { V c,x,y,z; };
static_assert(sizeof(Header)==96 && sizeof(Face)==60 && sizeof(Surface)==24 && sizeof(Probe)==48);
static_assert(std::numeric_limits<float>::is_iec559 && sizeof(float)==4);

void require(bool ok, const char* message) { if (!ok) throw std::runtime_error(message); }
bool bounded(V v,float a=-1.e6f,float b=1.e6f) {
    auto valid=[&](float f){ return f>=a && f<=b; };
    return valid(v.x) && valid(v.y) && valid(v.z);
}
void readBytes(std::istream& in, void* ptr, std::size_t n) {
    if(n) require(bool(in.read(static_cast<char*>(ptr),n)), "incomplete scene");
}
struct Ray {
    V p,d,inv;
    static float inverse(float x) {
        return std::abs(x)>1.e-20f ? 1.f/x : std::copysign(1.e20f,x);
    }
    Ray(V origin,V direction):p(origin),d(direction),
        inv{inverse(d.x),inverse(d.y),inverse(d.z)} {}
};
struct Triangle {
    V a,e,f,n,albedo,emission;
    V center() const { return a+(e+f)*(1.f/3); }

    // Two-sided Moller-Trumbore. Include shared edges to avoid bright leaks.
    bool hit(const Ray& r, float& distance) const {
        V p = cross(r.d,f);
        float det = dot(e,p);
        if(std::abs(det)<1.e-12f) return false;
        float inverse = 1.f/det;
        V relative = r.p-a;
        float u = dot(relative,p)*inverse;
        if(u< -2.e-7f || u>1.0000002f) return false;
        V q = cross(relative,e);
        float v = dot(r.d,q)*inverse;
        if(v< -2.e-7f || u+v>1.0000002f) return false;
        float t = dot(f,q)*inverse;
        if(t<=1.e-5f || t>=distance) return false;
        distance=t;
        return true;
    }
};
struct Bounds {
    V mn{farT,farT,farT}, mx{-farT,-farT,-farT};
    void add(V p) { mn=lo(mn,p); mx=hi(mx,p); }
    void add(const Bounds& b) { mn=lo(mn,b.mn); mx=hi(mx,b.mx); }
    void add(const Triangle& t) { add(t.a); add(t.a+t.e); add(t.a+t.f); }
    float area() const {
        V w=mx-mn;
        return w.x*w.y+w.y*w.z+w.z*w.x;
    }
    float entry(const Ray& r, float limit) const {
        V a=(mn-r.p)*r.inv,b=(mx-r.p)*r.inv;
        float start=std::max(0.f,high(lo(a,b)));
        return start<=std::min(limit,low(hi(a,b))) ? start : farT;
    }
};
struct Node {
    Bounds box;
    U first=0, count=0; // interior nodes have zero count and consecutive children
};
struct Tree {
    std::vector<Node> nodes;
    std::vector<Triangle> triangles;
    static constexpr int bins=16, limit=48;

    explicit Tree(std::istream& input,U count) {
        triangles.reserve(count);
        for(U i=0;i<count;i++){
            Face t;
            readBytes(input,&t,sizeof t);
            require(bounded(t.a)&&bounded(t.b)&&bounded(t.c)&&bounded(t.albedo,0,1.0001f)
                    &&bounded(t.emission,0), "invalid face, albedo or emission");
            V a=t.b-t.a, b=t.c-t.a, n=cross(a,b);
            if(dot(n,n)>1.e-22f)
                triangles.push_back({t.a,a,b,unit(n),lo(t.albedo,{1,1,1}),t.emission});
        }
        if(triangles.empty()) return;
        nodes.reserve(triangles.size());
        nodes.emplace_back();
        build(0,0,U(triangles.size()),0);
    }

    // Binned surface-area heuristic. Partition the actual face array so leaves
    // are contiguous and traversal never follows per-primitive pointers.
    void build(U id,U first,U end,int depth) {
        Bounds box,centers;
        for(U i=first;i<end;i++){
            box.add(triangles[i]); centers.add(triangles[i].center());
        }
        float margin=std::max(1.e-5f,5.e-7f*std::max(-low(box.mn),high(box.mx)));
        V pad{margin,margin,margin};
        U count=end-first;
        nodes[id]={{box.mn-pad,box.mx+pad},first,count};
        if(count<=4 || depth>=limit) return;
        float bestCost=box.area()*(count-1.f);
        int axis=-1,cut=-1;
        V span=centers.mx-centers.mn;
        auto bucket=[&](const Triangle& t,int a) {
            return std::clamp(int((t.center()[a]-centers.mn[a])*(bins/span[a])),0,bins-1);
        };
        for(int a=0;a<3;a++){
            if(span[a]<=1.e-7f) continue;
            Bounds boxes[bins]; U counts[bins]={};
            for(U i=first;i<end;i++){
                int b=bucket(triangles[i],a);
                ++counts[b]; boxes[b].add(triangles[i]);
            }
            Bounds left,right;
            float cost[bins]={}; U n=0;
            for(int i=0;i<bins-1;i++){
                left.add(boxes[i]); n+=counts[i];
                cost[i]=n?left.area()*n:farT;
            }
            n=0;
            for(int i=bins-1;i>0;i--){
                right.add(boxes[i]); n+=counts[i];
                if(!n || n==count) continue;
                float c=cost[i-1]+right.area()*n;
                if(c<bestCost){ bestCost=c; axis=a; cut=i; }
            }
        }
        if(axis<0) return;
        auto base=triangles.begin();
        auto pivot=std::partition(base+first,base+end,
            [&](const Triangle& t){return bucket(t,axis)<cut;});
        U mid=U(pivot-base);
        if(mid==first || mid==end) return;
        U children=U(nodes.size());
        nodes[id].first=children; nodes[id].count=0;
        nodes.resize(children+2);
        build(children,first,mid,depth+1);
        build(children+1,mid,end,depth+1);
    }

    // Near-first search tightens the distance bound. A sun ray may return
    // immediately upon hitting any triangle.
    template<bool any=false>
    const Triangle* intersect(const Ray& ray,float& t) const {
        if(nodes.empty() || nodes[0].box.entry(ray,t)>=t) return nullptr;
        struct Pending { U id; float entry; };
        Pending todo[limit+1];
        int top=0;
        U id=0;
        const Triangle* result=nullptr;
        for(;;){
            const Node& node=nodes[id];
            if(node.count){
                for(U i=node.first;i<node.first+node.count;i++){
                    if(triangles[i].hit(ray,t)){
                        if constexpr(any) return &triangles[i];
                        result=&triangles[i];
                    }
                }
            } else {
                U a=node.first,b=a+1;
                float ta=nodes[a].box.entry(ray,t),tb=nodes[b].box.entry(ray,t);
                if(ta>tb){std::swap(ta,tb);std::swap(a,b);}
                if(tb<t) todo[top++]={b,tb};
                if(ta<t){id=a; continue;}
            }
            while(top && todo[top-1].entry>=t) --top;
            if(!top) break;
            id=todo[--top].id;
        }
        return result;
    }
};

// Cranley-Patterson rotated Hammersley points for the primary direction,
// followed by Halton dimensions for each indirect scatter and solar sample.
// Index by receiver, never thread, so the thread schedule cannot affect RGB.
U mix(U v) {
    v^=v>>16; v*=0x7feb352du; v^=v>>15; v*=0x846ca68bu; return v^(v>>16);
}
float radicalInverse(U n,U base){
    double result=0,weight=1.0/base;
    while(n){result+=weight*(n%base); n/=base; weight/=base;}
    return float(result);
}
struct Samples {
    U count,bounces,dims;
    std::vector<float> points;
    Samples(U spp,U depth):count(spp),bounces(depth),dims(2+4*depth),points(spp*dims) {
        std::vector<U> primes;
        for(U i=2;primes.size()<dims-1;i++){
            bool prime=true;
            for(U d=2;d*d<=i;d++) if(i%d==0){prime=false;break;}
            if(prime) primes.push_back(i);
        }
        for(U i=0;i<spp;i++){
            points[i*dims]=(i+.5f)/spp;
            for(U d=1;d<dims;d++) points[i*dims+d]=radicalInverse(i,primes[d-1]);
        }
    }
};
struct Path {
    const float *point,*shift;
    float operator[](U d) const {
        float a=point[d]+shift[d]; return a-std::floor(a);
    }
};
struct Frame {
    V t,b,n;
    explicit Frame(V normal):n(normal){
        // Orthonormal basis continuous near either pole (Duff et al., 2017).
        float s=std::copysign(1.f,n.z),a=-1.f/(s+n.z),xy=n.x*n.y*a;
        t={1+s*n.x*n.x*a,s*xy,-s*n.x};
        b={xy,s+n.y*n.y*a,-n.y};
    }
    V circle(float v,float radius,float height) const {
        float phi=2*pi*v;
        return t*(radius*std::cos(phi))+b*(radius*std::sin(phi))+n*height;
    }
    V cosine(float u,float v) const {
        return circle(v,std::sqrt(u),std::sqrt(1-u));
    }
};
V sphere(float u,float v) {
    float y=1-2*u, r=std::sqrt(std::max(0.f,1-y*y)),phi=2*pi*v;
    return {r*std::cos(phi),y,r*std::sin(phi)};
}
struct Lighting {
    const Tree& tree;
    const Samples& table;
    Frame sun;
    V direct,sky;
    static constexpr float cap=1.081e-5f; // 1 - cos(0.2664 degrees)
    Lighting(const Tree& tree,const Samples& table,const Header& h):
        tree(tree), table(table), sun(dot(h.sun,h.sun)>0 ? unit(h.sun) : V{0,1,0}),
        direct(h.sunlight*(1.f/(pi*(1-cap*.5f)))), sky(h.sky) {}

    V trace(V p,V d,const Path& sample) const {
        V light{},weight{1,1,1};
        for(U depth=0;;depth++){
            float t=farT;
            const Triangle* hit=tree.intersect(Ray(p,d),t);
            if(!hit) {
                if(d.y>0){
                    float f=(1-d.y)*(1-d.y);
                    light+=weight*sky*V{1+.65f*f,1+.45f*f,1+.20f*f};
                }
                break;
            }
            light+=weight*hit->emission;
            if(depth==table.bounces) break;

            // Direct sunlight at the receiver belongs to the live renderer.
            // Each subsequent diffuse interaction includes one visible solar
            // disk sample. The explicit sky term excludes this disk.
            weight=weight*hit->albedo;
            if(high(weight)<=0) break;
            V n=dot(hit->n,d)<0 ? hit->n : hit->n*(-1);
            p+=d*t; p+=n*bias(p);
            U dim=2+depth*4;
            if(high(direct)>0 && dot(n,sun.n)>-.0047f){
                float h=cap*sample[dim+2];
                V l=sun.circle(sample[dim+3],std::sqrt(h*(2-h)),1-h);
                float nl=dot(n,l),shadow=farT;
                if(nl>0 && !tree.intersect<true>(Ray(p,l),shadow))
                    light+=weight*direct*nl;
            }
            // Cosine sampling cancels the diffuse BRDF's 1/pi and cosine.
            d=Frame(n).cosine(sample[dim],sample[dim+1]);
        }
        return light;
    }

    // A short cosine-weighted visibility integral for receivers too fine
    // for the city probes. Leave sky, direct sun and the longer bounce
    // paths to the existing light field and real-time shadow pass.
    V contact(U index,V p,V normal) const {
        U seed=mix(index^0xbe0b743au);
        const float shift[2]={float(seed>>8)*(1.f/16777216),
                              float(mix(seed)>>8)*(1.f/16777216)};
        Frame frame(normal);
        p+=normal*bias(p);
        float blocked=0;
        constexpr float reach=.82f;
        for(U s=0;s<table.count;s++){
            Path sample{&table.points[s*table.dims],shift};
            float t=reach;
            if(tree.intersect(Ray(p,frame.cosine(sample[0],sample[1])),t)){
                const float q=t/reach;
                blocked+=1-q*q*(3-2*q);
            }
        }
        const float v=std::clamp(1-blocked/table.count,0.f,1.f);
        return {v,v,v};
    }

    // How closed is the room around this point? Of 32 level rays, the number
    // that meet a wall within `reach` metres. Zero without a roof overhead,
    // straight up and 30 degrees off to all sides, so that a lane, which keeps
    // its strip of sky, never counts. The exporter decides what is a room.
    char enclosure(V p,float reach) const {
        const auto hits=[&](V d,float reach){ return tree.intersect<true>(Ray(p,d),reach)!=nullptr; };
        if(!hits({0,1,0},farT)) return 0;
        for(int i=0;i<8;i++){
            const float a=2*pi*(i+.25f)/8;
            if(!hits({.5f*std::cos(a),.8660254f,.5f*std::sin(a)},farT)) return 0;
        }
        int walls=0;
        for(int i=0;i<32;i++){
            const float a=2*pi*(i+.5f)/32;
            walls+=hits({std::cos(a),0,std::sin(a)},reach);
        }
        return char(walls);
    }

    template<bool volume>
    Probe integrate(U index,V p,V normal) const {
        float shift[2+4*maxDepth];
        U seed=mix(index^(volume?0xd024a451u:0xbb0d5021u));
        for(U i=0;i<table.dims;i++)
            shift[i]=float(mix(seed+i*0x9e3779b9u)>>8)*(1.f/16777216);
        Frame frame(normal);
        if constexpr(!volume) p+=normal*bias(p);
        Probe value{};
        for(U s=0;s<table.count;s++){
            Path sample{&table.points[s*table.dims],shift};
            V d=volume?sphere(sample[0],sample[1]):frame.cosine(sample[0],sample[1]);
            V L=trace(p,d,sample);
            value.c+=L;
            if constexpr(volume){
                value.x+=L*d.x; value.y+=L*d.y; value.z+=L*d.z;
            }
        }
        // Uniform-sphere projection of irradiance/pi onto {1,n.x,n.y,n.z}.
        // The cosine convolution scales the raw linear coefficients by 2/3.
        float k=1.f/table.count;
        return {value.c*k,value.x*(2*k),value.y*(2*k),value.z*(2*k)};
    }
};

U number(const char* s,U min,U max){
    std::string text(s);
    require(!text.empty() && text.find_first_not_of("0123456789")==std::string::npos, "invalid number");
    auto n=std::stoull(text);
    require(n>=min && n<=max,"argument out of bounds");
    return U(n);
}

int bake(int argc,char** argv){
    const bool contact=argc==7 && std::string(argv[6])=="--contact";
    // Also write one byte per probe to light.bin.rooms, see Lighting::enclosure.
    const bool rooms=argc==8 && std::string(argv[6])=="--rooms";
    const float reach=rooms?std::strtof(argv[7],nullptr):0;
    require(!rooms||(reach>0&&reach<1000),"rooms need a reach in metres");
    if(argc<3 || (argc>6&&!contact&&!rooms)){
        std::cerr<<"Usage: baker scene.bin light.bin [samples=768] [bounces=5] [threads] [--contact|--rooms METRES]\n";
        return 2;
    }
    auto start=Clock::now();
    auto elapsed=[&](){return std::chrono::duration<double>(Clock::now()-start).count();};
    U spp=argc>=4?number(argv[3],1,65536):768;
    U depth=argc>=5?number(argv[4],0,maxDepth):5;
    U workers=argc>=6?number(argv[5],1,256):std::clamp(std::thread::hardware_concurrency(),1u,256u);
    std::string src(argv[1]),dest(argv[2]);
    require(src!=dest,"use different input and output paths");
    std::ifstream input(src,std::ios::binary|std::ios::ate);
    require(bool(input),"cannot open input");
    auto bytes=input.tellg(); input.seekg(0);
    Header h;
    readBytes(input,&h,sizeof h);
    require(h.magic==0x31495441 && (h.version==1 || h.version==2),
            "expected little-endian ATI1 version 1 or 2");
    require(h.faces<=8000000 && h.w<=16384 && h.h<=16384 &&
            h.nx<=1024 && h.ny<=1024 && h.nz<=1024,"scene dimensions out of range");
    U pixels=h.w*h.h,volume=h.nx*h.ny*h.nz;
    require(!contact||(!volume&&!depth),"contact maps require surfaces only and zero bounces");
    require(pixels<=16777216 && volume<=4194304 && (volume||pixels),"invalid receiver count");
    // v2 stores the terrain grid in ATI1 only. ATO1 keeps its original
    // lightmap/probe payload, with the version indicating the sampling frame.
    U elevationCount=h.version==2 ? h.nx*h.nz : 0;
    require(bytes==std::streamoff(sizeof h+sizeof(Face)*h.faces+sizeof(Surface)*pixels+
                                 sizeof(float)*elevationCount),
            "unexpected input size");
    require(bounded(h.origin)&&bounded(h.step,0)&&bounded(h.sun)&&bounded(h.sunlight,0)&&bounded(h.sky,0),
            "invalid coordinates or lighting");
    require(high(h.sunlight)==0 || dot(h.sun,h.sun)>1.e-12f,"missing sun direction");
    if(volume){
        for(int k=0;k<3;k++) require(h.step[k]>0,"expected positive probe spacing");
    }
    Tree tree(input,h.faces);
    std::vector<Surface> receivers(pixels);
    readBytes(input,receivers.data(),receivers.size()*sizeof(Surface));
    std::vector<float> elevation(elevationCount);
    readBytes(input,elevation.data(),elevation.size()*sizeof(float));
    for(float y:elevation) require(std::abs(y)<=1.e6f,"invalid probe elevation");
    std::vector<U> active;
    for(U i=0;i<pixels;i++){
        auto& s=receivers[i];
        require(bounded(s.p)&&bounded(s.n),"invalid receiver coordinates");
        if(dot(s.n,s.n)>1.e-12f) { s.n=unit(s.n); active.push_back(i); }
    }
    U total=U(active.size())+volume;
    std::vector<V> atlas(pixels);
    std::vector<Probe> probes(volume);
    std::vector<char> inside(rooms?volume:0);
    Samples table(spp,depth);
    Lighting light(tree,table,h);
    workers=std::min(workers,std::max(1u,total));
    std::cerr<<tree.triangles.size()<<" triangles, "<<tree.nodes.size()<<" BVH nodes, "
             <<active.size()<<" active texels, "<<volume<<" probes, "<<spp<<" samples, "
             <<depth<<" diffuse bounces, "<<workers<<" threads ("<<elapsed()<<" s)\n";
    std::atomic<U> next{0},done{0};
    auto worker=[&](){
        constexpr U batch=8;
        for(;;){
            U a=next.fetch_add(batch,std::memory_order_relaxed);
            if(a>=total) return;
            U b=std::min(a+batch,total);
            for(U job=a;job<b;job++){
                if(job<active.size()){
                    U i=active[job]; const auto& s=receivers[i];
                    atlas[i]=contact?light.contact(i,s.p,s.n):light.integrate<false>(i,s.p,s.n).c;
                } else {
                    U i=job-U(active.size());
                    U x=i%h.nx,y=(i/h.nx)%h.ny,z=i/(h.nx*h.ny);
                    V p=h.origin+h.step*V{float(x),float(y),float(z)};
                    if(elevationCount) p.y+=elevation[z*h.nx+x];
                    probes[i]=light.integrate<true>(i,p,{0,1,0});
                    if(rooms) inside[i]=light.enclosure(p,reach);
                }
            }
            U prev=done.fetch_add(b-a,std::memory_order_relaxed);
            if(total>=4096 && (prev+b-a)*10/total!=prev*10/total)
                std::cerr<<((prev+b-a)*10/total)*10<<"% ("<<elapsed()<<" s)\n";
        }
    };
    std::vector<std::thread> pool;
    try {
        for(U i=1;i<workers;i++) pool.emplace_back(worker);
        worker();
    } catch(...){
        next.store(total);
        for(auto& t:pool) t.join();
        throw;
    }
    for(auto& t:pool) t.join();
    h.magic=0x314f5441;
    std::ofstream out(dest,std::ios::binary);
    require(bool(out),"cannot open destination");
    out.write(reinterpret_cast<const char*>(&h),sizeof h);
    if(pixels) out.write(reinterpret_cast<const char*>(atlas.data()),pixels*sizeof(V));
    if(volume) out.write(reinterpret_cast<const char*>(probes.data()),volume*sizeof(Probe));
    out.close();
    require(bool(out),"failed to write lighting");
    if(rooms){
        std::ofstream map(dest+".rooms",std::ios::binary);
        map.write(inside.data(),std::streamsize(inside.size()));
        map.close();
        require(bool(map),"failed to write rooms");
    }
    std::cerr<<"Wrote "<<dest<<" in "<<elapsed()<<" s\n";
    return 0;
}
}
int main(int argc,char** argv){
    try {return bake(argc,argv);}
    catch(const std::exception& e){std::cerr<<"baker: "<<e.what()<<'\n';return 1;}
}
