#!/usr/bin/env python3
"""Turn the image tool's 4000x800 street plates into the game's 720-tall loops.

For each city: find the row where the asphalt starts, put that row on 604 (the
line the tank sits on) by scaling the building band into the 604 rows above it
and the asphalt band into the 116 rows below it, then cut the loop where one
building can stand next to another and dissolve the join over a short band.

Why the cut and not a wide dissolve: the new plates are a wall of buildings all
the way to the top edge, so a long cross-fade shows as two facades ghosted
through each other. A short dissolve placed on a strong vertical edge reads as
the party wall between two buildings, which is what a street looks like.

usage: build_street_plates.py SRC_DIR VERSION OUT_DIR [city ...]
       SRC_DIR holds <city>-<version>.webp; 'title' is a pan, not a loop, and is
       only scaled to 720 tall.
"""
import sys, os, glob
import numpy as np
from PIL import Image

KERB = 604          # row the asphalt starts on, in the finished plate
ROAD = 720 - KERB   # rows of road under it
OUT_H = 720
BLEND = 70          # px of dissolve at the join, across the buildings
SKY_BLEND = 480     # px of dissolve above the rooftops: clouds need the room
SEARCH = 450        # how far either end may slide looking for a matching pair
MAX_W = 4096        # smallest MAX_TEXTURE_SIZE we can count on on a phone GPU


def kerb_row(a):
    """first row from which the picture is flat all the way to the bottom"""
    g = np.abs(np.diff(a, axis=1)).mean(axis=(1, 2))
    H = len(g)
    for y in range(360, H - 45):
        if g[y] < 4.5 and g[y:y + 40].mean() < 3.5 and g[y + 40:].mean() < 3.5:
            return y
    return None


def roofline(img):
    """per column, the row where the sky ends, as a smooth curve.

    The strongest vertical gradient in a column is the roof edge (clouds are
    soft, buildings are hard), so the first row past half that strength lands on
    the roof rather than on a balcony line further down. The result is median
    filtered across 21 columns: without that the row jumps between the roof and
    the balcony below it from one column to the next, and the join comes out as
    hard vertical stripes in the sky. Then it is pulled up a few px, so a miss
    can only ever treat a sliver of roof as sky."""
    g = np.abs(np.diff(img, axis=0)).sum(axis=2)
    H, W = g.shape
    k = np.ones(5) / 5.0
    g = np.apply_along_axis(lambda r: np.convolve(r, k, 'same'), 0, g)
    R = np.zeros(W, dtype=np.int32)
    for x in range(W):
        top = g[16:max(17, H - 120), x]
        R[x] = 16 + int(np.argmax(top > 0.55 * top.max()))
    w = 31
    pad = np.pad(R, w // 2, mode='edge')
    R = np.median(np.lib.stride_tricks.sliding_window_view(pad, w), axis=1)
    k = np.ones(9) / 9.0
    R = np.convolve(np.pad(R, 4, mode='edge'), k, 'same')[4:-4]
    return np.clip(R - 4, 0, H - 1)


def rows_weights(h):
    """the wall of buildings and the kerb row matter more than flat asphalt"""
    w = np.ones(h, dtype=np.float32)
    w[:400] = 1.5
    w[500:604] = 1.5
    return w


def build_street(path, out_path, blend=BLEND, sky_blend=SKY_BLEND):
    src = Image.open(path).convert('RGB')
    W, H = src.size
    a = np.asarray(src).astype(np.float32)
    k = kerb_row(a)
    if k is None:
        raise SystemExit('%s: no asphalt band found' % path)
    scale = KERB / float(k)
    wf = int(round(W * scale))
    buildings = src.crop((0, 0, W, k)).resize((wf, KERB), Image.LANCZOS)
    road = src.crop((0, k, W, H)).resize((wf, ROAD), Image.LANCZOS)
    img = np.concatenate([np.asarray(buildings), np.asarray(road)], axis=0).astype(np.float32)
    Wh = img.shape[1]

    col = img.mean(axis=(0, 2))
    edge = np.abs(np.diff(img, axis=1)).mean(axis=(0, 2))      # edge at x between x and x+1
    w = rows_weights(OUT_H)
    Rg = roofline(img)
    small = img[::3, ::2]

    def score(p, q):
        tone = abs(col[q - 1] - col[p])
        e = edge[max(0, q - 1)] + edge[min(len(edge) - 1, p)]
        d = np.abs(small[:, (q - blend) // 2:(q) // 2] - small[:, p // 2:(p + blend) // 2])
        strip = float(d.mean()) if d.size else 99.0
        # the sky is the one band that shows a step, so it is scored on its own
        sky = float(np.abs(img[:80, q - blend:q] - img[:80, p:p + blend]).mean())
        # a tall structure at one end and clear sky at the other ghosts across
        # the fade, so the two rooflines want to agree over the whole mix
        rp = float(np.abs(Rg[p:p + sky_blend] - Rg[q - sky_blend:q]).mean())
        lost = 0.02 * (p + (Wh - q))
        return tone + 0.25 * strip + 0.6 * sky + 0.15 * rp - 0.6 * e + lost

    best = None
    for p in range(0, SEARCH, 6):
        for q in range(Wh - SEARCH, Wh - 40, 6):
            s = score(p, q)
            if best is None or s < best[0]:
                best = (s, p, q)
    s, p, q = best
    for pp in range(max(0, p - 6), p + 7):
        for qq in range(q - 6, min(Wh, q + 7)):
            s2 = score(pp, qq)
            if s2 < best[0]:
                best = (s2, pp, qq)
    s, p, q = best

    if q - p < 2 * sky_blend + 600:
        raise SystemExit('%s: loop only %d px' % (out_path, q - p))
    # one geometry for the whole plate, so nothing is sheared: the first
    # sky_blend columns are a mix of the two ends, and the mix ramps in fast
    # across the buildings and slowly across the sky, so a cloud fades out
    # instead of stopping dead at the join while the party wall stays crisp
    tail = img[:, q - sky_blend:q]
    head = img[:, p:p + sky_blend]
    x = np.arange(sky_blend, dtype=np.float32)
    smooth = lambda t: t * t * (3.0 - 2.0 * t)
    a_wall = smooth(np.clip(x / float(blend), 0.0, 1.0))
    a_sky = smooth(np.clip(x / float(sky_blend), 0.0, 1.0))
    R = roofline(img)
    # both ends feed the mix, so the sky band has to clear the higher of the two
    # rooflines: a minaret or a crane that rises into the sky at one end would
    # otherwise be ghosted across the whole fade
    roof = np.minimum(R[p:p + sky_blend], R[q - sky_blend:q])
    # the switch between the two ramps is soft, over 20 rows and along the
    # smoothed roof line: a hard switch comes out as vertical stripes in the sky
    t = np.clip((roof[None, :] - np.arange(OUT_H)[:, None]) / 20.0 + 0.5, 0.0, 1.0)
    alpha = (t * a_sky[None, :] + (1.0 - t) * a_wall[None, :])[:, :, None]
    mix = tail * (1.0 - alpha) + head * alpha
    out = np.concatenate([mix, img[:, p + sky_blend:q - sky_blend]], axis=1)
    out = np.clip(out + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(out)
    if im.width > MAX_W:
        raise SystemExit('%s: %d px wide, over the texture cap' % (out_path, im.width))
    im.save(out_path, 'WEBP', quality=82, method=6)
    # a sky that steps a shade at the join is the one thing that shows at full
    # height, so it is measured on its own: the top 80 rows of the two ends
    sky = float(np.abs(tail[:80] - head[:80]).mean())
    roof = int(np.median(roofline(img)))
    return dict(file=os.path.basename(out_path), kerb_src=k, scale=round(scale, 4),
                start=p, end=q, score=round(s, 1), sky=round(sky, 1), roof=roof, w=im.width, h=im.height,
                kb=round(os.path.getsize(out_path) / 1024.0))


def build_pan(path, out_path):
    """the title is a slow pan, not a loop: no kerb, no dissolve"""
    src = Image.open(path).convert('RGB')
    W, H = src.size
    im = src.resize((int(round(W * OUT_H / float(H))), OUT_H), Image.LANCZOS)
    im.save(out_path, 'WEBP', quality=82, method=6)
    return dict(file=os.path.basename(out_path), kerb_src='pan', scale=round(OUT_H / float(H), 4),
                start=0, end=0, score=0, sky=0, roof=0, w=im.width, h=im.height,
                kb=round(os.path.getsize(out_path) / 1024.0))


def check(path):
    """what the finished file actually does: kerb row and the join"""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    g = np.abs(np.diff(a, axis=1)).mean(axis=(1, 2))
    k = None
    for y in range(560, 720):
        if g[y] < 2.5 and all(g[y + j] < 2.8 for j in range(0, 24)):
            k = y
            break
    lum = a.mean(axis=(1, 2))
    d = lum[1:] - lum[:-1]
    seg = d[520:660]
    kerbvis = 520 + int(np.argmin(seg))
    wrap = float(np.abs(a[:, 0] - a[:, -1]).mean())
    near = [float(np.abs(a[:, x] - a[:, x + 1]).mean()) for x in range(100, a.shape[1] - 100, 37)]
    return kerbvis, round(wrap, 1), round(float(np.median(near)), 1), round(float(np.percentile(near, 90)), 1)


if __name__ == '__main__':
    src_dir, ver, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    cities = sys.argv[4:] or sorted(os.path.basename(p).split('-')[0]
                                    for p in glob.glob(os.path.join(src_dir, '*-%s.webp' % ver)))
    for city in cities:
        src = os.path.join(src_dir, '%s-%s.webp' % (city, ver))
        dst = os.path.join(out_dir, '%s-%s.webp' % (city, ver))
        info = build_pan(src, dst) if city == 'title' else build_street(src, dst)
        k, wrap, med, p90 = check(dst)
        print('%-9s kerb_src=%-4s scale=%-6s p=%-5s q=%-5s score=%-6s sky=%-5s roof=%-4s -> %dx%d %dKB | kerb=%s wrap=%s adj=%s p90=%s'
              % (city, info['kerb_src'], info['scale'], info['start'], info['end'], info['score'],
                 info['sky'], info['roof'], info['w'], info['h'], info['kb'], k, wrap, med, p90))
