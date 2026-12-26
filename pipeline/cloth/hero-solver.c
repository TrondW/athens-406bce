// The inner loops of src/game/hero-cloth-solver.js: cloth as points and threads, in small steps, four numbers at a time.
//
//   node pipeline/cloth/hero-solver.mjs        → assets/dress/hero-solver.wasm (clang alone, no linker, no library)
//
// One file, no static data, no library: so what clang writes can be used as it is, without the sections that are for a
// linker. JavaScript owns the memory: it lays the arrays, writes their places into struct Cloth (same order there, FIELDS)
// and calls run(). Places are vectors of four, the fourth is 0.
typedef float v4 __attribute__((vector_size(16)));
typedef unsigned short u16;
typedef unsigned char u8;
#define EXPORT(name) __attribute__((export_name(#name)))
#define ROW 17
static inline float dot(v4 a, v4 b) { v4 m = a * b; return m[0] + m[1] + m[2]; }
static inline v4 all(float f) { return (v4){f, f, f, f}; }
static inline v4 cross(v4 a, v4 b) { return __builtin_shufflevector(a, a, 1, 2, 0, 3) * __builtin_shufflevector(b, b, 2, 0, 1, 3) - __builtin_shufflevector(a, a, 2, 0, 1, 3) * __builtin_shufflevector(b, b, 1, 2, 0, 3); }
static inline float root(float a) { return __builtin_sqrtf(a); }
static inline float mag(float a) { return __builtin_fabsf(a); }
static inline float least(float a, float b) { return a < b ? a : b; }
static inline float most(float a, float b) { return a > b ? a : b; }
/// Which way round, 0 to 16 without a circle: 0 along u, 4 along v.
static inline float side(float u, float v) { float s = mag(u) + mag(v); if (s < 1e-9f) return 0; float q = v / s, a = 4 * (u >= 0 ? (v >= 0 ? q : 4 + q) : 2 - q); return a >= 16 ? a - 16 : a; }
static inline float wave(float a) { a *= .15915494f; a -= __builtin_floorf(a + .5f); float s = 8 * a - 16 * a * mag(a); return s * (.775f + .225f * mag(s)); }

typedef struct { u16 a, b; float len, fa, fb; } Link;          // len: square of the length; fa, fb: what of a pull each end takes
typedef struct { u16 i, to; float len; } Tether;
typedef struct { v4 now[4], old[4], at[4]; float *table; int rows, count; float L, from, scale, top, inward, rub; u16 *ids; float *gap; float swell, *over; } Limb;  // origin, axis, forward, side; over: for each point how far it belongs on the front of this limb, and how far aside and ahead it lies there at rest

typedef struct {
  int n; v4 *P, *Q, *V, *A, *T, *O, *N, *lift; float *stray, *calm, *length, *weight;       // length: thread from the belt down to it
  int live, near, free, fixed; u16 *liveIds, *nearIds, *freeIds, *fixedIds;
  int firm, links; Link *link; int tethers; Tether *tether; v4 *line, *lineWas; float slack; int limbs; Limb *limb;   // line: which way each thread of the skirt lies along his legs, and how far down it reaches at least
  u16 *around; u8 *part; float *front, *loose;                                                       // front: 1 before him, -1 behind, 0 beside him, at rest
  // The skin of the trunk as small plates.
  int plates; v4 *plateAt, *plateOut, *plateWas; u16 *plateNext; int touching; u16 *touchIds, *plateOf; float *room; v4 *planeAt, *planeOut, *planeGo;
  // The cloth that lies over this one, as the least distance from an axis through him, by height and side.
  int mapRows, mapSides; float *map; float *press, *cover; int under; u16 *underIds; float mapLow, mapStep, mapRoom, onTop;
  int tied; u16 *tiedIds; v4 *tiedAt, *tiedOut;                                              // what the strap of his bag holds down: no farther out than this
  float pelvis[4], neck[4];
  int armL, armR, lefts, rights; u16 *leftIds, *rightIds; float *held, *risen, *kept;
  float damp, bend, memory, tipped, keep, reach, floor_, drag, settling, cap, belt, time, bear, spring, shear, squash, home, rise, seat, sag, lap; int even;
  v4 pull, air, wind;
} Cloth;
EXPORT(size) int size(void) { return sizeof(Cloth) / 4; }
EXPORT(limb) int limb(void) { return sizeof(Limb) / 4; }

/// The skin carries: points and directions by up to four joints. mats: four columns for each joint.
EXPORT(place) float place(int n, const v4 *mats, const v4 *bind, const v4 *skin, const u8 *joint, const v4 *share, v4 *T, v4 *O, v4 *N, const u8 *led) {
  float far = 0;
  for (int i = 0; i < n; i++) {
    v4 a = {0}, b = {0}, c = {0}, d = {0};
    for (int k = 0; k < 4; k++) { float w = share[i][k]; if (w == 0) continue; const v4 *m = mats + 4 * joint[4 * i + k]; v4 W = all(w); a += W * m[0]; b += W * m[1]; c += W * m[2]; d += W * m[3]; }
    v4 p = a * all(bind[i][0]) + b * all(bind[i][1]) + c * all(bind[i][2]) + d, q = a * all(skin[i][0]) + b * all(skin[i][1]) + c * all(skin[i][2]); p[3] = q[3] = 0;
    if (O) { O[i] = T[i]; v4 e = p - T[i]; float l = dot(e, e); if (l > far && !(led && led[i])) far = l; }
    T[i] = p; if (N) N[i] = q;
  }
  return root(far);
}

/// For each point that can meet the trunk the plate it is over now: from where it was, on to a neighbour as long as one is nearer.
EXPORT(plates) void plates(Cloth *C, int first) {
  for (int q = 0; q < C->touching; q++) {
    const int id = C->touchIds[q]; v4 p = C->P[id], from = p; int k = C->plateOf[q];
    // What lies on his shoulders is looked for from the place that the skin gives it: a jerk of the arm must not leave it over the skin of the other side.
    if (C->stray[id] < .1f) p = C->T[id] * all(.6f) + p * all(.4f);
    v4 d = p - C->plateAt[k]; float best = dot(d, d);
    if (first) for (int j = 0; j < C->plates; j++) { v4 e = p - C->plateAt[j]; float l = dot(e, e); if (l < best) best = l, k = j; }
    for (int turn = 0; turn < 5; turn++) { int go = k; const u16 *next = C->plateNext + 8 * k; for (int s = 0; s < 8; s++) { v4 e = p - C->plateAt[next[s]]; float l = dot(e, e); if (l < best) best = l, go = next[s]; } if (go == k) break; k = go; }
    C->plateOf[q] = (u16)k; p = from;
    // The surface between the plates: near ones count more.
    v4 at = {0}, out = {0}, was = {0}; float sum = 0; const u16 *next = C->plateNext + 8 * k;
    for (int s = -1; s < 8; s++) { int j = s < 0 ? k : next[s]; if (s >= 0 && j == k) continue; v4 e = p - C->plateAt[j]; float w = 1 / (dot(e, e) + 2e-5f); w *= w; sum += w; v4 W = all(w); at += W * C->plateAt[j]; out += W * C->plateOut[j]; was += W * C->plateWas[j]; }
    float i = 1 / sum; at *= all(i); was *= all(i); out *= all(1 / root(dot(out, out) + 1e-12f)); d = p - at; float l = dot(d, out); v4 across = d - out * all(l);
    // Beyond the rim of the plates nothing is known.
    float on = dot(across, across) < .0036f && l > -.09f && l < .16f ? 1 : 0; at[3] = 0; out[3] = 0; C->planeAt[q] = was; C->planeGo[q] = at - was; C->planeOut[q] = out; C->planeOut[q][3] = on;
  }
}
/// How far each of them is from the skin now.
EXPORT(gaps) void gaps(Cloth *C, float *out) { for (int q = 0; q < C->touching; q++) { v4 o = C->planeOut[q]; out[q] = o[3] > 0 ? dot(C->P[C->touchIds[q]] - C->planeAt[q] - C->planeGo[q], o) : 9; } }

static inline void middle(const Cloth *C, float y, float *x, float *z) {
  float t = (y - C->pelvis[1]) / (C->neck[1] - C->pelvis[1] + 1e-6f); t = t < 0 ? 0 : t > 1 ? 1 : t; *x = C->pelvis[0] + (C->neck[0] - C->pelvis[0]) * t; *z = C->pelvis[2] + (C->neck[2] - C->pelvis[2]) * t;
}
/// This cloth as what lies over another: the least distance from the axis in each cell of height and side.
EXPORT(chart) void chart(Cloth *C, float *map) {
  const int R = C->mapRows, S = C->mapSides; for (int k = 0; k < R * S; k++) map[k] = 9;
  const float up = 1 / C->mapStep, round = S / 16.f;
  for (int i = 0; i < C->n; i++) {
    int r = C->around[4 * i + 1], u = C->around[4 * i + 3]; if (r == i || u == i) continue; int d = C->around[4 * r + 3]; v4 a = C->P[i], b = C->P[r], c = C->P[u], e = C->P[d];
    for (int s = 0; s < 9; s++) {
      float x = (s % 3) * .3333f + .1667f, y = (s / 3) * .3333f + .1667f; v4 p = (a * all(1 - x) + b * all(x)) * all(1 - y) + (c * all(1 - x) + e * all(x)) * all(y);
      float h = (p[1] - C->mapLow) * up; if (h < 0 || h >= R) continue; float cx, cz; middle(C, p[1], &cx, &cz); float X = p[0] - cx, Z = p[2] - cz, l = root(X * X + Z * Z); int k = (int)h * S + ((int)(side(Z, X) * round) % S); if (l < map[k]) map[k] = l;
    }
  }
}
/// The least of the cells round a place that are covered; how much of the neighbourhood is covered.
static inline float above(const Cloth *C, float y, float a, float *share) {
  const int R = C->mapRows, S = C->mapSides; float h = (y - C->mapLow) / C->mapStep - .5f, g = a * S / 16.f - .5f; if (g < 0) g += S; int i = (int)__builtin_floorf(h), j = (int)g; float u = h - i, v = g - j, sum = 0, all_ = 0;
  if (i < 0 || i >= R - 1) { *share = 0; return 9; }
  int j1 = j + 1 >= S ? j + 1 - S : j + 1; const float *m = C->map; float r[4] = {m[i * S + j], m[i * S + j1], m[(i + 1) * S + j], m[(i + 1) * S + j1]}, w[4] = {(1 - u) * (1 - v), (1 - u) * v, u * (1 - v), u * v};
  for (int k = 0; k < 4; k++) if (r[k] < 8) sum += r[k] * w[k], all_ += w[k];
  *share = all_; return all_ > .02f ? sum / all_ : 9;
}
/// How much of each point lies under the other cloth, changing no faster than a hand draws it. → the most that changed
EXPORT(covered) float covered(Cloth *C, float k) {
  float far = 0; for (int i = 0; i < C->n; i++) {
    float want = 0; if (C->map && C->onTop > 0) { v4 p = C->P[i]; float cx, cz, s = 0, t = 0; middle(C, p[1], &cx, &cz); float a = side(p[2] - cz, p[0] - cx), x = p[0] - cx, z = p[2] - cz, r = root(x * x + z * z);
      for (int e = 0; e < 4; e++) { float b = a + (e & 1 ? .55f : -.55f), q, m; b = b < 0 ? b + 16 : b >= 16 ? b - 16 : b; m = above(C, p[1] + (e & 2 ? .035f : -.035f), b, &q); if (m < 8 && m > r - .05f && m < r + .20f) s += q; t += 1; } want = s / t; want = want < .5f ? 0 : (want - .5f) * 2;
      want *= C->onTop; }
    // On a lifted thigh both lie as they lay when he stood: seen from the middle of him they would seem to lie side by side.
    float up = C->risen[i]; if (up < .1f) C->kept[i] = want; else if (C->onTop > 0) want = want * (1 - up) + C->kept[i] * up;
    float d = want - C->cover[i]; C->cover[i] += d * k; if (mag(d * k) > far) far = mag(d * k);
  } return far;
}

/// What hangs round his hips goes with his legs as wool on wool does: the front with a leg that is lifted, the back with one that
/// is left behind, each side with its own. first, second: the places in the frames of the thighs; how: share of the left leg,
/// before (1) or behind him (-1), how much the leg carries. What hangs beside him goes with its leg the more the more that leg is
/// lifted, or he would sit on a horse with a bare thigh; and what hangs before him falls down between two knees that stand apart.
/// → how far the farthest place moved
EXPORT(guide) float guide(Cloth *C, int n, const u16 *ids, const v4 *first, const v4 *second, const v4 *how, int left, int right, int hips, v4 *T, const v4 *O) {
  const Limb *leg[2] = {C->limb + left, C->limb + right}; const v4 f = C->limb[hips].now[2]; float bent[2], up[2], far = 0;
  for (int k = 0; k < 2; k++) { const v4 u = leg[k]->now[1]; float b = dot(u, f) * 3.2f, c = dot(u, C->limb[hips].now[1]); bent[k] = b > 1 ? 1 : b < -1 ? -1 : b; c = (.97f - (c < 0 ? -c : c)) * 5; up[k] = c < 0 ? 0 : c > 1 ? 1 : c; }
  // Knees apart, both lifted: how much of a lap there is.
  float open = (dot(leg[0]->now[1], leg[1]->now[1]) * -1 + .95f) * 6, lap = bent[0] < bent[1] ? bent[0] : bent[1]; open = open < 0 ? 0 : open > 1 ? 1 : open; lap = lap < 0 ? 0 : lap * open * least(up[0], up[1]); float both = bent[0] < bent[1] ? bent[0] : bent[1]; both = both < 0 ? 0 : both; if (O) C->seat = most(most(both, lap), .8f * most(up[0], up[1]));
  // Two thighs lifted: between them the front of the skirt has the wool of its folds to spare, and falls in between.
  // One lifted alone takes less of it, so that it does not draw the front off the other.
  float sag = most(up[0] + up[1] - 1, .75f * most(up[0], up[1])); sag = sag < 0 ? 0 : sag; if (O) C->sag = sag;
  for (int q = 0; q < n; q++) {
    int i = ids[q]; v4 h = how[q], p = {0}; float sum = 0, high = 0;
    for (int k = 0; k < 2; k++) { const v4 *w = leg[k]->now, l = (k ? second : first)[q]; float s = .5f + .5f * h[1] * bent[k], aside = 1 - mag(h[1]); s = most(s, .5f + .5f * aside * up[k]); float b = (k ? 1 - h[0] : h[0]) * h[2] * s * (h[1] > 0 ? 1 - .6f * lap * 4 * h[0] * (1 - h[0]) : 1); p += all(b) * (w[0] + w[1] * all(l[0]) + w[2] * all(l[1]) + w[3] * all(l[2])); sum += b; high += b * up[k]; }
    p += T[i] * all(1 - sum); p[3] = 0; T[i] = p; if (O) { C->risen[i] = high; C->loose[i] = sag * h[3]; v4 e = p - O[i]; float l = dot(e, e); if (l > far) far = l; }
  }
  return root(far);
}
/// Along which way each thread of the skirt hangs from the belt, and how far down it has to reach.
EXPORT(lines) void lines(Cloth *C, int first) {
  for (int q = 0; q < C->tethers; q++) { const Tether *t = C->tether + q; v4 d = C->T[t->i] - C->T[t->to]; float l = root(dot(d, d)) + 1e-6f; d *= all(1 / l); d[3] = l - (.012f + C->slack * l); C->lineWas[q] = first ? d : C->line[q]; C->line[q] = d; }
}

/// Air on every thread that hangs, his pull and the weight, once a picture.
EXPORT(blow) void blow(Cloth *C) {
  const v4 A = C->air, W = C->wind; float ax = A[0] + W[0], az = A[2] + W[2], air = root(ax * ax + az * az), kx = air > .01f ? ax / air : 0, kz = air > .01f ? az / air : 0, beat = 5 + air * 2.2f; const float bear = C->bear;
  for (int q = 0; q < C->live; q++) {
    int i = C->liveIds[q]; const u16 *r = C->around + 4 * i; v4 p = C->P[i], v = C->V[i], n = cross(C->P[r[1]] - C->P[r[0]], C->P[r[3]] - C->P[r[2]]); n *= all(1 / (root(dot(n, n)) + 1e-9f));
    float e = 1 / (root(p[0] * p[0] + p[2] * p[2]) + .05f), lee = (p[0] * kx + p[2] * kz) * e, open = lee > 0 ? 1 - .72f * lee : 1, stir = (1 - .85f * least(1, C->cover[i])) * (1 + .45f * wave(beat * C->time - 11 * p[1] + 5 * p[0] * kz - 5 * p[2] * kx) * (lee > -.3f ? 1 : .35f)), high = p[1] > 1.3f ? 1 : .35f + .5f * p[1];
    v4 rel = {(A[0] + W[0] * high) * open * stir - v[0], A[1] * .5f - v[1], (A[2] + W[2] * high) * open * stir - v[2], 0}; float D = C->drag * C->weight[i] * (C->part[i] == 1 || C->part[i] == 2 ? .4f : 1), vn = dot(rel, n), f = D * mag(vn) * vn; f = f > 60 ? 60 : f < -60 ? -60 : f; if (lee < -.2f) f *= .35f;
    float hold = C->part[i] >= 3 ? 1 : .5f; v4 own = C->pull;
    // The skirt: when he brakes, its front lies against his thighs, and a hop on a stair does not throw it up.
    if (C->part[i] == 3) { if (own[2] > 0 && C->front[i] > 0) own[2] *= 1 - .75f * C->front[i]; if (own[1] > 0) own[1] *= .3f; }
    v4 a = (own + all(f) * n) * all(hold) + (v4){.25f * D * rel[0], -9.81f, .25f * D * rel[2], 0};
    // What the drape rests on and this net does not know (hero-rest.mjs), as long as he stands as in the drape.
    v4 off = p - C->T[i]; float d2 = dot(off, off); a += C->lift[i] * all(bear / (1 + d2 * C->keep * .008f));
    // Wool lies where it was laid: while he stands, a mantle blown out of its folds goes slowly back into them. In a storm the wind is stronger.
    if (C->home > 0) a -= (off + v * all(.16f)) * all(C->home / (1 + root(d2) * 9));
    // Never flung up: from so far under his belt on it only sinks.
    float up = p[1] - C->T[i][1] - C->rise; C->calm[i] = up > 0 ? least(40, C->settling * up) : 0; if (up > 0 && C->rise < .15f) a[1] -= least(20, 70 * up);
    if (C->length[i] > 0) { float high_ = p[1] - (C->belt - C->length[i] * C->cap); if (high_ > 0) { a[1] -= least(90, 900 * high_); C->calm[i] = most(C->calm[i], least(40, 400 * high_)); } }
    a[1] -= 16 * C->loose[i]; a[3] = 0; C->A[i] = a;
  }
}

/// swell: a bent knee stands out before both its bones, and the cloth, whose points are a hand's half apart, goes round it in a wide bend.
static void meet(Cloth *C, float k, float h, float s) {
  v4 *P = C->P, *Q = C->Q;
  // How far each thigh is lifted to the front: 0 hanging, 1 level. Walking it is .14 at most, at a run .29, on a tread half and more. What is said below of
  // a lifted thigh begins above that, or single threads of the skirt twitch at every step. And it ends where the other thigh is lifted as well: on a seat,
  // in a squat and on a horse the skirt lies over both and falls in between them, and if each held its half in its place one would look in between his
  // knees. There the lower thigh is lifted by a third and more, and by two fifths of the other one. At the start of a leap both are up for a picture or
  // two as well, the one that comes down at .29 at most: then nothing may let go.
  float lift[2] = {0, 0}; for (int c = 0; c < C->limbs; c++) { const Limb *l = C->limb + c; if (l->over && l->from > -.05f && l->now[1][2] > 0) lift[l->inward > 0] = 1 + l->now[1][1]; }
  const float low = least(lift[0], lift[1]), both = least(1, most(0, (low / (most(lift[0], lift[1]) + 1e-6f) - .20f) * 5.5f)) * least(1, most(0, (low - .24f) * 12));
  for (int c = 0; c < C->limbs; c++) {
    Limb *l = C->limb + c; v4 K = all(k); for (int q = 0; q < 4; q++) l->at[q] = l->old[q] + (l->now[q] - l->old[q]) * K;
    const v4 o = l->at[0], u = l->at[1], f = l->at[2], g = l->at[3], go = l->now[0] - l->old[0], swing = l->now[1] - l->old[1]; const float R = l->top + .02f, L = l->L; v4 end = go + swing * all(L); const float far = .014f + root(most(dot(go, go), dot(end, end))) * s, last = l->rows - 1, high = u[2] > 0 ? least(1, most(0, (u[1] + .75f) * 4)) : 0;
    const float begun = least(1, most(0, (lift[l->inward > 0] - .30f) * 5)), holds = (1 - both) * begun * begun * (3 - 2 * begun);
    for (int q = 0; q < l->count; q++) {
      int i = l->ids[q]; v4 d = P[i] - o;
      // What lies before his thigh stays before it. A knee that shoots up on the first tread of a flight overtakes the hem: pushed out by the
      // nearest way, the whole front of the skirt was then held under the bare thigh. And on a thigh lifted high it does not slide off to the
      // side: two fingers of play, no more. Towards the edge of the thigh it asks for less and less, or a point that lies there flips in and out.
      if (holds > 0 && l->over && l->over[3 * q] > 0) {
        const float on = dot(d, u), much = holds * l->over[3 * q]; if (on > -.02f && on < 1.12f * L) {
          const v4 e = d - all(on) * u; const float ahead = dot(e, f), aside = dot(e, g); v4 up = {0, 0, 0, 0};
          const float past = on - L, full = .60f * l->top, lay = least(full, .9f * l->over[3 * q + 2]), rim = least(1, 3 * (1 - mag(aside) / R)), off_ = (lay + (full - lay) * high + .025f * high * least(1, most(0, 1 + past * 12))) * rim;
          // Beyond the knee it goes round it and hangs down before the shin: lifted there as well, the whole skirt lay in a heap on the knee.
          if (rim > 0 && ahead < off_) {
            const float over = high * least(1, most(0, past * 25)), a = most(0, ahead), out = root(off_ * off_ - a * a) - past; up = f * all(least(off_ - ahead, .12f) * much * (1 - over));
            if (over > 0 && out > 0) up += u * all(least(out, .06f) * much * over);
          }
          const float slid = aside - l->over[3 * q + 1], off = mag(slid) - .02f; if (high > 0 && off > 0) up += g * all((slid < 0 ? 1.f : -1.f) * least(off, .03f) * much * high);
          P[i] += up; Q[i] += up; d += up;
        }
      }
      float t = dot(d, u), row = (t / L - l->from) * l->scale; if (row < 0 || row >= last) continue; v4 r = d - all(t) * u; float rr = dot(r, r); if (rr > R * R) continue;
      float len = root(rr) + 1e-9f, a = side(dot(r, f), dot(r, g)); int x = (int)row, y = (int)a; float e = row - x, b = a - y; const float *m = l->table + x * ROW + y; float need = (m[0] * (1 - b) + m[1] * b) * (1 - e) + (m[ROW] * (1 - b) + m[ROW + 1] * b) * e, hid = least(1, C->cover[i]); need += l->gap[q] * (1 - .4f * hid); if (high > 0 && l->over) need += .018f * high * holds * l->over[3 * q]; /* it cuts the bend between its threads */ if (l->swell > 0) { float by = 1 - mag(t / L - (l->from > -.05f ? 1.f : 0.f)) * 4.5f, fore = .4f + .6f * dot(r, f) / len; if (by > 0 && fore > 0) need += l->swell * by * fore; } if (len >= need) continue; C->held[i] = l->inward != 0;
      v4 out = r * all(1 / len);
      // Never into the other leg: what is pushed towards it goes forward or back instead, the cloth from beside him whichever way it lies now.
      if (l->inward != 0 && out[0] * l->inward > .35f) { out[0] *= .3f; out[2] = (mag(out[2]) + .5f) * (C->front[i] != 0 ? C->front[i] : dot(r, f) < 0 ? -1 : 1); out *= all(1 / root(dot(out, out))); }
      P[i] += out * all(least(need - len, far));
      // It rubs: carried along with the limb. And it does not bounce: being pushed out gives no speed of its own.
      v4 way = P[i] - Q[i] - (go + swing * all(t)) * all(s); float mn = dot(way, out); way -= out * all(mn); Q[i] += way * all(l->rub * (1 - .8f * hid)) + out * all(mn > 0 ? mn : 0);
    }
  }
}

/// The arm stays in its sleeve: what lies over it, before or behind it at rest may slide round it by a quarter, never past it.
static void sleeve(Cloth *C, const Limb *l, const u16 *ids, int n, v4 K) {
  const v4 o = l->at[0], u = l->at[1];
  for (int q = 0; q < n; q++) {
    int i = ids[q]; v4 t = C->O[i] + (C->T[i] - C->O[i]) * K - o; const float on = dot(t, u); if (C->part[i] == 0 && (on < -.02f || on > l->L)) continue; v4 r = t - all(on) * u; float len = root(dot(r, r)); if (len < .02f) continue; r *= all(1 / len);
    v4 p = C->P[i] - o; float have = dot(p, r), need = least(.45f * len, .035f); if (have >= need) continue; v4 go = r * all(least(need - have, .012f)); C->P[i] += go; C->Q[i] += go * all(.8f);
  }
}

static void sub(Cloth *C, float h, float k, float s) {
  v4 *P = C->P, *Q = C->Q, *V = C->V, *A = C->A, *T = C->T, *O = C->O; const float slow = 1 / (1 + C->damp * h); const v4 K = all(k), H = all(h);
  for (int q = 0; q < C->live; q++) { int i = C->liveIds[q]; v4 v = (V[i] + A[i] * H) * all(slow); if (v[1] > 0 && C->calm[i] > 0) v[1] /= 1 + C->calm[i] * h; if (v[1] > .8f && C->part[i] == 3) v[1] = .8f; /* a knee lifts the skirt, it does not throw it */ float e = dot(v, v); if (e > 81) v *= all(9 / root(e)); Q[i] = P[i]; P[i] += v * H; }
  for (int q = 0; q < C->fixed; q++) { int i = C->fixedIds[q]; P[i] = O[i] + (T[i] - O[i]) * K; }
  // The skirt remembers its folds, weakly, round the hips; tipped over, on his hand across a wall, it keeps to his thighs.
  float mem = least(.5f, (C->memory * C->memory + 900 * C->tipped) * h * h), memY = least(.5f, 900 * C->tipped * h * h); const v4 M = {mem, memY, mem, 0};
  for (int q = 0; q < C->free; q++) { int i = C->freeIds[q]; P[i] += (O[i] + (T[i] - O[i]) * K - P[i]) * M; }
  // What lies on him keeps to its place as wool holds on skin: while it is near. Farther off it hangs as it will.
  float hold = C->spring * h * h; for (int q = 0; q < C->near; q++) { int i = C->nearIds[q]; v4 d = O[i] + (T[i] - O[i]) * K - P[i]; float e = 1 / (1 + dot(d, d) * C->keep); P[i] += d * all(least(.5f, hold * (e * e + .02f))); }
#define SOFT(w) least(.45f, (w) * (w) * h * h * .5f)
  const float kb = 2 * SOFT(C->bend), kd = 2 * SOFT(C->shear), kc = SOFT(C->squash); const Link *l = C->link, *mid = l + C->firm, *end = l + C->links;
  if ((C->even = !C->even)) for (const Link *e = mid; e < end; e++) { v4 d = P[e->b] - P[e->a]; float s = dot(d, d) + 1e-12f, m = mag(e->len), f = (e->len < 0 ? kd : kb) * (s - m) / (s + m); P[e->a] += d * all(f * e->fa); P[e->b] -= d * all(f * e->fb); }
  if (C->sag > .02f) for (const Link *e = l; e < mid; e++) { v4 d = P[e->b] - P[e->a]; float s = dot(d, d) + 1e-12f, m = e->len * (1 + .55f * (C->loose[e->a] + C->loose[e->b])), f = (s > m ? .95f : kc) * (s - m) / (s + m); P[e->a] += d * all(f * e->fa); P[e->b] -= d * all(f * e->fb); }
  else for (const Link *e = l; e < mid; e++) { v4 d = P[e->b] - P[e->a]; float s = dot(d, d) + 1e-12f, f = (s > e->len ? .95f : kc) * (s - e->len) / (s + e->len); P[e->a] += d * all(f * e->fa); P[e->b] -= d * all(f * e->fb); }
  for (int q = 0; q < C->tethers; q++) { const Tether *t = C->tether + q; v4 d = P[t->i] - P[t->to]; float e = dot(d, d); if (e > t->len * t->len) P[t->i] -= d * all(1 - t->len / root(e)); }
  // The hem of a girt tunic never rides up his thighs: each thread reaches down along the leg nearly as far as it is long. Before him
  // gently: pulled harder the cloth came down through the knee that he lifts on a stair. Behind him nothing is in its way, and there he is
  // seen from below: firmly. With both thighs lifted, on a seat, on a horse and at a wall, not at all: every thread pulled down behind
  // him is missing on his lap, and the hem hangs over his knees by itself.
  const float two = C->seat > .8f ? (C->seat - .8f) * 5 : 0, soft = .22f * (1 - two), firm = .6f * (1 - two); if (C->slack > 0) for (int q = 0; q < C->tethers; q++) {
    const Tether *t = C->tether + q; v4 e = C->lineWas[q] + (C->line[q] - C->lineWas[q]) * K; const float need = e[3]; e[3] = 0; const int i = t->i; float a = dot(P[i] - P[t->to], e); if (a >= need) continue;
    v4 go = e * all((need - a) * (C->front[i] < 0 ? firm : soft)); P[i] += go; Q[i] += go; float v = dot(P[i] - Q[i], e); if (v < 0) Q[i] += e * all(v * .5f);
  }
  for (int q = 0; q < C->near; q++) { int i = C->nearIds[q]; v4 t = O[i] + (T[i] - O[i]) * K, d = P[i] - t; float e = dot(d, d), m = C->stray[i]; if (e > m * m) P[i] = t + d * all(m / root(e)); }
  // Under the other cloth: moved in, not thrown. What lies on his leg is under it already: pressed on, it would ride up the thigh.
  if (C->map) for (int i = 0; i < C->n; i++) C->held[i] *= .85f;
  if (C->map && C->onTop > 0) for (int q = 0; q < C->under; q++) {
    int i = C->underIds[q]; if (C->held[i] > .5f) continue; float cx, cz, on; middle(C, P[i][1], &cx, &cz); float x = P[i][0] - cx, z = P[i][2] - cz, r = root(x * x + z * z) + 1e-6f, m = above(C, P[i][1], side(z, x), &on); if (on < .3f) continue; float d = (r - (m - C->mapRoom)) * (1 - C->risen[i]); d *= 1 - C->lap; if (d <= 0 || d > .25f) continue; d = least(d, .10f * least(1, 12 * s)) * C->onTop; v4 g = {x / r * d, 0, z / r * d, 0}; P[i] -= g; Q[i] -= g;
  }
  // Under the strap of his bag, which goes with the skin: held down, not thrown.
  for (int q = 0; q < C->tied; q++) { int i = C->tiedIds[q]; v4 n = C->tiedOut[q]; float d = dot(P[i] - C->tiedAt[q] - (T[i] - O[i]) * K, n); if (d <= 0) continue; n *= all(least(d, .014f + .5f * d)); P[i] -= n; Q[i] -= n; }
  // Out of the skin of the trunk.
  for (int q = 0; q < C->touching; q++) {
    v4 o = C->planeOut[q]; if (o[3] == 0) continue; int i = C->touchIds[q]; if (C->weight[i] == 0) continue; v4 at = C->planeAt[q] + C->planeGo[q] * K, n = o; n[3] = 0; float d = dot(P[i] - at, n) - C->room[q]; if (d >= 0) continue;
    float f = least(-d, .010f + mag(dot(C->planeGo[q], n)) * s); P[i] += n * all(f); v4 way = P[i] - Q[i] - C->planeGo[q] * all(s); float mn = dot(way, n); way -= n * all(mn); Q[i] += way * all(.16f) + n * all(mn > 0 ? mn : 0);
  }
  meet(C, k, h, s);
  if (C->lefts) sleeve(C, C->limb + C->armL, C->leftIds, C->lefts, K);
  if (C->rights) sleeve(C, C->limb + C->armR, C->rightIds, C->rights, K);
  if (C->floor_ > 0) for (int q = 0; q < C->free; q++) { int i = C->freeIds[q]; if (P[i][1] < .014f) { P[i][1] = .014f; v4 d = (P[i] - Q[i]) * (v4){.5f, 0, .5f, 0}; Q[i] += d; } }
  const v4 r = all(1 / h); for (int q = 0; q < C->live; q++) { int i = C->liveIds[q]; V[i] = (P[i] - Q[i]) * r; }
}
EXPORT(run) float run(Cloth *C, int n, float dt) {
  float h = dt / n; for (int k = 1; k <= n; k++) sub(C, h, (float)k / n, 1.f / n);
  float top = 0; for (int q = 0; q < C->live; q += 3) { v4 v = C->V[C->liveIds[q]]; float s = dot(v, v); if (s > top) top = s; } return root(top);
}
/// Where the other cloth lies, this one is laid close to him: its places move in by so much of what room there is.
EXPORT(lay) void lay(Cloth *C) { for (int i = 0; i < C->n; i++) if (C->cover[i] > 0 && C->press[i] > 0) C->T[i] -= C->N[i] * all(least(1, C->cover[i]) * C->press[i]); }
/// The picture of the net for the graphics card: controls, then what lies beyond the edges.
EXPORT(net) void net(const v4 *P, const float *cover, v4 *out, const u16 *direct, int d, const u16 *ghost, int g) {
  for (int q = 0; q < d; q++) { v4 p = P[direct[2 * q + 1]]; p[3] = cover[direct[2 * q + 1]]; out[direct[2 * q]] = p; }
  for (int q = 0; q < g; q++) out[ghost[3 * q]] = out[ghost[3 * q + 1]] * all(2) - out[ghost[3 * q + 2]];
}
/// Turned about the upright through him (free points and their speed), and moved.
EXPORT(turn) void turn(Cloth *C, float c, float s) { for (int q = 0; q < C->free; q++) { int i = C->freeIds[q]; v4 p = C->P[i], v = C->V[i]; C->P[i] = (v4){p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s, 0}; C->V[i] = (v4){v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s, 0}; } }
