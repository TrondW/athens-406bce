// Cloth for the people of Athens: particles on a real rectangle of wool or linen, hung from
// pins, gathered by a belt and moved by the bodies the game itself shows.
//
// Position-based dynamics with many small steps (Macklin et al. 2019, "Small Steps in Physics
// Simulation"), long-range tethers against stretch (Kim et al. 2012), particle self-collision
// limited by the distance at rest (Mueller 2022), and a signed distance field of the skinned
// body for every frame. No outside code.
//
//   clang++ -O3 -ffast-math -std=c++20 -o out/cloth/cloth pipeline/cloth/cloth.cpp
//   out/cloth/cloth IN OUT        see garments.py for the arrays
#include <dispatch/dispatch.h>
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <future>
#include <map>
#include <memory>
#include <sstream>
#include <string>
#include <vector>
using namespace std;
struct V { float x = 0, y = 0, z = 0; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V &operator+=(V &a, V b) { a.x += b.x; a.y += b.y; a.z += b.z; return a; }
static inline V &operator-=(V &a, V b) { a.x -= b.x; a.y -= b.y; a.z -= b.z; return a; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V unit(V a) { float l = len(a); return l > 1e-12f ? a * (1 / l) : V{0, 1, 0}; }
static inline V mix(V a, V b, float t) { return a + (b - a) * t; }

struct File {
  map<string, vector<char>> data;
  map<string, char> kind;
  explicit File(const char *path) {
    ifstream in(path, ios::binary);
    if (!in) { fprintf(stderr, "no input %s\n", path); exit(1); }
    string line;
    vector<pair<string, size_t>> order;
    while (getline(in, line) && line != "END") {
      stringstream s(line); string n, k; size_t c; s >> n >> k >> c;
      kind[n] = k[0]; order.push_back({n, c * 4});
    }
    for (auto &[n, b] : order) { data[n].resize(b); in.read(data[n].data(), b); }
  }
  const float *f(const string &n) const { need(n); return (const float *)data.at(n).data(); }
  const int *i(const string &n) const { need(n); return (const int *)data.at(n).data(); }
  size_t count(const string &n) const { return data.count(n) ? data.at(n).size() / 4 : 0; }
  float one(const string &n, float d) const { return data.count(n) ? kind.at(n) == 'i' ? (float)*(const int *)data.at(n).data() : *(const float *)data.at(n).data() : d; }
  void need(const string &n) const { if (!data.count(n)) { fprintf(stderr, "missing %s\n", n.c_str()); exit(1); } }
};

/// Distance to the posed skin on a grid, less than nothing inside, and the nearest skin point.
struct Field {
  shared_ptr<Field> web;  // what spans the gap between the thighs
  static constexpr float H = .0115f, BAND = .042f;
  int nx, ny, nz; V o; vector<float> d; vector<int> near; vector<V> v, n;
  size_t at(int x, int y, int z) const { return (size_t)z * nx * ny + (size_t)y * nx + x; }
  void build(const vector<V> &p, const vector<V> &n, const int *tri, size_t T) {
    this->n = n;
    V lo{9, 9, 9}, hi{-9, -9, -9};
    for (size_t i = 0; i < 3 * T; i++) { V q = p[tri[i]]; lo = {min(lo.x, q.x), min(lo.y, q.y), min(lo.z, q.z)}; hi = {max(hi.x, q.x), max(hi.y, q.y), max(hi.z, q.z)}; }
    float m = BAND + 2 * H; o = lo - V{m, m, m};
    nx = (int)((hi.x - lo.x + 2 * m) / H) + 2; ny = (int)((hi.y - lo.y + 2 * m) / H) + 2; nz = (int)((hi.z - lo.z + 2 * m) / H) + 2;
    size_t N = (size_t)nx * ny * nz;
    vector<float> best(N, 1e9f); vector<int8_t> sign(N, 0); near.assign(N, -1); d.assign(N, BAND);
    for (size_t t = 0; t < T; t++) {
      int ia = tri[3 * t], ib = tri[3 * t + 1], ic = tri[3 * t + 2];
      V a = p[ia], b = p[ib], c = p[ic], ab = b - a, ac = c - a;
      V l{min({a.x, b.x, c.x}), min({a.y, b.y, c.y}), min({a.z, b.z, c.z})}, h{max({a.x, b.x, c.x}), max({a.y, b.y, c.y}), max({a.z, b.z, c.z})};
      int x0 = max(0, (int)((l.x - BAND - o.x) / H)), x1 = min(nx - 1, (int)((h.x + BAND - o.x) / H) + 1);
      int y0 = max(0, (int)((l.y - BAND - o.y) / H)), y1 = min(ny - 1, (int)((h.y + BAND - o.y) / H) + 1);
      int z0 = max(0, (int)((l.z - BAND - o.z) / H)), z1 = min(nz - 1, (int)((h.z + BAND - o.z) / H) + 1);
      V flat = unit(cross(ab, ac));
      for (int z = z0; z <= z1; z++) for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
        V q{o.x + x * H, o.y + y * H, o.z + z * H}, aq = q - a;
        float off = dot(aq, flat); size_t k = at(x, y, z);
        if (off * off >= best[k] || fabsf(off) > BAND) continue;
        // Closest point of a triangle (Ericson 2005).
        float d1 = dot(ab, aq), d2 = dot(ac, aq), u, w;
        V bq = q - b, cq = q - c;
        float d3 = dot(ab, bq), d4 = dot(ac, bq), d5 = dot(ab, cq), d6 = dot(ac, cq), va = d3 * d6 - d5 * d4, vb = d5 * d2 - d1 * d6, vc = d1 * d4 - d3 * d2;
        if (d1 <= 0 && d2 <= 0) u = w = 0;
        else if (d3 >= 0 && d4 <= d3) u = 1, w = 0;
        else if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3), w = 0;
        else if (d6 >= 0 && d5 <= d6) u = 0, w = 1;
        else if (vb <= 0 && d2 >= 0 && d6 <= 0) u = 0, w = d2 / (d2 - d6);
        else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) w = (d4 - d3) / ((d4 - d3) + (d5 - d6)), u = 1 - w;
        else { float s = 1 / (va + vb + vc); u = vb * s; w = vc * s; }
        V r = q - (a + ab * u + ac * w); float e = dot(r, r);
        if (e >= best[k]) continue;
        best[k] = e;
        V m = n[ia] * (1 - u - w) + n[ib] * u + n[ic] * w;
        sign[k] = dot(r, m) >= 0 ? 1 : -1; near[k] = u > .5f ? ib : w > .5f ? ic : ia;
      }
    }
    // Everything the band does not reach is outside if the corner of the box can see it.
    vector<int8_t> out(N, 0); vector<size_t> todo{0}; out[0] = 1;
    while (!todo.empty()) {
      size_t k = todo.back(); todo.pop_back(); int x = k % nx, y = (k / nx) % ny, z = k / ((size_t)nx * ny);
      const int step[6][3] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}};
      for (auto &s : step) {
        int X = x + s[0], Y = y + s[1], Z = z + s[2];
        if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
        size_t j = at(X, Y, Z); if (out[j] || sign[j] < 0) continue; out[j] = 1; todo.push_back(j);
      }
    }
    for (size_t k = 0; k < N; k++) d[k] = best[k] < 1e8f ? sign[k] * min(BAND, sqrtf(best[k])) : out[k] ? BAND : -BAND;
    v = p;
  }
  /// The skin point nearest to p, -1 where none is within the band.
  int skin(V p) const {
    int x = (int)lroundf((p.x - o.x) / H), y = (int)lroundf((p.y - o.y) / H), z = (int)lroundf((p.z - o.z) / H);
    return x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? -1 : near[at(x, y, z)];
  }
  bool read(V p, float &dist, V &g, int &who) const {
    float fx = (p.x - o.x) / H, fy = (p.y - o.y) / H, fz = (p.z - o.z) / H;
    int x = (int)floorf(fx), y = (int)floorf(fy), z = (int)floorf(fz);
    if (x < 0 || y < 0 || z < 0 || x >= nx - 1 || y >= ny - 1 || z >= nz - 1) return false;
    fx -= x; fy -= y; fz -= z;
    const float *q = &d[at(x, y, z)]; size_t Y = nx, Z = (size_t)nx * ny;
    float a = q[0], b = q[1], c = q[Y], e = q[Y + 1], f = q[Z], h = q[Z + 1], i = q[Z + Y], j = q[Z + Y + 1];
    if (min({a, b, c, e, f, h, i, j}) > .03f) return false;
    float x00 = a + (b - a) * fx, x10 = c + (e - c) * fx, x01 = f + (h - f) * fx, x11 = i + (j - i) * fx;
    float y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy;
    dist = y0 + (y1 - y0) * fz;
    g.x = ((b - a) * (1 - fy) + (e - c) * fy) * (1 - fz) + ((h - f) * (1 - fy) + (j - i) * fy) * fz;
    g.y = (x10 - x00) * (1 - fz) + (x11 - x01) * fz;
    g.z = y1 - y0;
    who = near[at(x + (fx > .5f), y + (fy > .5f), z + (fz > .5f))];
    return true;
  }
};

int main(int argc, char **argv) {
  if (argc < 3) return 1;
  File in(argv[1]);
  const size_t N = in.count("pos") / 3, M = in.count("rest"), T = in.count("tri") / 3, F = in.count("rowA");
  vector<V> p((const V *)in.f("pos"), (const V *)in.f("pos") + N), v(N), q(N), nrm(N);
  const V *uv = (const V *)in.f("cloth");  // metres on the loom: along, up, sheet number
  vector<float> w(in.f("w"), in.f("w") + N), rad(in.f("rad"), in.f("rad") + N);
  const int *con = in.i("con"), *tri = in.i("tri"); const float *rest = in.f("rest"), *comp = in.f("comp");
  const int S = (int)in.one("substeps", 20); const float dt = 1.f / 60 / S;
  const float gap = in.one("gap", .005f), mu = in.one("friction", .45f), sigma = in.one("weight", .28f), rub = in.one("rub", .05f), cling = in.one("cling", .02f);

  // The body.
  const size_t B = in.count("bodyRest") / 3, BT = in.count("bodyTri") / 3, J = (size_t)in.one("joints", 80);
  const V *br = (const V *)in.f("bodyRest"), *bn = (const V *)in.f("bodyNormal"); const int *bi = in.i("bodyJoint"); const float *bw = in.f("bodyWeight"), *mat = in.f("pose");
  const int *rowA = in.i("rowA"), *rowB = in.i("rowB"); const float *blend = in.f("blend"), *calm = in.f("calm"), *wind = in.f("wind"); const int *keep = in.i("keep");
  const float *swell = in.count("swell") ? in.f("swell") : nullptr;  // how far each skin point is let out, for the layer beneath
  auto bones = [&](size_t f) { vector<float> m(J * 12); for (size_t k = 0; k < J * 12; k++) m[k] = mat[rowA[f] * J * 12 + k] * (1 - blend[f]) + mat[rowB[f] * J * 12 + k] * blend[f]; return m; };
  auto put = [&](const vector<float> &m, V a, const int *j, const float *s, bool point) {
    V r; for (int k = 0; k < 4; k++) if (s[k] > 0) { const float *e = &m[j[k] * 12]; float o = point ? 1.f : 0.f;
      r += V{e[0] * a.x + e[1] * a.y + e[2] * a.z + e[3] * o, e[4] * a.x + e[5] * a.y + e[6] * a.z + e[7] * o, e[8] * a.x + e[9] * a.y + e[10] * a.z + e[11] * o} * s[k]; }
    return r;
  };
  const float *belly = in.count("barrel") ? in.f("barrel") : nullptr, seat = in.one("barrelTop", 0);
  const int *hands = in.count("handsOff") ? in.i("handsOff") : nullptr;  // moments in which a swinging hand may not take the skirt with it
  auto make = [&](size_t f) {
    auto m = bones(f); vector<V> a(B), n(B);
    for (size_t i = 0; i < B; i++) { n[i] = unit(put(m, bn[i], bi + 4 * i, bw + 4 * i, false)); a[i] = put(m, br[i], bi + 4 * i, bw + 4 * i, true) + (swell ? n[i] * swell[i] : V{}); }
    auto g = make_shared<Field>(); g->build(a, n, in.i("bodyTri"), hands && hands[f] ? BT - (size_t)in.one("handTris", 0) : BT);
    if (in.count("webTri")) {
      const size_t W = in.count("webRest") / 3; vector<V> x(W), y(W); const V *wr = (const V *)in.f("webRest"), *wn = (const V *)in.f("webNormal"); const int *wj = in.i("webJoint"); const float *ww = in.f("webWeight");
      for (size_t i = 0; i < W; i++) { x[i] = put(m, wr[i], wj + 4 * i, ww + 4 * i, true); y[i] = unit(put(m, wn[i], wj + 4 * i, ww + 4 * i, false)); }
      g->web = make_shared<Field>(); g->web->build(x, y, in.i("webTri"), in.count("webTri") / 3);
    }
    return g;
  };
  // Repeated steps of a walk share their fields.
  typedef shared_future<shared_ptr<Field>> Later;
  map<tuple<int, int, int>, Later> made; map<size_t, Later> next;
  auto field = [&](size_t f) -> Later {
    f = min(f, F - 1); auto key = make_tuple(rowA[f], rowB[f], (int)lroundf(blend[f] * 1e4f) * 2 + (hands && hands[f] ? 1 : 0));
    auto i = made.find(key); if (i != made.end()) return i->second;
    if (made.size() > 130) made.clear();
    return made[key] = async(launch::async, make, f).share();
  };

  // Pins and belt follow the body; tethers stop long hangs from stretching.
  const size_t K = in.count("pin"), Q = in.count("tether") / 2, L = in.count("belt");
  const int *pin = K ? in.i("pin") : nullptr, *pj = K ? in.i("pinJoint") : nullptr; const float *pw = K ? in.f("pinWeight") : nullptr, *pon = K ? in.f("pinOn") : nullptr, *poff = K ? in.f("pinOff") : nullptr; const V *pp = K ? (const V *)in.f("pinRest") : nullptr;
  const float *phold = K ? in.f("pinHold") : nullptr;
  const int *tet = Q ? in.i("tether") : nullptr; const float *tl = Q ? in.f("tetherLength") : nullptr;
  const int *belt = L ? in.i("belt") : nullptr, *bj = L ? in.i("beltJoint") : nullptr; const float *bbw = L ? in.f("beltWeight") : nullptr; const float tie0 = in.one("tieFrom", .1f), tie1 = in.one("tieTo", .8f), snug = in.one("snug", .011f), beltY = in.one("beltY", 1.02f);
  const float *turn = in.count("beltTurn") ? in.f("beltTurn") : nullptr;
  vector<V> beltAt(L); bool tied = false;

  // Hands that lead points of the cloth along a path, and latches that keep them where they came to lie.
  const size_t HN = in.count("hand"), LN = in.count("latch");
  const int *hand = HN ? in.i("hand") : nullptr; const float *hon = HN ? in.f("handOn") : nullptr, *hoff = HN ? in.f("handOff") : nullptr; const V *path = HN ? (const V *)in.f("handPath") : nullptr;
  const int *latch = LN ? in.i("latch") : nullptr, *lj = LN ? in.i("latchJoint") : nullptr; const float *lw = LN ? in.f("latchWeight") : nullptr, *lon = LN ? in.f("latchOn") : nullptr, *lh = LN ? in.f("latchHold") : nullptr;
  vector<V> latchAt(LN); vector<char> latched(LN, 0);
  auto unpose = [&](const vector<float> &M, V y, const int *j, const float *s) {
    float m[12] = {0}; for (int c = 0; c < 4; c++) for (int e = 0; e < 12; e++) m[e] += M[j[c] * 12 + e] * s[c];
    V x = y - V{m[3], m[7], m[11]}; float a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], g = m[6], h = m[8], i = m[9], k = m[10], D = a * (e * k - g * i) - b * (d * k - g * h) + c * (d * i - e * h);
    return V{((e * k - g * i) * x.x + (c * i - b * k) * x.y + (b * g - c * e) * x.z) / D, ((g * h - d * k) * x.x + (a * k - c * h) * x.y + (c * d - a * g) * x.z) / D, ((d * i - e * h) * x.x + (b * h - a * i) * x.y + (a * e - b * d) * x.z) / D};
  };

  // Constraints in an order that runs down from the pins, in colours so that neighbours never clash.
  // A turned-down top or a mantle lies on the layer beneath: it may never pass to the inner side of it.
  const int *layer = in.count("layer") ? in.i("layer") : nullptr; const float extra = layer ? .006f : 0.f, turnAt = in.one("turnAt", 0), loom = in.one("loom", 99);
  const float Rmax = *max_element(rad.begin(), rad.end()) * 2 + extra, margin = .004f;
  vector<int> pairs; vector<V> was(N);
  auto hash = [&] {
    // Neighbour pairs within reach, found on a hashed grid.
    float cell = Rmax + margin; size_t H = 1; while (H < 2 * N) H *= 2; vector<int> start(H + 1, 0), items(N); vector<uint32_t> key(N);
    auto h = [&](int x, int y, int z) { return ((uint32_t)(x * 92837111) ^ (uint32_t)(y * 689287499) ^ (uint32_t)(z * 283923481)) & (uint32_t)(H - 1); };
    for (size_t i = 0; i < N; i++) { key[i] = h((int)floorf(p[i].x / cell), (int)floorf(p[i].y / cell), (int)floorf(p[i].z / cell)); start[key[i]]++; }
    int sum = 0; for (size_t i = 0; i <= H; i++) { sum += start[i]; start[i] = sum; }
    for (size_t i = 0; i < N; i++) items[--start[key[i]]] = (int)i;
    pairs.clear();
    for (size_t i = 0; i < N; i++) {
      int X = (int)floorf(p[i].x / cell), Y = (int)floorf(p[i].y / cell), Z = (int)floorf(p[i].z / cell); uint32_t seen[27]; int ns = 0;
      for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) {
        uint32_t k = h(X + a, Y + b, Z + c); bool dup = false; for (int s = 0; s < ns; s++) dup |= seen[s] == k; if (dup) continue; seen[ns++] = k;
        for (int s = start[k]; s < start[k + 1]; s++) { int j = items[s]; if (j <= (int)i) continue;
          V d = p[i] - p[j]; float r = rad[i] + rad[j] + margin + (layer && layer[i] != layer[j] ? extra : 0.f); if (dot(d, d) < r * r) { pairs.push_back((int)i); pairs.push_back(j); } }
      }
    }
    was = p;
  };
  FILE *out = fopen(argv[2], "wb"); int kept = 0; auto t0 = chrono::steady_clock::now(); size_t rebuilt = 0;
  const int *state = in.count("state") ? in.i("state") : nullptr; vector<V> heldP, heldV;  // 1: remember this moment, 2: go back to it
  for (size_t f = 0; f + 1 < F || f < F; f++) {
    if (state && state[f] == 2) { p = heldP; v = heldV; hash(); }
    auto a = field(f), b = field(state && f + 1 < F && state[f + 1] == 2 ? f : f + 1); for (size_t k = 2; k < 6; k++) field(f + k);
    shared_ptr<Field> A = a.get(), C = b.get(); auto mA = bones(f), mB = bones(state && f + 1 < F && state[f + 1] == 2 ? f : min(f + 1, F - 1)); float time = f / 60.f;
    fill(nrm.begin(), nrm.end(), V{});
    for (size_t t = 0; t < T; t++) { int i = tri[3 * t], j = tri[3 * t + 1], k = tri[3 * t + 2]; V n = cross(p[j] - p[i], p[k] - p[i]); nrm[i] += n; nrm[j] += n; nrm[k] += n; }
    for (V &n : nrm) n = unit(n);
    const float damp = expf(-calm[f] * dt), soft = in.count("soft") > 0, vmax = in.count("fast") ? in.one("fast", 3) : min(6.f, .25f * *min_element(rad.begin(), rad.end()) / dt); const V air{wind[3 * f], wind[3 * f + 1], wind[3 * f + 2]};
    for (int s = 0; s < S; s++) {
      const float u = (s + 1.f) / S, now = time + u / 60;
      for (size_t i = 0; i < N; i++) {
        V r = v[i] - air; float n = dot(r, nrm[i]); v[i] -= nrm[i] * (n * min(1.f, .72f * fabsf(n) / sigma * dt)); v[i] -= (v[i] - air) * (.12f / sigma * dt);
        v[i].y -= 9.81f * dt; v[i] = v[i] * damp; float l = len(v[i]); if (l > vmax) v[i] = v[i] * (vmax / l);
        q[i] = p[i]; if (w[i] > 0) p[i] += v[i] * dt;
      }
      for (size_t m = 0; m < M; m++) {
        int i = con[2 * m], j = con[2 * m + 1]; float wi = w[i], wj = w[j], W = wi + wj; if (W == 0) continue;
        V d = p[i] - p[j]; float l = len(d); if (l < 1e-9f) continue; float c = l - rest[m], al = comp[m];
        if (al < 0) { if (c > 0) continue; al = -al; }  // only ever pushes apart
        d = d * (c / l / (W + al / (dt * dt))); p[i] -= d * wi; p[j] += d * wj;
      }
      for (size_t k = 0; k < Q; k++) { int i = tet[2 * k], j = tet[2 * k + 1]; V d = p[i] - p[j]; float l = len(d); if (l > tl[k]) p[i] -= d * ((l - tl[k]) / l * .8f); }
      for (size_t k = 0; k < K; k++) if (now >= pon[k] && now < poff[k]) {
        V g = mix(put(mA, pp[k], pj + 4 * k, pw + 4 * k, true), put(mB, pp[k], pj + 4 * k, pw + 4 * k, true), u); float h = phold[k] * min(1.f, (now - pon[k]) / .35f); p[pin[k]] += (g - p[pin[k]]) * h;
      }
      if (L) {
        if (now < tie1) {
          // Drawing the belt tight.
          float t = clamp((now - tie0) / (tie1 - tie0), 0.f, 1.f), far = .30f * (1 - t) * (1 - t) + snug;
          for (size_t k = 0; k < L; k++) {
            V &x = p[belt[k]]; x.y += (beltY - x.y) * .2f; float d1, d2; V g1, g2; int w1;
            if (now < tie0) continue;
            V to{x.x, 0, x.z - .012f}; float r = len(to);
            if (turn && r > 1e-4f) {  // she spreads the gathers evenly round her waist
              float a = turn[k] - atan2f(to.x, to.z); a -= 6.2831853f * roundf(a / 6.2831853f); float go = clamp(a * r, -.45f * dt, .45f * dt); x += V{to.z, 0, -to.x} * (go / r); to = V{x.x, 0, x.z - .012f};
            }
            bool h1 = A->read(x, d1, g1, w1); if (h1 && d1 <= far) continue;
            (void)d2; (void)g2; float step = min(r * .5f, .9f * dt); if (h1) step = min(step, d1 - far); x -= to * (step / max(r, 1e-6f));
          }
        } else {
          if (!tied) {
            tied = true;  // from here on the gathers sit where the belt caught them
            for (size_t k = 0; k < L; k++) {
              beltAt[k] = unpose(mB, p[belt[k]], bj + 4 * k, bbw + 4 * k);
            }
          }
          for (size_t k = 0; k < L; k++) { V g = mix(put(mA, beltAt[k], bj + 4 * k, bbw + 4 * k, true), put(mB, beltAt[k], bj + 4 * k, bbw + 4 * k, true), u); p[belt[k]] += (g - p[belt[k]]) * .55f; }
        }
      }
      for (size_t k = 0; k < HN; k++) if (now >= hon[k] && now < hoff[k]) { V g = mix(path[f * HN + k], path[min(f + 1, F - 1) * HN + k], u), &x = p[hand[k]]; x += (g - x) * .5f; }
      for (size_t k = 0; k < LN; k++) if (now >= lon[k]) {
        if (!latched[k]) { latched[k] = 1; latchAt[k] = unpose(mB, p[latch[k]], lj + 4 * k, lw + 4 * k); }
        V g = mix(put(mA, latchAt[k], lj + 4 * k, lw + 4 * k, true), put(mB, latchAt[k], lj + 4 * k, lw + 4 * k, true), u); p[latch[k]] += (g - p[latch[k]]) * lh[k];
      }
      // Cloth on cloth.
      if (s % 3 == 0) { float most = 0; for (size_t i = 0; i < N; i++) { V d = p[i] - was[i]; most = max(most, dot(d, d)); } if (most > margin * margin * .16f || (f == 0 && s == 0)) { hash(); rebuilt++; } }
      for (size_t k = 0; k < pairs.size(); k += 2) {
        int i = pairs[k], j = pairs[k + 1]; V d = p[i] - p[j]; float r = rad[i] + rad[j], e = dot(d, d);
        if (layer && layer[i] != layer[j]) {
          // Only the piece that lies over its own counterpart: in a deep pleat other plies come as near from the wrong side.
          int o = layer[i] > layer[j] ? i : j, b = i + j - o; float x = fabsf(uv[i].x - uv[j].x), y = uv[o].y + uv[b].y - 2 * turnAt; if (x > loom * .5f) x = loom - x;
          if (uv[o].y - turnAt > .03f && x < .03f && fabsf(y) < .05f && e < (r + extra) * (r + extra)) {
            float out = dot(p[o] - p[b], nrm[b]);
            if (out < r * .3f) { float W = w[i] + w[j]; if (W == 0) continue; V c = nrm[b] * (min(r * .5f - out, .0015f) * .5f / W); p[o] += c * w[o]; p[b] -= c * w[b]; continue; }
          }
        }
        if (e >= r * r || e < 1e-14f) continue;
        if (uv[i].z == uv[j].z) { float x = uv[i].x - uv[j].x, y = uv[i].y - uv[j].y, R = sqrtf(x * x + y * y); if (R < r) r = R * .96f; if (e >= r * r) continue; }
        float W = w[i] + w[j]; if (W == 0) continue; float l = sqrtf(e); V c = d * ((r - l) / l / W); p[i] += c * w[i]; p[j] -= c * w[j];
        V di = p[i] - q[i], dj = p[j] - q[j], m = (di + dj) * .5f; if (w[i] > 0) p[i] += (m - di) * rub; if (w[j] > 0) p[j] += (m - dj) * rub;
      }
      // Cloth on skin and on the ground.
      auto hold = [&](const Field &A, const Field &C, V &x, V &from, float thick) {
        // A shin in full stride goes further in one picture than it is thick. So the cloth is held against the
        // limb where the limb is now: both fields are read in the frame of the piece of skin that is near.
        int near1 = A.skin(x), near2 = C.skin(x);
        for (int turn = 0; turn < 2; turn++) {
          int who = turn ? near2 : near1; if (who < 0) continue;
          V far = C.v[who] - A.v[who];
          if (turn && near1 >= 0) { V e = far - (C.v[near1] - A.v[near1]); if (dot(e, e) < 1e-6f) continue; }
          float d1, d2; V g1, g2; int w1, w2; bool h1 = A.read(x - far * u, d1, g1, w1), h2 = C.read(x + far * (1 - u), d2, g2, w2);
          if (!h1 && !h2) continue;
          float d = h1 && h2 ? d1 + (d2 - d1) * u : h1 ? d1 : d2; V g = h1 && h2 ? mix(g1, g2, u) : h1 ? g1 : g2; float h = gap + max(0.f, thick - .004f) * .5f;
          if (d >= h) continue;
          g = unit(g); float push = min(h - d, .010f); x += g * push;
          V r = x - from - far * (1.f / S), t = r - g * dot(r, g); float l = len(t);
          if (l > 1e-9f) x -= t * min(1.f, mu * push / l + cling);
          // Skin carries the cloth along and does not throw it: whatever the push gave beyond the limb's own
          // speed is taken off again.
          if (soft) { float more = dot(x - from, g) - max(0.f, dot(far, g) / S); if (more > 0) from += g * min(more, push); }
        }
      };
      auto contact = [&](size_t from, size_t to) {
        for (size_t i = from; i < to; i++) if (w[i] > 0) {
          if (A->web) hold(*A->web, *C->web, p[i], q[i], rad[i]);
          hold(*A, *C, p[i], q[i], rad[i]);
          if (belly && belly[f] > .02f) {
            // The horse under a rider: a barrel along his way.
            V &x = p[i]; float cy = seat - belly[f], e = sqrtf(x.x * x.x + (x.y - cy) * (x.y - cy)), far = belly[f] + gap; if (x.z > -.85f && x.z < .8f && e < far && e > 1e-5f) { float k = far / e; k = min(k, 1 + .010f / e); V o = x; x.x *= k; x.y = cy + (x.y - cy) * k; q[i] += x - o; V r = x - q[i]; x -= r * .1f; }
          }
          if (p[i].y < .004f) { p[i].y = .004f; V r = p[i] - q[i]; p[i].x -= r.x * .6f; p[i].z -= r.z * .6f; }
        }
      };
      auto *run = &contact; const size_t parts = 6, all = N;
      dispatch_apply(parts, dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^(size_t k) { (*run)(all * k / parts, all * (k + 1) / parts); });
      // A shin must not part the threads: points slip off to either side of it and only the thread between them
      // crosses the leg. So no thread gives more than a quarter, and a strained one is itself kept out of the skin.
      for (size_t m = 0; m < M; m++) if (comp[m] >= 0 && comp[m] < 1e-6f) {
        int i = con[2 * m], j = con[2 * m + 1]; float W = w[i] + w[j]; if (W == 0) continue;
        V d = p[j] - p[i]; float most = rest[m] * 1.25f, e = dot(d, d); if (e < most * most) continue;
        float l = sqrtf(e); V c = d * (.8f * (l - most) / l / W); p[i] += c * w[i]; p[j] -= c * w[j];
        V mid = (p[i] + p[j]) * .5f, x = mid, from = (q[i] + q[j]) * .5f;
        V was_ = from; if (A->web) hold(*A->web, *C->web, x, from, rad[i]);
        hold(*A, *C, x, from, rad[i]); from = from - was_;
        if (w[i] > 0) q[i] += from; if (w[j] > 0) q[j] += from;
        V out = x - mid; if (w[i] > 0) p[i] += out; if (w[j] > 0) p[j] += out;
      }
      for (size_t i = 0; i < N; i++) v[i] = (p[i] - q[i]) * (1 / dt);
    }
    if (keep[f] >= 0) { fwrite(p.data(), 12, N, out); fflush(out); kept++; }
    if (state && state[f] == 1) { heldP = p; heldV = v; }
    if (f % 60 == 59) {
      double e = 0, most = 0; size_t c = 0; for (size_t m = 0; m < M; m++) if (comp[m] >= 0 && comp[m] < 1e-6f) { double x = len(p[con[2 * m]] - p[con[2 * m + 1]]) / rest[m] - 1; e += fabs(x); most = max(most, x); c++; }
      double speed = 0; for (V &x : v) speed += len(x); float inside = 0; int deep = 0; for (size_t i = 0; i < N; i++) { float d; V g; int k; if (C->read(p[i], d, g, k) && d < 0) { deep++; inside = min(inside, d); } }
      printf("%5.1f s  stretch %.3f most %.2f  speed %.3f  inside %d %.1f mm  pairs %zu  took %.0f s\n", (f + 1) / 60., e / max<size_t>(1, c), most, speed / N, deep, inside * 1000, pairs.size() / 2, chrono::duration<double>(chrono::steady_clock::now() - t0).count()); fflush(stdout);
    }
  }
  fclose(out); printf("kept %d frames of %zu points, %zu hashes\n", kept, N, rebuilt);
}
