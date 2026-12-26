// Draws Hatchwild's land, eggs, nests, clouds and island rock by marching rays through shapes described as maths.
// Usage: bake <thing> <variant> <flat> <out.raw>   writes RGBA bytes. tools/bake.py runs it and packs the results.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static inline V had(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1 / (len(a) + 1e-9f)); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float sat(float x) { return clampf(x, 0, 1); }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline V mix(V a, V b, float t) { return v(mixf(a.x, b.x, t), mixf(a.y, b.y, t), mixf(a.z, b.z, t)); }
static inline float smooth(float a, float b, float x) { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }
static V hex(unsigned c) { return v(powf((c >> 16 & 255) / 255.f, 2.2f), powf((c >> 8 & 255) / 255.f, 2.2f), powf((c & 255) / 255.f, 2.2f)); }
static unsigned rs = 1; static float rnd(void) { rs ^= rs << 13; rs ^= rs >> 17; rs ^= rs << 5; return (rs & 0xffffff) / 16777216.f; }
static inline float hash(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ h >> 13) * 1274126177u; h ^= h >> 16; return (h & 0xffff) / 65535.f; }
static float noise(float x, float y, float z) {
  int X = floorf(x), Y = floorf(y), Z = floorf(z); float a = x - X, b = y - Y, c = z - Z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
#define H(i, j, k) hash(X + i, Y + j, Z + k)
  return mixf(mixf(mixf(H(0,0,0), H(1,0,0), a), mixf(H(0,1,0), H(1,1,0), a), b), mixf(mixf(H(0,0,1), H(1,0,1), a), mixf(H(0,1,1), H(1,1,1), a), b), c);
}
static float fbm(float x, float y, float z, int o) { float s = 0, a = .5f; for (int i = 0; i < o; i++) { s += a * noise(x, y, z); x = x * 2.03f + 7; y = y * 2.03f + 3; z = z * 2.03f + 1; a *= .5f; } return s / (1 - powf(.5f, o)); }

enum { FROSTFIELD, HEATH, DUNE, SNOWYWOOD, MEADOW, JUNGLE, ICE, LAKE, HOTSPRING, SNOWPEAK, CRAG, VOLCANO, NESTBACK, NESTFRONT, EGG_DRAGON, EGG_FEATHER, EGG_HOOF, EGG_FUR, CLOUD, ROCK };
static int land, var, flat; static float seedf;
#define UNIT 45.2548f
#define HI .383f
// ---- small solid shapes: rounded cones from a to b ----
typedef struct { V a, b; float r, s; V col; int kind; } Prim; // kind 1 snowy on top, 2 shiny, 3 glowing
static Prim P[400]; static int NP; static V bl, bh;
static void cone(V a, V b, float r, float s, V col, int kind) { P[NP++] = (Prim){a, b, r, s, col, kind}; }
static void ball(V a, float r, V col, int kind) { cone(a, add(a, v(0, 0, 1e-3f)), r, r, col, kind); }
static inline float dcone(V p, const Prim *q) { V pa = sub(p, q->a), ba = sub(q->b, q->a); float h = sat(dot(pa, ba) / dot(ba, ba)); return len(sub(pa, mul(ba, h))) - mixf(q->r, q->s, h); }

static V jit(V c, float k) { float f = 1 + (rnd() - .5f) * k; return mul(c, f); }
static float height(float x, float y); static V spot(float k) { float x = (rnd() * 2 - 1) * k, y = (rnd() * 2 - 1) * k; return v(x, y, height(x, y)); }
static void pine(float x, float y, float h) {
  float z = height(x, y); cone(v(x, y, z), v(x, y, z + h * .3f), .022f, .018f, hex(0x6b4632), 0);
  for (int i = 0; i < 4; i++) { float b = z + h * (.16f + i * .2f), w = h * (.31f - i * .062f); for (int k = 0; k < 11; k++) { float a = k * .5712f + i * .4f; cone(v(x, y, b + h * .24f), v(x + cosf(a) * w, y + sinf(a) * w, b), .034f * (1 - i * .15f), .012f, jit(hex(0x2f6e62), .35f), 1); } }
  cone(v(x, y, z + h * .8f), v(x, y, z + h * 1.02f), .026f, .004f, hex(0x3a7a6a), 1);
}
static void palm(float x, float y, float h, float lx, float ly) {
  V p = v(x, y, height(x, y) - .01f), q; for (int i = 0; i < 5; i++) { float k = (i + 1) / 5.f; q = v(x + lx * k * k, y + ly * k * k, p.z + h / 5); cone(p, q, .024f - i * .002f, .022f - i * .002f, i % 2 ? hex(0x9a6a40) : hex(0x855632), 0); p = q; }
  for (int k = 0; k < 10; k++) { float a = k * .6283f + rnd() * .3f, l = .19f + rnd() * .05f, up = k % 2 ? .055f : .02f; V m = add(p, v(cosf(a) * l * .55f, sinf(a) * l * .55f, up)), e = add(p, v(cosf(a) * l, sinf(a) * l, up - .11f)); V c = jit(k % 2 ? hex(0x4fb84f) : hex(0x2f9447), .3f); cone(p, m, .02f, .03f, c, 0); cone(m, e, .03f, .006f, c, 0); }
  for (int k = 0; k < 3; k++) ball(add(p, v(cosf(k * 2.1f) * .03f, sinf(k * 2.1f) * .03f, -.025f)), .02f, hex(0x7a4a22), 0);
}
static void build(void) {
  NP = 0; rs = 7919 * (land + 1) + 104729 * (var + 1); for (int i = 0; i < 9; i++) rnd(); seedf = land * 13.7f + var * 5.3f;
  if (land >= NESTBACK && land <= NESTFRONT) {
    for (int i = 0; i < 110; i++) { float a = i * .2399632f * 10 + rnd() * .3f, R = .30f + rnd() * .075f, z = .02f + rnd() * .13f, l = .07f + rnd() * .07f, t = a + 1.57f + (rnd() - .5f) * 1.0f; V c = v(cosf(a) * R, sinf(a) * R, z), d = v(cosf(t) * l, sinf(t) * l, (rnd() - .5f) * .07f);
      if ((c.x + c.y > .06f) != (land == NESTFRONT)) continue; static const unsigned K[5] = {0xb98452, 0x8f5f38, 0xd6ab6e, 0x74492b, 0xa2703f}; cone(sub(c, d), add(c, d), .017f + rnd() * .007f, .010f, jit(hex(K[(int)(rnd() * 5)]), .3f), 0); }
    if (land == NESTBACK) for (int i = 0; i < 60; i++) { float a = rnd() * 6.283f, R = sqrtf(rnd()) * .26f, t = rnd() * 6.283f; V c = v(cosf(a) * R, sinf(a) * R, .03f), d = v(cosf(t) * .07f, sinf(t) * .07f, 0); cone(sub(c, d), add(c, d), .014f, .008f, jit(hex(0xc79a58), .5f), 0); }
  }
  if (flat || land > VOLCANO) goto done;
  switch (land) {
    case MEADOW: { static const unsigned F[4] = {0xffffff, 0xffd23f, 0xff8fc4, 0xb79cff};
      for (int i = 0; i < 26; i++) { V p = spot(.46f); for (int k = 0; k < 3; k++) { float a = rnd() * 6.28f; cone(p, add(p, v(cosf(a) * .025f, sinf(a) * .025f, .05f + rnd() * .04f)), .009f, .002f, jit(hex(0x5fae3a), .4f), 0); } }
      for (int i = 0; i < 9; i++) { V p = spot(.42f), t = add(p, v(0, 0, .055f + rnd() * .03f)); cone(p, t, .005f, .005f, hex(0x4c9434), 0); V c = hex(F[(var + (i % 3 == 0)) % 4]); for (int k = 0; k < 5; k++) ball(add(t, v(cosf(k * 1.257f) * .017f, sinf(k * 1.257f) * .017f, 0)), .0125f, c, 0); ball(add(t, v(0, 0, .009f)), .01f, hex(0xffb52e), 0); }
      if (var == 2) for (int i = 0; i < 9; i++) { float a = rnd() * 6.28f; ball(v(-.2f + cosf(a) * .07f, -.2f + sinf(a) * .07f, .07f + rnd() * .07f), .06f + rnd() * .02f, jit(hex(0x4f9f3a), .3f), 0); } break; }
    case HEATH: for (int i = 0; i < 13; i++) { V p = spot(.42f); int h = rnd() < .75f; for (int k = 0; k < 9; k++) { float a = rnd() * 6.28f, l = .035f + rnd() * .02f; V e = add(p, v(cosf(a) * l, sinf(a) * l, .05f + rnd() * .04f)); cone(p, e, .008f, .005f, jit(hex(0x8a8038), .4f), 0); if (h) ball(e, .0135f, jit(hex(0xb867c4), .5f), 0); } }
      for (int i = 0; i < 4; i++) { V p = spot(.4f); cone(p, add(p, v(.03f, .01f, .01f)), .035f + rnd() * .025f, .03f, jit(hex(0x9a8f88), .3f), 0); } break;
    case DUNE: if (var % 2 == 0) { V p = v(-.12f, -.1f, height(-.12f, -.1f)); float h = .32f; V g = hex(0x5aa05a); cone(p, add(p, v(0, 0, h)), .05f, .045f, g, 0); cone(add(p, v(0, 0, .13f)), add(p, v(.11f, -.11f, .14f)), .03f, .03f, g, 0); cone(add(p, v(.11f, -.11f, .14f)), add(p, v(.11f, -.11f, .25f)), .03f, .028f, g, 0); cone(add(p, v(0, 0, .17f)), add(p, v(-.09f, .09f, .18f)), .027f, .027f, g, 0); cone(add(p, v(-.09f, .09f, .18f)), add(p, v(-.09f, .09f, .27f)), .027f, .025f, g, 0); for (int k = 0; k < 5; k++) ball(add(p, v(cosf(k * 1.257f) * .02f, sinf(k * 1.257f) * .02f, h + .045f)), .02f, hex(0xff6fa8), 0); }
      for (int i = 0; i < 3; i++) { V p = spot(.4f); cone(p, add(p, v(.02f, -.02f, .01f)), .02f + rnd() * .02f, .02f, hex(0xb98a58), 0); } break;
    case FROSTFIELD: for (int i = 0; i < 4; i++) { V p = spot(.38f); for (int k = 0; k < 4; k++) { float a = rnd() * 6.28f, h = .08f + rnd() * .12f; cone(p, add(p, v(cosf(a) * h * .45f, sinf(a) * h * .45f, h)), .026f, .002f, jit(hex(0x9fc4ff), .2f), 2); } } break;
    case SNOWYWOOD: { static const float S[4][8] = {{-.24f, -.22f, .2f, -.05f, -.1f, .25f, .3f, .3f}, {-.05f, -.28f, .27f, .1f, -.28f, .12f, .05f, .3f}, {.05f, -.05f, -.28f, .28f, .3f, -.28f, -.3f, -.2f}, {-.25f, .02f, .12f, .26f, .15f, -.25f, .33f, .02f}}; for (int i = 0; i < 4; i++) pine(S[var][i * 2], S[var][i * 2 + 1], .38f + rnd() * .2f); break; }
    case JUNGLE: palm(-.12f + rnd() * .2f, -.15f + rnd() * .2f, .42f + rnd() * .1f, (rnd() - .5f) * .2f, (rnd() - .5f) * .2f); if (var % 2) palm(.25f, -.25f + rnd() * .4f, .3f, .05f, -.05f);
      for (int i = 0; i < 15; i++) { V p = spot(.45f); V c = jit(rnd() < .5f ? hex(0x2f9a4a) : hex(0x5cc255), .3f); for (int k = 0; k < 7; k++) { float a = k * .9f + rnd() * .3f, l = .07f + rnd() * .035f; V m = add(p, v(cosf(a) * l * .5f, sinf(a) * l * .5f, .06f)); cone(p, m, .008f, .018f, c, 0); cone(m, add(p, v(cosf(a) * l, sinf(a) * l, .035f)), .018f, .003f, c, 0); } }
      for (int i = 0; i < 3; i++) { V p = spot(.4f); p.z += .075f; for (int k = 0; k < 5; k++) ball(add(p, v(cosf(k * 1.257f) * .02f, sinf(k * 1.257f) * .02f, 0)), .015f, hex(i % 2 ? 0xffc23f : 0xff5a5a), 0); } break;
    case ICE: for (int i = 0; i < 3; i++) { V p = spot(.38f); cone(p, add(p, v(.05f, .02f, 0)), .035f + rnd() * .03f, .03f, hex(0xf2f7ff), 0); } break;
    case HOTSPRING: for (int i = 0; i < 5; i++) { float a = rnd() * 6.28f; cone(v(cosf(a) * .41f, sinf(a) * .41f, -.06f), v(cosf(a) * .41f + .02f, sinf(a) * .41f, -.05f), .03f + rnd() * .025f, .03f, jit(hex(0xb08a78), .3f), 0); } break;
  }
done:
  bl = v(9, 9, 9); bh = v(-9, -9, -9); for (int i = 0; i < NP; i++) { Prim *q = P + i; V e[2] = {q->a, q->b}; for (int k = 0; k < 2; k++) { float r = fmaxf(q->r, q->s); bl = v(fminf(bl.x, e[k].x - r), fminf(bl.y, e[k].y - r), fminf(bl.z, e[k].z - r)); bh = v(fmaxf(bh.x, e[k].x + r), fmaxf(bh.y, e[k].y + r), fmaxf(bh.z, e[k].z + r)); } }
}
static int isHigh(void) { return land >= SNOWPEAK && land <= VOLCANO; }
static int isWet(void) { return land >= ICE && land <= HOTSPRING; }
static inline float edge(float x, float y) { return smooth(0, .14f, .5f - fmaxf(fabsf(x), fabsf(y))); }
static const float PX[4] = {-.05f, .06f, 0, .04f}, PY[4] = {.03f, -.04f, .06f, -.05f};
static float streamAt(float x, float y, float *along) { float a = .95f + var * .35f, c = cosf(a), s = sinf(a), u = x * c + y * s, w = -x * s + y * c; *along = u; return fabsf(w + sinf(u * 13 + var) * .035f); }
static float height(float x, float y) {
  float e = edge(x, y);
  if (land == ROCK) return 0;
  if (isWet()) { if (land == HOTSPRING) { float r = powf(powf(fabsf(x), 3) + powf(fabsf(y), 3), 1 / 3.f) + (fbm(x * 5 + seedf, y * 5, 0, 2) - .5f) * .1f; return r > .37f ? -.1f + .075f * smooth(.37f, .41f, r) * (1 + .5f * fbm(x * 14, y * 14, 2, 2)) : -.115f; } return -.1f + (land == ICE ? .012f * e * fbm(x * 6 + seedf, y * 6, 0, 3) : 0); }
  if (!isHigh()) { if (land == DUNE) return e * (.045f * fbm(x * 3 + seedf, y * 3, 0, 2) + .012f * sinf((x - y) * 26 + 5 * fbm(x * 3, y * 3, seedf, 2))); if (land == SNOWYWOOD || land == FROSTFIELD) return e * .06f * fbm(x * 4 + seedf, y * 4, 0, 3); return e * .035f * fbm(x * 6 + seedf, y * 6, 0, 3); }
  float base = HI + .02f * e * fbm(x * 7 + seedf, y * 7, 0, 3); if (flat) return base;
  float X = x - PX[var], Y = y - PY[var], w1 = (fbm(x * 4 + seedf, y * 4, 5, 2) - .5f) * .16f, w2 = (fbm(x * 4, y * 4 + seedf, 8, 2) - .5f) * .16f; float Xw = X + w1, Yw = Y + w2, r = sqrtf(Xw * Xw + Yw * Yw), rid = 1 - fabsf(2 * fbm(x * 4.5f + seedf, y * 4.5f, 3, 3) - 1);
  if (land == VOLCANO) { float R = sqrtf(X * X + Y * Y), m = sat(1 - R / .66f), al, w = streamAt(X, Y, &al), h = .86f * powf(m, 1.35f) + m * (1 - m) * .34f * (rid - .5f) + .03f * (fbm(x * 14, y * 14, 2, 2) - .5f), rim = .50f + .035f * noise(x * 16, y * 16, 1); if (h > rim) h = rim - sat((h - rim) * 4) * .17f; if (al > .03f && R > .1f) h -= .04f * smooth(.06f, .02f, w) * sat(m * 3); return base + fmaxf(h, 0); }
  // One main summit with lower shoulders, reaching the tile's edge so neighbours join into a range
  float m = sat(1 - r / .70f), k = land == SNOWPEAK ? 1.06f : .88f, ang = var * 1.7f + .6f, sx = Xw - cosf(ang) * .26f, sy = Yw - sinf(ang) * .26f, tx = Xw + cosf(ang + .5f) * .27f, ty = Yw + sinf(ang + .5f) * .27f;
  float h = k * powf(m, 1.5f); h = fmaxf(h, k * .62f * powf(sat(1 - sqrtf(sx * sx + sy * sy) / .36f), 1.1f)); h = fmaxf(h, k * .5f * powf(sat(1 - sqrtf(tx * tx + ty * ty) / .34f), 1.1f));
  h += sat(m * 1.6f) * (.42f * (rid - .62f) + .07f * (fbm(x * 15 + seedf, y * 15, 1, 3) - .5f)) * (1.1f - .5f * m); return base + fmaxf(h * (1 + .07f * (var % 3)), 0);
}
static float rockd(V p) { // a square slab above, a rounded hanging mountain below
  float t = -p.z, k = sat(t / 8.2f), q = mixf(14, 2.2f, smooth(0, .22f, k)), ax = fabsf(p.x) + 1e-3f, ay = fabsf(p.y) + 1e-3f, big = fmaxf(ax, ay), s = big * powf(powf(ax / big, q) + powf(ay / big, q), 1 / q), a = atan2f(p.y, p.x);
  float w = 5 * powf(1 - k, .78f) * (1 - .10f * smooth(0, .1f, k)); w += smooth(.02f, .3f, k) * (2.3f * (fbm(p.x * .55f + 4, p.y * .55f, p.z * .42f, 4) - .5f) + .75f * (.5f - fabsf(2 * noise(a * 4.2f, p.z * .22f, 3) - 1)) ) + sat(t * 2) * .22f * (fbm(p.x * 2.4f, p.y * 2.4f, p.z * 2.4f, 3) - .5f);
  return fmaxf(fmaxf(s - w, p.z), t - 7.4f) * .42f;
}

typedef struct { float d; int m; } Hit; // m: 0 ground, 1 side, 2 egg, 100+i a small shape
static float eggd(V p) { V q = v(p.x, p.y, p.z - .40f); float z = clampf(q.z / .37f, -1.15f, 1.15f), k = .262f * (1 - .17f * z - .05f * z * z); float d = (len(v(q.x / k, q.y / k, q.z / .37f)) - 1) * .2f; return d; }
static Hit map(V p, int all) { // all: ground goes on for ever, for shadows
  Hit h = {1e9f, -1};
  if (land >= EGG_DRAGON && land <= EGG_FUR) return (Hit){eggd(p), 2};
  if (land == ROCK) { h.d = rockd(p); h.m = 1; }
  else if (land <= VOLCANO) {
    float x = clampf(p.x, -.505f, .505f), y = clampf(p.y, -.505f, .505f), t = p.z - height(x, y); if (isHigh() && !flat) t *= .34f; else t *= .8f;
    if (all) { h.d = t; h.m = 0; } else { float s = fmaxf(fabsf(p.x), fabsf(p.y)) - .505f; if (isHigh() && s > -.06f && p.z < HI) s += .03f * fbm(p.x * 7, p.y * 7, p.z * 7 + seedf, 3) - .018f; float b = fmaxf(s, -.43f - p.z); if (t > b) { h.d = t; h.m = 0; } else { h.d = b; h.m = 1; } }
  }
  if (NP) { V c = v(clampf(p.x, bl.x, bh.x), clampf(p.y, bl.y, bh.y), clampf(p.z, bl.z, bh.z)); float far = len(sub(p, c)); if (far > .15f) { if (far < h.d) { h.d = far; h.m = 0; } } else for (int i = 0; i < NP; i++) { float d = dcone(p, P + i); if (d < h.d) { h.d = d; h.m = 100 + i; } } }
  return h;
}
static V normal(V p, int all) { float e = land == ROCK ? .02f : .0035f; float a = map(p, all).d; return norm(v(map(v(p.x + e, p.y, p.z), all).d - a, map(v(p.x, p.y + e, p.z), all).d - a, map(v(p.x, p.y, p.z + e), all).d - a)); }

static V albedo(V p, V n, int m, float *spec, V *glow) {
  *spec = 0; *glow = v(0, 0, 0);
  if (m >= 100) { Prim *q = P + m - 100; V c = q->col; if (q->kind == 1) c = mix(c, hex(0xf6f9ff), smooth(.25f, .6f, n.z + .25f * (noise(p.x * 30, p.y * 30, p.z * 30) - .5f))); if (q->kind == 2) { *spec = .8f; *glow = mul(c, .12f); } return c; }
  if (m == 2) {
    float a = atan2f(p.y - 0, p.x), z = p.z; *spec = .55f;
    if (land == EGG_DRAGON) { float R = 9, row = z * 13, k = floorf(row), u = a / 6.2832f * R * 2 + fmodf(k, 2) * .5f, fu = u - floorf(u) - .5f, fv = row - k, d = sqrtf(fu * fu * 1.2f + (fv - .1f) * (fv - .1f)); V c = mix(hex(0xffd9a0), hex(0xf2824f), sat(.9f - z)); c = mix(c, hex(0xb5402f), smooth(.52f, .7f, d) * .75f); return mix(c, hex(0xfff0c8), smooth(.3f, .05f, d) * .35f); }
    if (land == EGG_FEATHER) { float f = fbm(p.x * 5, p.y * 5, z * 5, 3), g = noise(p.x * 26 + 4, p.y * 26, z * 26); V c = mix(hex(0xf6fbff), hex(0x9fd0f7), smooth(.35f, .75f, f + (.5f - z) * .5f)); return mix(c, hex(0x4f78c4), smooth(.74f, .8f, g) * .8f); }
    if (land == EGG_FUR) { // short fur lying downwards, a pale belly band and a paw print
      float w = noise(p.x * 9, p.y * 9, z * 5) * .5f, h = noise(a * 26 + w * 6, 3, z * 7 + w * 3), h2 = noise(a * 48, 9, z * 13); V c = mix(hex(0xffe9cf), hex(0xb98ad0), smooth(.15f, .8f, z + w * .25f)); c = mix(c, hex(0x7a4f9c), smooth(.55f, .8f, h) * .5f); c = mix(c, hex(0xfff8ec), smooth(.62f, .85f, h2) * .4f); *spec = .12f; return c; }
    float s = sinf(a * 3 + z * 17 + 4 * fbm(p.x * 3, p.y * 3, z * 3, 2)); V c = mix(hex(0xe9ffd9), hex(0x7fd0a0), sat(.95f - z)); return mix(c, hex(0xe9b93f), smooth(.72f, .9f, s));
  }
  if (land == ROCK) { float s = fbm(p.x * .5f, p.y * .5f, p.z * 2.2f, 4), g = fbm(p.x * 3, p.y * 3, p.z * 3, 3); V c = mix(hex(0x8f6a66), hex(0x5f4560), sat(-p.z / 7)); c = mix(c, hex(0xb58d7c), smooth(.5f, .72f, s) * .7f); c = mul(c, .7f + .6f * g); float moss = smooth(1.6f * noise(p.x * 1.4f, p.y * 1.4f, 5) + .25f, 0, -p.z); c = mix(c, mul(hex(0x6aa544), .6f + .8f * g), moss); 
    return c; }
  float f = fbm(p.x * 5 + seedf, p.y * 5, 1, 3), g = noise(p.x * 38, p.y * 38, seedf), e = edge(p.x, p.y), w = mixf(.5f, f, e); int cold = land == FROSTFIELD || land == SNOWYWOOD || land == ICE || land == SNOWPEAK, hot = land == DUNE || land == JUNGLE || land == HOTSPRING || land == VOLCANO;
  if (m == 1 && !isHigh()) { // the cut side: turf hanging over layered earth
    float s = fbm(p.x * 4, p.y * 4, p.z * 14, 3), u = p.x + p.y * 1.3f, drip = .07f + .07f * noise(u * 14, seedf, 0); V c = cold ? mix(hex(0x7b86ad), hex(0xa7b0d0), s) : hot ? mix(hex(0x8f4a2f), hex(0xc27a48), s) : mix(hex(0x7d5138), hex(0xb27f55), s); if (noise(u * 9, p.z * 14, 3) > .8f) c = mix(c, hex(0xd8c4ae), .5f);
    if (isWet()) { if (land == LAKE || land == HOTSPRING) drip *= .7f; }
    if (p.z > height(clampf(p.x, -.5f, .5f), clampf(p.y, -.5f, .5f)) - drip) m = 0; else return c;
  }
  switch (land) {
    case MEADOW: return mix(mix(hex(0x66ad42), hex(0x94c954), smooth(.3f, .75f, w)), hex(0x4f9c38), g * g * .5f);
    case HEATH: return mix(mix(hex(0xb8984a), hex(0xd9c26c), smooth(.3f, .7f, w)), hex(0x8f7a3a), g * g * .5f);
    case DUNE: return mix(hex(0xe2b066), hex(0xf5d493), smooth(.25f, .75f, w) * .8f + g * .12f);
    case JUNGLE: return mix(mix(hex(0x2f8046), hex(0x58a854), smooth(.3f, .75f, w)), hex(0x1e6a38), g * g * .6f);
    case FROSTFIELD: *spec = .15f; return mix(hex(0xb9c9ea), hex(0xdde7f8), smooth(.3f, .7f, w));
    case SNOWYWOOD: return mix(hex(0xbccbe8), hex(0xdfe8f7), smooth(.3f, .7f, w));
    case ICE: { *spec = .9f; float c = fabsf(fbm(p.x * 4 + seedf, p.y * 4, 9, 3) - .5f), k = fabsf(fbm(p.x * 7, p.y * 7 + seedf, 4, 2) - .5f); V b = mix(hex(0x8fd8ef), hex(0xc6f1fb), w); return mix(b, hex(0xffffff), fmaxf(smooth(.022f, .004f, c), .6f * smooth(.014f, .003f, k)) * e); }
    case LAKE: { *spec = 1; float c = fabsf(fbm(p.x * 5 + seedf, p.y * 5, 2, 2) - .5f); V b = mix(hex(0x2486d0), hex(0x3fb0e6), w); return mix(b, hex(0x9fe6ff), smooth(.035f, .004f, c) * .45f * e); }
    case HOTSPRING: { float r = powf(powf(fabsf(p.x), 3) + powf(fabsf(p.y), 3), 1 / 3.f) + (fbm(p.x * 5 + seedf, p.y * 5, 0, 2) - .5f) * .1f; if (r > .385f) return mix(hex(0xffe9c0), hex(0xf09a4e), smooth(.40f, .5f, r)); *spec = 1; V c = mix(hex(0x18a7b8), hex(0x5fe6d2), smooth(.1f, .3f, r)); return mix(c, hex(0xffe37a), smooth(.3f, .38f, r)); }
    case SNOWPEAK: { float h = p.z - HI, s = smooth(.52f, .72f, n.z + h * .28f + .35f * (fbm(p.x * 9, p.y * 9, p.z * 9, 3) - .5f)); if (m == 1) s = smooth(HI - .1f - .06f * noise(p.x * 12 + p.y * 9, 0, 0), HI - .03f, p.z); V r = mix(hex(0x646f97), hex(0x98a3c6), fbm(p.x * 6, p.y * 6, p.z * 12, 3)); return mix(r, hex(0xe6edfa), s); }
    case CRAG: { V r = mix(hex(0x7d716c), hex(0xc2b4a6), fbm(p.x * 5, p.y * 5, p.z * 15, 4)); float mo = m == 1 ? smooth(HI - .09f - .07f * noise(p.x * 12 + p.y * 9, 0, 0), HI - .04f, p.z) : smooth(.80f, .93f, n.z + .3f * (f - .5f)) * smooth(.55f, .1f, p.z - HI); return mix(r, mix(hex(0x7aa548), hex(0xa5c662), g), mo * .9f); }
    case VOLCANO: { V r = mix(hex(0x3a2a35), hex(0x75565a), fbm(p.x * 6, p.y * 6, p.z * 13, 4)); if (m == 1) { float c = fabsf(fbm(p.x * 4, p.y * 4, p.z * 4 + seedf, 3) - .5f); *glow = mul(hex(0xff5a14), smooth(.010f, .001f, c) * .9f * smooth(.1f, -.3f, p.z)); return r; } if (flat) { float c = fabsf(fbm(p.x * 4 + seedf, p.y * 4, 2, 3) - .5f); *glow = mul(hex(0xff6a1a), smooth(.02f, .003f, c) * e * 1.3f); return r; }
      float X = p.x - PX[var], Y = p.y - PY[var], R = sqrtf(X * X + Y * Y), al, s = streamAt(X, Y, &al), pool = smooth(.125f, .095f, R), run = al > .04f ? smooth(.036f, .016f, s) * smooth(.44f, .3f, al) : 0, k = fmaxf(pool, run), t = fbm(p.x * 14, p.y * 14, p.z * 8, 2);
      *glow = add(mul(mix(hex(0xff4a08), hex(0xffe066), smooth(.35f, .65f, t)), k * 2.1f), mul(hex(0xff5a14), .35f * expf(-fmaxf(0, fminf(R - .12f, al > 0 && al < .4f ? s - .03f : 9)) * 22))); return mix(r, hex(0x2a1418), k); }
  }
  return v(1, 0, 1);
}
static int ALL = 1; static V SUN; static float shadow(V p, V n) { float r = 1, t = .02f, K = land == ROCK ? .3f : 1; p = add(p, mul(n, .012f / K)); for (int i = 0; i < 40 && t < 2.2f / K; i++) { float d = map(add(p, mul(SUN, t)), ALL).d; if (d < .0012f) return 0; r = fminf(r, 9 * d / t); t += clampf(d, .012f, .1f / K); } return sat(r); }
static float ao(V p, V n) { float o = 0, k = 1, K = land == ROCK ? 9 : 1; for (int i = 1; i <= 5; i++) { float h = .028f * i * K; o += (h - map(add(p, mul(n, h)), ALL).d) / K * k; k *= .72f; } return sat(1 - 2.7f * o); }
static V shade(V p, V dir, int m) {
  ALL = m != 1 || land == ROCK; V n = normal(p, 0), g; float sp; V c = albedo(p, n, m, &sp, &g);
  if (isWet() && land != ICE && m == 0 && sp > .5f) { float a = noise(p.x * 9 + seedf, p.y * 9, 1) - .5f, b = noise(p.x * 9, p.y * 9 + seedf, 7) - .5f; n = norm(v(a * .16f, b * .16f, 1)); }
  if (land == EGG_DRAGON) { float e = .012f; V s; float q; V gg; V a = albedo(add(p, v(0, 0, e)), n, 2, &q, &gg), b = albedo(sub(p, v(0, 0, e)), n, 2, &q, &gg); (void)s; n = norm(add(n, v(0, 0, (a.x - b.x) * .35f))); }
  float dl = sat(dot(n, SUN)), sh = dl > 0 ? shadow(p, n) : 0, o = ao(p, n), sky = .5f + .5f * n.z;
  V light = add(mul(v(1.0f, .87f, .66f), 1.75f * dl * sh), mul(mix(v(.46f, .30f, .36f), v(.52f, .58f, .92f), sky), .92f * (.35f + .65f * o))); float back = sat(dot(n, norm(v(.7f, -.7f, .1f)))); light = add(light, mul(v(.5f, .28f, .3f), back * .35f * o));
  V r = add(had(c, light), g); V hv = norm(sub(SUN, dir)); float fr = powf(1 - sat(-dot(n, dir)), 4); r = add(r, mul(v(1, .95f, .85f), sp * (powf(sat(dot(n, hv)), 60) * 1.1f * sh))); r = mix(r, v(.72f, .74f, 1.0f), sp * (.1f + .6f * fr) * .5f); return r;
}
static float tone(float x) { x = fmaxf(x, 0) * .92f; x = x * (1 + x * .12f) / (1 + x * .62f) * 1.32f; return powf(sat(x), 1 / 2.2f); }

// ---- clouds: light through lumpy fog ----
static V CB[14]; static float CR[14]; static int CN;
static float fog(V p) { float d = -1; for (int i = 0; i < CN; i++) d = fmaxf(d, 1 - len(sub(p, CB[i])) / CR[i]); if (d < -.35f) return 0; if (p.z < -.12f) d -= (-.12f - p.z) * 3.2f; float f = fbm(p.x * 2.6f + seedf, p.y * 2.6f, p.z * 2.6f, 5); return sat((d + (f - .5f) * 1.9f) * 2.3f); }

int main(int c, char **a) {
  land = atoi(a[1]); var = atoi(a[2]); flat = atoi(a[3]); build();
  V R = v(.70711f, -.70711f, 0), U = v(-.35355f, -.35355f, .86603f), D = v(-.61237f, -.61237f, -.5f); SUN = norm(add(add(mul(R, -.72f), v(.25f, .25f, 0)), v(0, 0, .82f)));
  int W, H; float ox, oy, S; // pixels, where the middle of the ground is, and pixels per drawing unit
  if (land <= VOLCANO) { S = 3; W = 72 * 3; H = 104 * 3; ox = 36; oy = 70; } else if (land <= NESTFRONT) { S = 7; W = 56 * 7; H = 40 * 7; ox = 28; oy = 22; } else if (land <= EGG_FUR) { S = 8; W = 36 * 8; H = 44 * 8; ox = 18; oy = 36; } else if (land == CLOUD) { S = 1; W = 640; H = 320; ox = 320; oy = 235; } else { S = 2; W = 1300; H = 720; ox = 325; oy = 6; }
  unsigned char *out = malloc(W * H * 4); int AA = land == CLOUD ? 1 : 3;
  if (land == CLOUD) { CN = 7 + var; for (int i = 0; i < CN; i++) { float k = CN > 1 ? i / (CN - 1.f) * 2 - 1 : 0; CR[i] = (.86f - .46f * k * k) * (.75f + rnd() * .5f); CB[i] = v(k * 1.55f, (rnd() - .5f) * .5f, CR[i] * .30f + rnd() * .30f * (1 - k * k)); } }
  for (int py = 0; py < H; py++) for (int px = 0; px < W; px++) {
    V acc = v(0, 0, 0); float al = 0;
    if (land == CLOUD) {
      float x = (px - ox) / 138.f, z = -(py - oy) / 138.f, T = 1; V L = norm(v(-.55f, -.45f, .75f)); for (float y = -1; y < 1 && T > .01f; y += .032f) { V p = v(x, y, z); float d = fog(p); if (d <= 0) continue; float q = 0; for (int i = 1; i <= 6; i++) q += fog(add(p, mul(L, i * .085f))); float l = expf(-q * .42f), k = 1 - expf(-d * .28f); V col = mix(v(.60f, .43f, .74f), v(1.0f, .93f, .86f), l); col = mix(col, v(1, .74f, .66f), sat(-z * 1.1f + .1f) * .55f * (1 - l * .5f)); acc = add(acc, mul(col, T * k)); al += T * k; T *= 1 - k; }
    } else for (int s = 0; s < AA * AA; s++) {
      float sx = ((px + (s % AA + .5f) / AA) / S - ox) / UNIT, sy = ((py + (s / AA + .5f) / AA) / S - oy) / UNIT; V o = add(add(mul(R, sx), mul(U, -sy)), mul(D, land == ROCK ? -16 : -2.4f)); float t = 0, far = land == ROCK ? 34 : 5; int hit = -1;
      for (int i = 0; i < 260 && t < far; i++) { Hit h = map(add(o, mul(D, t)), 0); if (h.d < (land == ROCK ? .004f : .0009f)) { hit = h.m; break; } t += h.d * .92f; }
      if (hit < 0) continue; V p = add(o, mul(D, t)); if (land == ROCK && p.z > -.01f) continue; acc = add(acc, shade(p, D, hit)); al += 1;
    }
    unsigned char *q = out + (py * W + px) * 4; float n = land == CLOUD ? 1 : AA * AA; if (al > 0) { acc = mul(acc, 1 / al); if (land == CLOUD) { q[0] = sat(acc.x) * 255; q[1] = sat(acc.y) * 255; q[2] = sat(acc.z) * 255; } else { q[0] = tone(acc.x) * 255; q[1] = tone(acc.y) * 255; q[2] = tone(acc.z) * 255; } } else q[0] = q[1] = q[2] = 0; q[3] = sat(al / n) * 255;
  }
  FILE *f = fopen(a[4], "wb"); fwrite(out, 1, W * H * 4, f); fclose(f); printf("%d %d\n", W, H); return 0;
}
