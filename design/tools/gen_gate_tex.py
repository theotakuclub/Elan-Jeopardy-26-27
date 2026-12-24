"""Bakes the castle gate pictures: a stone wall with an arched gateway (transparent opening),
and the two oak doors with iron straps, studs and ring knockers. Everything is drawn here
procedurally (noise, bevels, lighting), so no outside photo is needed."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import os, math
OUT = '/home/claude/banquet/gate'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
W, H = 1920, 1080

# gateway geometry (shared with the page)
GX0, GX1 = 590, 1330            # opening left/right
GW = GX1 - GX0                  # 740
R = GW // 2                     # arch radius
SPRING = 640                    # where the arch starts
CX = (GX0 + GX1) // 2
TOP = SPRING - R                # 190

def noise(h, w, scales=((4, 1.0), (16, 0.5), (64, 0.25), (256, 0.12)), seed=0):
    r = np.random.default_rng(seed)
    acc = np.zeros((h, w), np.float32)
    tot = 0
    for s, a in scales:
        g = r.random((max(2, h // s + 2), max(2, w // s + 2))).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w + s * 2, h + s * 2), Image.BICUBIC)
        acc += np.asarray(img, np.float32)[s:s + h, s:s + w] / 255 * a
        tot += a
    return acc / tot

def aniso(h, w, sx, sy, seed):
    """noise stretched: sx, sy are cell sizes in px"""
    r = np.random.default_rng(seed)
    g = r.random((h // sy + 3, w // sx + 3)).astype(np.float32)
    img = Image.fromarray((g * 255).astype(np.uint8)).resize(((w // sx + 3) * sx, (h // sy + 3) * sy), Image.BICUBIC)
    return np.asarray(img, np.float32)[:h, :w] / 255

# ------------------------------------------------------------------ stone wall
def stone_wall():
    base = np.zeros((H, W, 3), np.float32)
    height = np.zeros((H, W), np.float32)      # for bevel lighting
    n_fine = noise(H, W, ((3, 1.0), (9, 0.6), (30, 0.4)), seed=1)
    n_big = noise(H, W, ((80, 1.0), (240, 0.8)), seed=2)
    y = 0
    row = 0
    while y < H:
        rh = int(rng.integers(62, 84))
        x = -int(rng.integers(0, 140))
        while x < W:
            bw = int(rng.integers(120, 230))
            x0, x1, y0, y1 = max(0, x), min(W, x + bw), y, min(H, y + rh)
            if x1 > x0 and y1 > y0:
                tint = np.array([0.35, 0.33, 0.30]) * rng.uniform(0.72, 1.1) * np.array([1, 1, rng.uniform(0.94, 1.04)])
                base[y0:y1, x0:x1] = tint
                # pillowed block: bright in the middle, falling at the edges
                yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
                dx = np.minimum(xx - x, x + bw - xx) / 14
                dy = np.minimum(yy - y, y + rh - yy) / 12
                height[y0:y1, x0:x1] = np.clip(np.minimum(dx, dy), 0, 1) ** 0.6
            x += bw
        y += rh
        row += 1
    # warp everything so block edges are hand-cut, not ruled
    yy, xx = np.mgrid[0:H, 0:W]
    wx = (noise(H, W, ((10, 1.0), (40, 0.8)), seed=21) - 0.5) * 22
    wy = (noise(H, W, ((10, 1.0), (40, 0.8)), seed=22) - 0.5) * 18
    sx = np.clip(xx + wx, 0, W - 1).astype(int); sy = np.clip(yy + wy, 0, H - 1).astype(int)
    height = height[sy, sx]; base = base[sy, sx]
    # rough face: chips, pits and bulges
    rough = noise(H, W, ((5, 1.0), (15, 0.9), (45, 0.7)), seed=23)
    height = height * (0.55 + 0.45 * rough) + 0.25 * rough * (height > 0.06)
    height -= (n_big > 0.6) * (n_big - 0.6) * 1.2
    col = base * (0.62 + 0.5 * n_fine[..., None]) * (0.85 + 0.3 * n_big[..., None])
    # bevel light from upper left
    gy, gx = np.gradient(height)
    shade = np.clip(1.0 - (gx + gy) * 6.0, 0.35, 1.8)
    col *= shade[..., None]
    mortar = height < 0.05
    col[mortar] = np.array([0.10, 0.095, 0.09]) * (0.6 + 0.7 * n_fine[mortar][:, None])
    # rain grime running down, and damp at the foot of the wall
    streak = aniso(H, W, 7, 260, seed=24)
    col *= (1 - 0.32 * np.clip(streak - 0.45, 0, 1) * 2)[..., None]
    col *= (1 - 0.25 * np.clip((yy - H * 0.7) / (H * 0.3), 0, 1))[..., None]
    moss = (noise(H, W, ((12, 1.0), (50, 1.0)), seed=25) > 0.7) & mortar
    col[moss] = col[moss] * 0.6 + np.array([0.06, 0.08, 0.04])
    return col, height

def arch_mask(pad=0):
    """True inside the gateway opening (grown by pad px)."""
    yy, xx = np.mgrid[0:H, 0:W]
    inside = (xx >= GX0 - pad) & (xx < GX1 + pad) & (yy >= SPRING)
    inside |= ((xx - CX) ** 2 + (yy - SPRING) ** 2) <= (R + pad) ** 2
    return inside

def voussoirs(col, height):
    """Ring of wedge stones around the arch and dressed jamb stones down the sides."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ring_w = 92
    r = np.sqrt((xx - CX) ** 2 + (yy - SPRING) ** 2)
    ang = np.arctan2(yy - SPRING, xx - CX)       # -pi..0 on the upper half
    in_ring = (r > R) & (r < R + ring_w) & (yy < SPRING)
    nseg = 17
    seg = np.floor((ang + math.pi) / math.pi * nseg)
    frac = ((ang + math.pi) / math.pi * nseg) % 1
    edge = np.minimum(np.minimum(frac, 1 - frac) * (r * math.pi / nseg) / 12, np.minimum(r - R, R + ring_w - r) / 12)
    n = noise(H, W, ((4, 1.0), (14, 0.6)), seed=5)
    tone = 0.40 + 0.06 * np.sin(seg * 2.3)
    c = np.stack([tone, tone * 0.93, tone * 0.86], -1) * (0.7 + 0.45 * n[..., None])
    hgt = np.clip(edge, 0, 1) ** 0.6
    # keystone a little bigger and brighter
    key = in_ring & (np.abs(ang + math.pi / 2) < math.pi / nseg / 2)
    c[key] *= 1.12
    # jambs
    in_jamb = ((xx >= GX0 - ring_w) & (xx < GX0) | (xx >= GX1) & (xx < GX1 + ring_w)) & (yy >= SPRING) & (yy < H)
    jy = ((yy - SPRING) % 104)
    jedge = np.minimum(np.minimum(jy, 104 - jy) / 12, np.minimum(np.abs(xx - (GX0 - ring_w)), np.abs(xx - GX0)) / 12)
    jedge2 = np.minimum(np.minimum(jy, 104 - jy) / 12, np.minimum(np.abs(xx - GX1), np.abs(xx - (GX1 + ring_w))) / 12)
    jh = np.where(xx < CX, jedge, jedge2)
    sel = in_ring | in_jamb
    h2 = np.where(in_ring, hgt, np.clip(jh, 0, 1) ** 0.6)
    rough = noise(H, W, ((4, 1.0), (12, 0.8), (36, 0.6)), seed=31)
    h2 = h2 * (0.6 + 0.4 * rough) + 0.2 * rough * (h2 > 0.07)
    gy, gx = np.gradient(h2)
    shade = np.clip(1.0 - (gx + gy) * 5.0, 0.4, 1.7)
    out = c * shade[..., None]
    mort = h2 < 0.07
    out[mort] = 0.11
    col[sel] = out[sel]
    # deep shadow inside the reveal right next to the opening
    d_in = np.where(yy < SPRING, r - R, np.minimum(np.abs(xx - GX0), np.abs(xx - GX1)))
    reveal = (d_in > 0) & (d_in < 26) & sel
    col[reveal] *= (0.35 + 0.65 * (d_in[reveal] / 26))[:, None]
    return col

col, height = stone_wall()
col = voussoirs(col, height)
# night grade: cool, dark, and a soft vignette; warm light comes later from the page (torches)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
vig = 1 - 0.55 * np.clip(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.55) / (H * 0.75)) ** 2, 0, 1)
col = col * vig[..., None]
col = col * np.array([0.95, 0.96, 1.02])
# ground: worn flagstone threshold strip
ground = yy > H - 46
col[ground] *= 0.55
alpha = np.where(arch_mask(), 0, 255).astype(np.uint8)
img = np.clip(col * 255, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([img, alpha]), 'RGBA').save(f'{OUT}/wall.png', optimize=True)

# ------------------------------------------------------------------ doors
DW, DH = GW // 2 + 6, H - TOP          # each leaf, 376 x 890 (6px overlap at the meeting stile)
def leaf(side):
    """side 'l' or 'r'. Hinge is on the outer edge."""
    h, w = DH, DW
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    planks = 5
    pw = w / planks
    pi_ = np.floor(xx / pw)
    px = xx - pi_ * pw
    # grain: wavy lines running down each plank
    warp = aniso(h, w, 14, 160, seed=11 if side == 'l' else 12) * 0.7 + aniso(h, w, 40, 400, seed=15) * 0.3
    rings = np.sin((px * 0.35 + warp * 40 + pi_ * 7.3)) * 0.5 + 0.5
    rings = rings ** 1.6
    fibre = aniso(h, w, 3, 90, seed=13)
    # knots: dark ellipses with rings bent round them
    for kn in range(9):
        kx, ky = rng.uniform(0, w), rng.uniform(80, h - 40)
        dk = np.sqrt(((xx - kx) / 9) ** 2 + ((yy - ky) / 22) ** 2)
        rings = np.where(dk < 3.5, rings * 0.4 + 0.6 * (np.sin(dk * 3) * 0.5 + 0.5), rings)
        fibre = np.where(dk < 1, fibre * 0.3, fibre)
    blot = noise(h, w, ((20, 1.0), (70, 0.7), (200, 0.5)), seed=14 + (side == 'r'))
    tone = 0.82 + 0.18 * np.sin(pi_ * 2.17 + (side == 'r') * 1.3)
    wood = np.stack([0.27, 0.165, 0.095])[None, None, :] * tone[..., None]
    wood = wood * (0.62 + 0.30 * rings[..., None] + 0.16 * fibre[..., None]) * (0.70 + 0.55 * blot[..., None])
    # plank edges: dark seam + small highlight
    seam = np.minimum(px, pw - px)
    wood *= np.clip(0.35 + seam / 5, 0.35, 1)[..., None]
    wood[(px > 2) & (px < 4)] *= 1.15
    # weathering: lighter near the bottom
    wood *= (1 + 0.18 * np.clip((yy - h * 0.75) / (h * 0.25), 0, 1) * blot)[..., None]
    img = Image.fromarray(np.clip(wood * 255, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    hinge_x = 0 if side == 'l' else w
    inner_x = w if side == 'l' else 0
    def iron(poly_or_box, kind='rect'):
        return poly_or_box
    # iron straps (hinge bands) drawn as layered shapes for a bevel
    def strap(y, t=34):
        tip = 66
        if side == 'l':
            body = [(0, y), (w - 54, y), (w - 54 + tip * 0.4, y + t / 2), (w - 54, y + t), (0, y + t)]
        else:
            body = [(w, y), (54, y), (54 - tip * 0.4, y + t / 2), (54, y + t), (w, y + t)]
        d.polygon([(px_, py_ + 3) for px_, py_ in body], fill=(8, 6, 5))                 # shadow
        d.polygon(body, fill=(44, 42, 42))
        d.line(body[:2], fill=(96, 92, 88), width=3)                                      # top highlight
        d.line([body[3], body[4]], fill=(18, 17, 17), width=3)
        # rivets
        for k in range(6):
            rx = 22 + k * (w - 110) / 5 if side == 'l' else w - 22 - k * (w - 110) / 5
            rivet(rx, y + t / 2, 7)
    def rivet(cx, cy, r):
        d.ellipse([cx - r + 1, cy - r + 2, cx + r + 1, cy + r + 2], fill=(6, 5, 4))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(52, 50, 48))
        d.ellipse([cx - r * 0.7, cy - r * 0.75, cx + r * 0.2, cy + r * 0.1], fill=(120, 114, 106))
        d.ellipse([cx - r * 0.45, cy - r * 0.5, cx - r * 0.1, cy - r * 0.15], fill=(176, 168, 156))
    for y in (int(h * 0.27), int(h * 0.56), int(h * 0.85)):
        strap(y)
    # studs in a loose grid between straps
    for y in (int(h * 0.15), int(h * 0.42), int(h * 0.71)):
        for k in range(5):
            cx = (k + 0.5) * pw
            if abs(cx - inner_x) < 30:
                continue
            rivet(cx, y + (8 if k % 2 else 0), 6)
    # ring knocker on the inner side
    kx = w - 92 if side == 'l' else 92
    ky = int(h * 0.47)
    d.ellipse([kx - 30, ky - 30, kx + 30, ky + 30], fill=(10, 8, 6))
    d.regular_polygon((kx, ky - 2, 28), 8, fill=(48, 46, 44))
    d.regular_polygon((kx, ky - 3, 20), 8, fill=(70, 66, 62))
    rivet(kx, ky - 3, 9)
    # the ring hangs below
    for off, colr, wd in ((3, (6, 5, 4), 13), (0, (50, 48, 46), 12)):
        d.ellipse([kx - 44, ky + 6 + off, kx + 44, ky + 94 + off], outline=colr, width=wd)
    d.arc([kx - 44, ky + 6, kx + 44, ky + 94], 150, 250, fill=(140, 132, 120), width=3)
    d.arc([kx - 38, ky + 12, kx + 38, ky + 88], 320, 40, fill=(20, 18, 17), width=3)
    for _ in range(40):
        x0, y0 = rng.uniform(0, w), rng.uniform(0, h)
        ang_ = rng.uniform(-0.6, 0.6) + (math.pi / 2 if rng.random() < 0.3 else 0)
        L = rng.uniform(10, 50)
        d.line([(x0, y0), (x0 + L * math.cos(ang_), y0 + L * math.sin(ang_))], fill=(40, 26, 16), width=1)
    # meeting stile shadow and hinge-side shadow
    arr = np.asarray(img, np.float32) / 255
    dist_inner = np.abs(xx - inner_x)
    arr *= np.clip(0.45 + dist_inner / 40, 0.45, 1)[..., None]
    dist_hinge = np.abs(xx - hinge_x)
    arr *= np.clip(0.55 + dist_hinge / 60, 0.55, 1)[..., None]
    # top of the leaf is in the arch shadow
    arr *= np.clip(0.55 + yy / 500, 0.55, 1)[..., None]
    # arch-shaped alpha: leaf is a quarter of the round top
    ax = xx + (0 if side == 'l' else (GW // 2 - 6))   # x within the full opening
    inside = (yy >= R) | (((ax - R) ** 2 + (yy - R) ** 2) <= (R - 1) ** 2)
    a = np.where(inside, 255, 0).astype(np.uint8)
    a = np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(0.8)))
    # thin dark frame on the arch edge
    rr_ = np.sqrt((ax - R) ** 2 + (yy - R) ** 2)
    rim = (yy < R) & (rr_ > R - 10)
    arr[rim] *= 0.4
    out = np.clip(arr * 255, 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([out, a]), 'RGBA').save(f'{OUT}/door-{side}.png', optimize=True)

leaf('l')
leaf('r')
print('gate', TOP, SPRING, GX0, GX1, DW, DH)
