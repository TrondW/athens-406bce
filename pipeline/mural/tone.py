"""Second tone and coloured outlines, laid over a painted figure.

Apollodoros the shadow painter is at work in these years: he was the first to
grade light and shade (Plut. Mor. 346a, On the Fame of the Athenians 2; Pliny
NH 35.60). The late white-ground lekythoi show how it began: outlines in the
colour of what they enclose, and strokes laid side by side where a limb turns
from the light. How far wall painters had gone by 406 is a guess.
"""
import numpy as np, cv2
from draw import hexa, noise2

LIGHT = np.array([-.60, -.80], np.float32)  # where it comes from, in pictures with y downwards
INK = hexa('#33201a').astype(np.float32)
LUM = np.array([.30, .59, .11], np.float32)


def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def tone(s, px, seed=0, line=.0037, amount=1., hatch=1.):
    """s: colour times cover, cover; px: pixels to the metre of the board."""
    H, W = s.shape[:2]
    if min(H, W) < 12: return s
    rng = np.random.default_rng(seed); lw = max(line * px, 1.4); blur = lambda m, k: cv2.GaussianBlur(m, (0, 0), k); s = s.astype(np.float32); a = s[..., 3]; c = s[..., :3] / np.maximum(a, 1e-3)[..., None]; body = step(.35, .8, a)
    # Thin dark lines within or around lighter colour are the drawing; broad dark areas and strong colours are paint.
    L = (c @ LUM) * body + (1 - body); r = 2 * int(np.ceil(lw * 1.15)) + 1; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r)); wide = cv2.morphologyEx(L, cv2.MORPH_CLOSE, k)
    ink = np.clip((wide - L) / np.maximum(wide - .15, .10), 0, 1) * (1 - step(.20, .42, c.max(-1) - c.min(-1))); free = (1 - ink) ** 2 * body; near = blur(free, lw * 1.8); F = np.clip(blur(c * free[..., None], lw * 1.8) / np.maximum(near, 1e-3)[..., None], 0, 1); ink *= step(.01, .05, near); deep = F ** 1.5 * np.array([.42, .29, .22], np.float32)
    # Edges turned to the light are drawn with a lighter hand.
    A = blur(a, lw * 1.6); gy, gx = np.gradient(A); g = np.hypot(gx, gy); n = -(gx * LIGHT[0] + gy * LIGHT[1]) / np.maximum(g, 1e-4); rim = step(.02, .10, g * lw); lit, dark = np.clip(n, 0, 1) * rim, np.clip(-n, 0, 1) * rim
    # Each field between two lines turns from the light on its far side.
    d = cv2.distanceTransform(((ink < .42) & (a > .5)).astype(np.uint8), cv2.DIST_L2, 5); dy, dx = np.gradient(blur(d, lw * .7)); q = np.hypot(dx, dy); turn = np.clip((dx * LIGHT[0] + dy * LIGHT[1]) / np.maximum(q, .12), 0, 1); reach = .017 * px; room = step(2.2 * lw, 5 * lw, cv2.dilate(d, k, iterations=3))
    sh = blur(step(.15, .95, turn) * np.exp(-(d / reach) ** 2) * room * (d > 0), lw * .9) * body * amount
    # Women's skin and white things were left almost flat.
    sh *= 1 - .62 * step(.74, .88, blur(F @ LUM, lw * 2))
    out = c * (1 - sh[..., None] * np.array([.22, .30, .32], np.float32))
    if hatch:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32); p = (x * .86 + y * .50) / (2.7 * lw) + noise2(H, W, 60, rng) * .9; t = np.abs(p - np.floor(p) - .5) * 2; m = step(.42, .78, sh + .16 * noise2(H, W, 14, rng)) * step(.46, .74, t) * (1 - ink); out += (deep - out) * (m * .46 * hatch)[..., None]
    hand = np.clip(.86 + .5 * noise2(H, W, 34, rng, 2), .5, 1.15); w = np.clip(np.maximum(ink * (1 - .42 * lit), blur(ink, lw * .55) * 1.5 * dark) * hand, 0, 1); col = deep + (INK - deep) * (.20 + .34 * dark)[..., None]
    base = F * (1 - sh[..., None] * np.array([.22, .30, .32], np.float32)); out = out * (1 - ink[..., None]) + base * ink[..., None]; out = out * (1 - w[..., None]) + col * w[..., None]
    return np.dstack([np.clip(out, 0, 1) * a[..., None], a])


def earth(s, k=1.7):
    """The wash below a ground line, laid on more freely."""
    a = s[..., 3:]; return s * np.minimum(k, 1 / np.maximum(a, 1e-3))
