"""LUNARIS — Ay yüzey dokusu üretici (geliştirme aracı, siteye yüklenmez).

Dışarıdan görsel kullanmaz: denizlerin (maria) ve büyük kraterlerin gerçek
selenografik enlem/boylamları + tohumlu gürültü + tohumlu krater dağılımı.
Çıktı: assets/moon/moon-albedo.webp ve moon-height.webp (eş-dikdörtgen, 2048x1024,
sol kenar 180° B, orta 0° = Dünya'ya bakan yüzün ortası, üst kuzey).

    python scripts/bake-moon.py            # 2048x1024
    MOON_W=1024 python scripts/bake-moon.py  # hızlı taslak
"""
import os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

W = int(os.environ.get('MOON_W', 2048))
H = W // 2
rng = np.random.default_rng(1969)
lon = (np.arange(W) + 0.5) / W * 360 - 180
lat = 90 - (np.arange(H) + 0.5) / H * 180
LON, LAT = np.meshgrid(np.radians(lon), np.radians(lat))
P = np.stack([np.cos(LAT) * np.sin(LON), np.sin(LAT), np.cos(LAT) * np.cos(LON)], -1).astype(np.float32)


def vec(la, lo):
    la, lo = np.radians(la), np.radians(lo)
    return np.array([np.cos(la) * np.sin(lo), np.sin(la), np.cos(la) * np.cos(lo)])


perm = rng.permutation(256)
perm = np.concatenate([perm, perm, perm])
grads = rng.normal(size=(256, 3)).astype(np.float32)
grads /= np.linalg.norm(grads, axis=1, keepdims=True)


def perlin(p):
    i = np.floor(p).astype(int)
    f = p - i
    i &= 255
    u = f * f * f * (f * (f * 6 - 15) + 10)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = perm[perm[perm[i[..., 0] + dx] + i[..., 1] + dy] + i[..., 2] + dz]
                g = grads[h]
                d = (g * (f - np.array([dx, dy, dz]))).sum(-1)
                w = (np.where(dx, u[..., 0], 1 - u[..., 0]) * np.where(dy, u[..., 1], 1 - u[..., 1])
                     * np.where(dz, u[..., 2], 1 - u[..., 2]))
                out = out + d * w
    return out


def octave(job):
    off, freq = job
    return perlin((P + np.float32(off)) * np.float32(freq) + np.float32(31.7))


# Gürültü işleri: ad -> (kaydırma, frekans, oktav, kazanç). Oktavlar paralel hesaplanır.
FIELDS = {
    'w0': (0, 2.6, 7, .56), 'w1': (7.3, 2.6, 7, .56), 'w2': (14.6, 2.6, 7, .56),
    'terrain': (0, 5, 7, .55), 'mottle': (3, 4, 6, .6), 'seaTex': (9, 6, 6, .62),
    'rough': (1, 40, 4, .6), 'fine': (5, 60, 3, .6),
}


def noise_fields():
    jobs, where = [], []
    for name, (off, fr, octs, gain) in FIELDS.items():
        for o in range(octs):
            jobs.append((off, fr * 2.03 ** o))
            where.append((name, gain ** o))
    F = {k: np.zeros((H, W), np.float32) for k in FIELDS}
    with ProcessPoolExecutor(min(6, os.cpu_count() or 2)) as ex:
        for (name, a), v in zip(where, ex.map(octave, jobs)):
            F[name] += np.float32(a) * v
    return F


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ── Denizler: (enlem, boylam, yarıçap°, koyuluk) ──
MARIA = [
    (34, -17, 18.5, 1.0), (28, 18, 11.5, 1.0), (9, 30, 13, 1.0), (3, 37, 8, .95), (17, 59, 7.6, 1.0),
    (-5, 51, 10, .9), (-14, 53, 7, .8), (-15, 35, 5.8, .95), (-20, -15, 11, .85), (-13, -22, 9, .85),
    (-24, -39, 6.6, 1.0), (22, -54, 15, .95), (8, -52, 14, .95), (-6, -46, 11, .9), (38, -58, 10, .85),
    (1, -30, 11, .85), (13, 4, 5, .8), (2, -2, 4.5, .6), (56, -28, 6, .7), (57, -8, 6, .75), (57, 10, 6, .75),
    (55, 28, 6, .7), (44, -32, 5, .85), (12, 87, 6, .6), (-2, 86, 6, .6), (57, 80, 4.5, .5),
    (27, 147, 5, .8), (-34, 163, 5, .6), (-19, -93, 5, .7), (-20, 129, 3, .9), (-5, -68, 3.2, 1.0),
]
if __name__ == '__main__':
    F = noise_fields()
    warp = np.stack([F['w0'], F['w1'], F['w2']], -1)
    Q = P + warp * 0.17
    Q /= np.linalg.norm(Q, axis=-1, keepdims=True)
    # Metaball alanı: komşu denizler tek kıyı çizgisinde kaynaşır (Imbrium-Procellarum gibi)
    field = np.zeros((H, W))
    for la, lo, r, dark in MARIA:
        ang = np.degrees(np.arccos(np.clip(Q @ vec(la, lo), -1, 1)))
        field += dark * np.exp(-0.9 * (ang / r) ** 4)
    sea = smooth(0.26, 0.80, field + 0.13 * F["seaTex"])

    height = F['terrain'] * 0.55 * (1 - 0.8 * sea) - sea * 0.42
    albedo = 0.77 + 0.17 * F['mottle'] - sea * (0.33 + 0.20 * F['seaTex'])


    def window(la, reach):
        y0 = max(0, int((90 - la - reach) / 180 * H))
        y1 = min(H, int((90 - la + reach) / 180 * H) + 2)
        top = min(89.9, abs(la) + reach)
        half = min(180.0, reach / max(np.cos(np.radians(top)), 1e-3))
        return y0, y1, half


    def crater(la, lo, r, depth=1.0, bright=0.0, flat=0.0):
        reach = r * 2.4
        y0, y1, half = window(la, reach)
        n = min(W, int(half / 360 * W) * 2 + 3)
        c = int((lo + 180) / 360 * W)
        xs = (np.arange(n) - n // 2 + c) % W
        ix = np.ix_(np.arange(y0, y1), xs)
        d = np.degrees(np.arccos(np.clip(P[ix] @ vec(la, lo), -1, 1))) / r
        bowl = np.where(d < 1, np.maximum(d * d, flat) - 1, 0)
        rim = np.exp(-((d - 1) / 0.17) ** 2) * 0.24 + np.where(d > 1, np.exp(-(d - 1) * 3.2) * 0.12, 0)
        k = depth * min(r, 3.0) ** 0.75 * 0.20
        height[ix] += k * (bowl * 0.8 + rim)
        if bright:
            albedo[ix] += bright * np.exp(-(d / 1.35) ** 2)


    # Rastgele kraterler: güç yasası; denizler genç olduğu için daha seyrek
    for _ in range(9000):
        v = rng.normal(size=3)
        v /= np.linalg.norm(v)
        la, lo = np.degrees(np.arcsin(v[1])), np.degrees(np.arctan2(v[0], v[2]))
        r = min(3.6, 0.20 * (1 - rng.random()) ** (-1 / 2.0))
        s = sea[min(H - 1, int((90 - la) / 180 * H)), min(W - 1, int((lo + 180) / 360 * W))]
        if s > 0.4 and (r > 0.7 or rng.random() < 0.72):
            continue
        crater(la, lo, r, 0.55 + 0.6 * rng.random(), bright=0.10 if rng.random() < 0.10 and r < 0.9 else 0)

    # Adlandırılmış kraterler
    for la, lo, r, dep, br, fl in [
        (-43.3, -11.4, 1.5, 1.5, .25, 0), (9.6, -20.1, 1.6, 1.4, .22, .2), (8.1, -38, .7, 1.3, .30, 0),
        (23.7, -47.4, .75, 1.3, .42, 0), (51.6, -9.4, 1.7, .8, -.30, .8), (-58.4, -14.4, 3.7, 1.0, .02, .5),
        (-9.3, -1.9, 2.6, .9, 0, .6), (-13.4, -2.8, 1.8, 1.0, 0, .4), (-8.9, 61, 2.2, 1.1, .08, .3),
        (-11.4, 26.4, 1.7, 1.1, .03, .3), (-25.1, 60.4, 2.9, 1.0, 0, .5), (16.1, 46.8, .5, 1.2, .34, 0),
        (-32.5, 54.2, 1.2, 1.2, .18, 0), (14.5, -11.3, 1.0, 1.1, 0, .2), (29.7, -4, 1.4, .8, 0, .7),
    ]:
        crater(la, lo, r, dep, br, fl)


    def rays(la, lo, start, length, strength, count, seed):
        c = vec(la, lo)
        e = np.cross([0, 1, 0], c)
        e /= np.linalg.norm(e)
        n = np.cross(c, e)
        d = np.degrees(np.arccos(np.clip(P @ c, -1, 1)))
        a = np.arctan2(P @ n, P @ e)
        g = np.random.default_rng(seed)
        out = np.zeros((H, W))
        for t in np.linspace(-np.pi, np.pi, count, endpoint=False) + g.normal(0, .16, count):
            L = length * (0.45 + 0.75 * g.random())
            da = np.angle(np.exp(1j * (a - t)))
            off = np.degrees(np.sin(np.clip(da, -np.pi / 2, np.pi / 2))) * np.sin(np.radians(d))
            w = 0.5 + d * 0.045
            out = np.maximum(out, np.exp(-(off / w) ** 2) * np.clip(1 - d / L, 0, 1) ** 1.2 * (np.abs(da) < np.pi / 2))
        broken = 0.55 + 0.95 * F['seaTex'] + 0.5 * F['rough']
        halo = np.exp(-(d / (start * 2.2)) ** 2)
        return strength * np.clip(out * np.clip(broken, 0, 1.3) * smooth(start * .8, start * 1.6, d) + halo * .55, 0, 1)


    albedo += rays(-43.3, -11.4, 1.6, 66, .26, 23, 5)
    albedo += rays(9.6, -20.1, 1.7, 17, .24, 19, 6)
    albedo += rays(8.1, -38, .8, 12, .22, 13, 7)
    albedo += rays(23.7, -47.4, .8, 9, .28, 11, 8)
    albedo += rays(16.1, 46.8, .6, 9, .24, 9, 9)
    albedo += rays(-32.5, 54.2, 1.0, 14, .20, 11, 10)

    albedo += F['fine'] * 0.06
    height += F['rough'] * 0.05

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'moon')
    os.makedirs(out, exist_ok=True)
    A = (np.clip(albedo, 0.05, 1) * 255).astype(np.uint8)
    lo_, hi_ = np.percentile(height, [0.05, 99.95])
    G = (np.clip((height - lo_) / (hi_ - lo_), 0, 1) * 255).astype(np.uint8)
    Image.fromarray(A).convert('RGB').save(os.path.join(out, 'moon-albedo.webp'), quality=88, method=6)
    Image.fromarray(G).convert('RGB').save(os.path.join(out, 'moon-height.webp'), quality=92, method=6)
    for f in sorted(os.listdir(out)):
        print(f, os.path.getsize(os.path.join(out, f)) // 1024, 'KB')
