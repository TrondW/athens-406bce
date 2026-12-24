// How much sky each point of a garment sees, and from which side: rays against the cloth and the body in it.
//   clang++ -O3 -ffast-math -std=c++20 -o out/cloth/light pipeline/cloth/light.cpp
//   light IN OUT   IN: int N, T, B, C; N positions, N normals; T cloth triangles; B body points; C body triangles.
//                  OUT: N × (x, y, z, open): the mean open direction and the open share of the hemisphere.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <future>
#include <vector>
using namespace std;
struct V { float x, y, z; };
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V unit(V a) { float l = sqrtf(dot(a, a)); return l > 1e-12f ? a * (1 / l) : V{0, 1, 0}; }
struct Node { V lo, hi; int left, count; };
int main(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); int h[4]; fread(h, 4, 4, f); const int N = h[0], T = h[1], B = h[2], C = h[3];
  vector<V> p(N + B), n(N); vector<int> t(3 * (T + C));
  fread(p.data(), 12, N, f); fread(n.data(), 12, N, f); fread(t.data(), 12, T, f); fread(p.data() + N, 12, B, f); fread(t.data() + 3 * T, 12, C, f); fclose(f);
  for (int i = 3 * T; i < 3 * (T + C); i++) t[i] += N;
  const int M = T + C; vector<int> order(M); vector<V> mid(M); vector<Node> nodes; nodes.reserve(2 * M);
  for (int i = 0; i < M; i++) { order[i] = i; mid[i] = (p[t[3 * i]] + p[t[3 * i + 1]] + p[t[3 * i + 2]]) * (1 / 3.f); }
  auto build = [&](auto &self, int a, int b) -> int {
    int me = (int)nodes.size(); nodes.push_back({}); V lo{9, 9, 9}, hi{-9, -9, -9}, l = lo, u = hi;
    for (int i = a; i < b; i++) { for (int k = 0; k < 3; k++) { V q = p[t[3 * order[i] + k]]; lo = {min(lo.x, q.x), min(lo.y, q.y), min(lo.z, q.z)}; hi = {max(hi.x, q.x), max(hi.y, q.y), max(hi.z, q.z)}; } V q = mid[order[i]]; l = {min(l.x, q.x), min(l.y, q.y), min(l.z, q.z)}; u = {max(u.x, q.x), max(u.y, q.y), max(u.z, q.z)}; }
    nodes[me].lo = lo; nodes[me].hi = hi;
    if (b - a <= 4) { nodes[me].left = a; nodes[me].count = b - a; return me; }
    V d = u - l; int m = (a + b) / 2; auto key = [&](int i) { return d.x >= d.y && d.x >= d.z ? mid[i].x : d.y >= d.z ? mid[i].y : mid[i].z; };
    nth_element(order.begin() + a, order.begin() + m, order.begin() + b, [&](int i, int j) { return key(i) < key(j); });
    self(self, a, m); int r = self(self, m, b); nodes[me].left = r; nodes[me].count = 0; return me;
  };
  build(build, 0, M);
  const float FAR = .30f; const int S = 128;
  auto hit = [&](V o, V d) {
    V inv{1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)}; int stack[64], top = 0; stack[top++] = 0; float best = FAR;
    while (top) {
      int i = stack[--top]; const Node &k = nodes[i];
      float x0 = (k.lo.x - o.x) * inv.x, x1 = (k.hi.x - o.x) * inv.x, y0 = (k.lo.y - o.y) * inv.y, y1 = (k.hi.y - o.y) * inv.y, z0 = (k.lo.z - o.z) * inv.z, z1 = (k.hi.z - o.z) * inv.z;
      float a = max({min(x0, x1), min(y0, y1), min(z0, z1), 0.f}), b = min({max(x0, x1), max(y0, y1), max(z0, z1), best}); if (a > b) continue;
      if (!k.count) { stack[top++] = k.left; stack[top++] = i + 1; continue; }
      for (int j = k.left; j < k.left + k.count; j++) { const int *q = &t[3 * order[j]]; V e = p[q[1]] - p[q[0]], g = p[q[2]] - p[q[0]], c = cross(d, g); float D = dot(e, c); if (fabsf(D) < 1e-14f) continue;
        V s = o - p[q[0]]; float u = dot(s, c) / D; if (u < 0 || u > 1) continue; V r = cross(s, e); float v = dot(d, r) / D; if (v < 0 || u + v > 1) continue; float w = dot(g, r) / D; if (w > .0012f && w < best) best = w; }
    }
    return best;
  };
  vector<float> out(4 * N); const int W = 10; vector<future<void>> jobs;
  for (int w = 0; w < W; w++) jobs.push_back(async(launch::async, [&, w] {
    for (int i = w; i < N; i += W) {
      V z = unit(n[i]), x = unit(fabsf(z.y) < .9f ? cross(V{0, 1, 0}, z) : cross(V{1, 0, 0}, z)), y = cross(z, x), sum{0, 0, 0}; float open = 0, turn = i * 2.399963f;
      for (int s = 0; s < S; s++) { float r2 = (s + .5f) / S, r = sqrtf(r2), a = s * 2.399963f + turn; V d = x * (r * cosf(a)) + y * (r * sinf(a)) + z * sqrtf(1 - r2); float e = hit(p[i] + z * .0015f, d) / FAR; e = e >= 1 ? 1 : e * e * .7f; open += e; sum = sum + d * e; }
      V b = unit(sum); out[4 * i] = b.x; out[4 * i + 1] = b.y; out[4 * i + 2] = b.z; out[4 * i + 3] = open / S;
    }
  }));
  for (auto &j : jobs) j.get();
  f = fopen(argv[2], "wb"); fwrite(out.data(), 4, out.size(), f); fclose(f);
}
