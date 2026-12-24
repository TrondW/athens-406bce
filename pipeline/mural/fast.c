/* The two slow loops of the wall painter: threads pulled back to their length,
   and which triangle is in front at each pixel. Compiled on first use by fast.py. */
#include <math.h>

static inline void pull(double *P, const double *w, long a, long b, double rest, double k, double squeeze) {
  double s = w[a] + w[b]; if (s <= 0) return;
  double *p = P + 3 * a, *q = P + 3 * b, x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = sqrt(x * x + y * y + z * z), e = l - rest;
  if (e < 0) e *= squeeze;
  double f = k * e / fmax(l * s, 1e-9), fa = f * w[a], fb = f * w[b];
  p[0] += x * fa; p[1] += y * fa; p[2] += z * fa; q[0] -= x * fb; q[1] -= y * fb; q[2] -= z * fb;
}

/* A grid of R rows and N columns; v h d e vv hh: resting distances down, across, along both diagonals, and over one thread. */
void relax(double *P, const double *w, int R, int N, int closed, const double *v, const double *h, const double *d, const double *e, const double *vv, const double *hh, double stiff, int iters) {
  int C = closed ? N : N - 1, C2 = closed ? N : N - 2;
  for (int it = 0; it < iters; it++) {
    for (int s = 0; s < 2; s++) for (long r = s; r < R - 1; r += 2) for (long c = 0; c < N; c++) pull(P, w, r * N + c, (r + 1) * N + c, v[r * N + c], 1, 1);
    for (int s = 0; s < 2; s++) for (long r = 0; r < R; r++) for (long c = s; c < C; c += 2) pull(P, w, r * N + c, r * N + (c + 1) % N, h[r * N + c], 1, .9);
    for (int s = 0; s < 2; s++) for (long r = s; r < R - 1; r += 2) for (int t = 0; t < 2; t++) for (long c = t; c < C; c += 2) {
      long n = (c + 1) % N; pull(P, w, r * N + c, (r + 1) * N + n, d[r * N + c], 1, .35); pull(P, w, r * N + n, (r + 1) * N + c, e[r * N + c], 1, .35);
    }
    for (int s = 0; s < 4; s++) for (long r = 0; r < R; r++) for (long c = s; c < C2; c += 4) pull(P, w, r * N + c, r * N + (c + 2) % N, hh[r * N + c], stiff, 1);
    for (int s = 0; s < 4; s++) for (long r = s; r < R - 2; r += 4) for (long c = 0; c < N; c++) pull(P, w, r * N + c, (r + 2) * N + c, vv[r * N + c], stiff * .5, 1);
  }
}

/* P in pixels, z towards the viewer. */
void raster(const double *P, const long *T, long n, int w, int h, long *tri, double *U, double *Z) {
  for (long i = 0; i < n; i++) {
    const double *a = P + 3 * T[3 * i], *b = P + 3 * T[3 * i + 1], *c = P + 3 * T[3 * i + 2];
    double bx = b[0] - a[0], by = b[1] - a[1], cx = c[0] - a[0], cy = c[1] - a[1], det = bx * cy - cx * by;
    if (fabs(det) < 1e-9) continue;
    int x0 = (int)fmax(0, floor(fmin(a[0], fmin(b[0], c[0])) - .5)), x1 = (int)fmin(w - 1, ceil(fmax(a[0], fmax(b[0], c[0])) - .5));
    int y0 = (int)fmax(0, floor(fmin(a[1], fmin(b[1], c[1])) - .5)), y1 = (int)fmin(h - 1, ceil(fmax(a[1], fmax(b[1], c[1])) - .5));
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
      double px = x + .5 - a[0], py = y + .5 - a[1], u = (px * cy - cx * py) / det, v = (bx * py - px * by) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      double z = a[2] * (1 - u - v) + b[2] * u + c[2] * v; long k = (long)y * w + x;
      if (z > Z[k]) { Z[k] = z; tri[k] = i; U[2 * k] = u; U[2 * k + 1] = v; }
    }
  }
}
