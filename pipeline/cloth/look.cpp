// Cloth and body as a quick grey picture: sun with a shadow, open sky by 40 shadow maps. For judging a drape in a second,
// without the page. Reads what look.py writes: int M, then for each mesh int points, int triangles, 3 floats colour (linear),
// points, triangles; then int V and for each view yaw, pitch (degrees), centre x y z, half height; then int wide, high.
//   clang++ -O3 -ffast-math -std=c++20 -o look look.cpp;  look IN OUT.ppm
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <dispatch/dispatch.h>
using namespace std;
struct V { float x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V unit(V a) { float l = sqrtf(dot(a, a)); return l > 1e-12f ? a * (1 / l) : V{0, 1, 0}; }
struct Mesh { vector<V> p, n; vector<int> t; V c; };
struct Cam { V r, u, f, o; float s; int w, h; };  // right, up, towards the lens, middle, pixels per metre
static Cam cam(V dir, V o, float half, int w, int h) { V f = unit(dir), up = fabsf(f.y) > .98f ? V{0, 0, 1} : V{0, 1, 0}, r = unit(cross(up, f)); return {r, cross(f, r), f, o, h / (2 * half), w, h}; }
struct Buf { vector<float> z; vector<int> id; vector<float> b1, b2; };
template <bool full> static void raster(const vector<Mesh> &M, const Cam &c, Buf &B) {
  B.z.assign(c.w * c.h, -1e9f); if (full) { B.id.assign(c.w * c.h, -1); B.b1.assign(c.w * c.h, 0); B.b2.assign(c.w * c.h, 0); }
  int base = 0;
  for (auto &m : M) {
    vector<V> q(m.p.size()); for (size_t i = 0; i < m.p.size(); i++) { V d = m.p[i] - c.o; q[i] = {c.w * .5f + dot(d, c.r) * c.s, c.h * .5f - dot(d, c.u) * c.s, dot(d, c.f)}; }
    for (size_t t = 0; t < m.t.size(); t += 3) {
      V a = q[m.t[t]], b = q[m.t[t + 1]], d = q[m.t[t + 2]]; float A = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x); if (fabsf(A) < 1e-9f) continue; A = 1 / A;
      int x0 = max(0, (int)ceilf(min({a.x, b.x, d.x}) - .5f)), x1 = min(c.w - 1, (int)floorf(max({a.x, b.x, d.x}) - .5f)), y0 = max(0, (int)ceilf(min({a.y, b.y, d.y}) - .5f)), y1 = min(c.h - 1, (int)floorf(max({a.y, b.y, d.y}) - .5f));
      for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
        float X = x + .5f - a.x, Y = y + .5f - a.y, u = (X * (d.y - a.y) - Y * (d.x - a.x)) * A, v = (Y * (b.x - a.x) - X * (b.y - a.y)) * A; if (u < 0 || v < 0 || u + v > 1) continue;
        float z = a.z + u * (b.z - a.z) + v * (d.z - a.z); int k = y * c.w + x; if (z <= B.z[k]) continue; B.z[k] = z; if (full) { B.id[k] = base + (int)t; B.b1[k] = u; B.b2[k] = v; }
      }
    }
    base += (int)m.t.size();
  }
}
int main(int n, char **a) {
  FILE *f = fopen(a[1], "rb"); auto I = [&] { int v; if (fread(&v, 4, 1, f) != 1) exit(1); return v; }; auto F = [&] { float v; if (fread(&v, 4, 1, f) != 1) exit(1); return v; };
  int K = I(); vector<Mesh> M(K); for (auto &m : M) { int p = I(), t = I(); m.c = {F(), F(), F()}; m.p.resize(p); m.t.resize(3 * t); if (fread(m.p.data(), 12, p, f) + fread(m.t.data(), 12, t, f) != (size_t)p + t) return 1;
    m.n.assign(p, {0, 0, 0}); for (size_t i = 0; i < m.t.size(); i += 3) { V N = cross(m.p[m.t[i + 1]] - m.p[m.t[i]], m.p[m.t[i + 2]] - m.p[m.t[i]]); for (int k = 0; k < 3; k++) m.n[m.t[i + k]] = m.n[m.t[i + k]] + N; } for (V &v : m.n) v = unit(v); }
  int W = I(); struct View { V d, o; float half; }; vector<View> views(W); for (auto &v : views) { float yaw = F() * M_PI / 180, pit = F() * M_PI / 180; v.d = {sinf(yaw) * cosf(pit), sinf(pit), cosf(yaw) * cosf(pit)}; v.o = {F(), F(), F()}; v.half = F(); } int w = I(), h = I(); fclose(f);
  // The sun stands high over his left shoulder in front, one more over his right behind for the back views.
  vector<V> L; const int S = 40; for (int i = 0; i < S; i++) { float y = 1 - (i + .5f) / S, r = sqrtf(1 - y * y), p = i * 2.399963f; L.push_back({r * cosf(p), y, r * sinf(p)}); } L.push_back(unit({.75f, .85f, .75f})); L.push_back(unit({-.75f, .85f, -.75f})); L.push_back(unit({0, -1, .1f}));
  const int R = 1100; vector<Cam> lc; for (V d : L) lc.push_back(cam(d, {0, .85f, 0}, 1.05f, R, R)); vector<Buf> lb(L.size()); auto *pb = &lb; auto *pc = &lc; auto *pm = &M;
  dispatch_queue_t q = dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0); dispatch_semaphore_t four = dispatch_semaphore_create(4); (void)four;
  dispatch_apply(4, q, ^(size_t j) { for (size_t i = j; i < pb->size(); i += 4) raster<false>(*pm, (*pc)[i], (*pb)[i]); });
  vector<unsigned char> img(3 * w * W * h, 40); vector<int> own; vector<pair<int, int>> tri; for (int k = 0; k < K; k++) for (size_t t = 0; t < M[k].t.size(); t += 3) tri.push_back({k, (int)t});
  auto *pi = &img; auto *pt = &tri; auto *pv = &views;
  dispatch_apply(4, q, ^(size_t j) { for (int v = (int)j; v < W; v += 4) {
    auto &vw = (*pv)[v]; Cam c = cam(vw.d, vw.o, vw.half, w, h); Buf b; raster<true>(*pm, c, b); V sun = dot(vw.d, L[S]) > -.2f ? L[S] : L[S + 1]; int si = dot(vw.d, L[S]) > -.2f ? S : S + 1;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int k = y * w + x; if (b.id[k] < 0) continue; auto [mi, t] = (*pt)[b.id[k] / 3]; auto &m = (*pm)[mi]; float u = b.b1[k], s = b.b2[k]; int A = m.t[t], B = m.t[t + 1], C = m.t[t + 2];
      V p = m.p[A] * (1 - u - s) + m.p[B] * u + m.p[C] * s, N = unit(m.n[A] * (1 - u - s) + m.n[B] * u + m.n[C] * s); if (dot(N, vw.d) < 0) N = N * -1; float e = 0;
      auto open = [&](int i) { float nl = dot(N, L[i]); if (nl <= 0) return 0.f; const Cam &l = lc[i]; V d = p + N * .003f - l.o; float X = l.w * .5f + dot(d, l.r) * l.s, Y = l.h * .5f - dot(d, l.u) * l.s; int ix = (int)X, iy = (int)Y; if (ix < 0 || iy < 0 || ix >= l.w || iy >= l.h) return nl; return lb[i].z[iy * l.w + ix] > dot(d, l.f) + .003f ? 0.f : nl; };
      for (int i = 0; i < S; i++) e += open(i) * 2 / S; float amb = .42f * e + .10f + .06f * max(0.f, -N.y), sn = 2.1f * open(si); (void)sun;
      float col[3] = {m.c.x * (sn * 1.04f + amb * .95f), m.c.y * (sn + amb), m.c.z * (sn * .92f + amb * 1.08f)}; for (int q = 0; q < 3; q++) { float z = col[q] * .62f; z = z / (1 + .25f * z); (*pi)[3 * (y * w * W + v * w + x) + q] = (unsigned char)(255 * powf(min(1.f, z), 1 / 2.2f)); }
    } } });
  FILE *o = fopen(a[2], "wb"); fprintf(o, "P6 %d %d 255\n", w * W, h); fwrite(img.data(), 1, img.size(), o); fclose(o);
}
