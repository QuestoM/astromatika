"""Write the compact mesh files that body-atlas.js reads.

A file is one raw DEFLATE stream. Inside it are a little-endian uint32 with the
length of a JSON header, the header, and then these streams for all the parts:

links   one byte per triangle. 255 starts a new patch of surface. Any other value
        is 2*edge+known, where edge counts back through the last 30 open edges and
        known says that the third corner has already been used.
far     uint16 per corner that is not simply the next new vertex: a zigzag step
        from the corner referred to before it.
points  zigzag int16 error of the parallelogram guess for x, y and z.
shade   zigzag byte error of the baked light, guessed from the shared edge.
tint    index of the part's colour.
turned  a gap and an int8 normal for the few vertices whose normal cannot be
        recovered from the rounded triangles to within three degrees.

Positions and triangles are exact. Only the order of the vertices changes.
"""
from collections import defaultdict
import json
import zlib

import numpy as np

OPEN_EDGES = 30
FRESH = 255


def zigzag(n):
    return -2*n-1 if n < 0 else 2*n


def walk(triangles, count):
    """Order the triangles so that nearly every one shares an edge with a recent one."""
    tri = [tuple(map(int, t)) for t in triangles]
    across = defaultdict(list)
    for t, (a, b, c) in enumerate(tri):
        for edge in ((a, b), (b, c), (c, a)):
            across[edge].append(t)
    place = [-1]*count
    done = [False]*len(tri)
    links, far, order, guess, edges = [], [], [], [], []
    last = first = 0

    def meet(v, parents):
        """Return whether v was already known, and note where to find it."""
        nonlocal last
        if place[v] < 0:
            place[v] = len(order)
            order.append(v)
            guess.append(parents)
            return False
        far.append(zigzag(place[v]-last))
        last = place[v]
        return True

    for _ in tri:
        choice = next(((e, t) for e, (a, b, _c) in enumerate(edges)
                       for t in across[(b, a)] if not done[t]), None)
        if choice:
            e, t = choice
            a, b, c = edges.pop(e)
            d = next(tri[t][(k+2) % 3] for k in range(3) if tri[t][k] == b and tri[t][(k+1) % 3] == a)
            links.append(2*e+meet(d, (a, b, c)))
            edges[:0] = [(a, d, b), (d, b, a)]
        else:
            while done[first]:
                first += 1
            t = first
            links.append(FRESH)
            for v in tri[t]:
                # One extra value, 0, stands for a new vertex.
                if place[v] < 0:
                    far.append(0)
                    meet(v, None)
                else:
                    meet(v, None)
                    far[-1] += 1
            a, b, c = tri[t]
            edges[:0] = [(c, a, b), (b, c, a), (a, b, c)]
        done[t] = True
        del edges[OPEN_EDGES:]
    assert len(order) == count, 'Every vertex must belong to a triangle.'
    return links, far, order, guess


def smooth_normals(points, triangles):
    a, b, c = (points[triangles[:, i]].astype(float) for i in range(3))
    face = np.cross(b-a, c-a)
    total = np.zeros(points.shape)
    for i in range(3):
        np.add.at(total, triangles[:, i], face)
    size = np.linalg.norm(total, axis=1)[:, None]
    return np.where(size > 0, total/np.maximum(size, 1e-9), [0., 0., 1.])


def pack(parts):
    """parts: (name, int16 points, unit normals, uint8 shade, tint index, tints, triangles)."""
    header = []
    streams = {key: [] for key in ('links', 'far', 'points', 'shade', 'tint', 'gap', 'normal')}
    for name, points, normals, shade, tint, tints, triangles in parts:
        links, far, order, guess = walk(triangles, len(points))
        p, s = points.astype(int).tolist(), shade.astype(int).tolist()
        errors, lights, before, glow = [], [], [0, 0, 0], 0
        for v, parents in zip(order, guess):
            if parents:
                a, b, c = parents
                want = [p[a][k]+p[b][k]-p[c][k] for k in range(3)]
                light = (s[a]+s[b]) >> 1
            else:
                want, light = before, glow
            errors.append([zigzag(p[v][k]-want[k]) for k in range(3)])
            step = (s[v]-light+128 & 255)-128
            lights.append(zigzag(step))
            before, glow = p[v], s[v]
        apart = np.einsum('ij,ij->i', smooth_normals(points, triangles), normals)
        turned, previous = [], 0
        for i, v in enumerate(order):
            if apart[v] < np.cos(np.radians(3)):
                turned.append((i-previous, np.rint(127*normals[v]).astype(int).tolist()))
                previous = i
        streams['links'].append(np.array(links, 'u1'))
        streams['far'].append(np.array(far, 'u2'))
        streams['points'].append(np.array(errors, 'u2'))
        streams['shade'].append(np.array(lights, 'u1'))
        streams['tint'].append(tint[order].astype('u1'))
        streams['gap'].append(np.array([g for g, _ in turned], 'u2'))
        streams['normal'].append(np.array([n for _, n in turned], 'i1').reshape(-1, 3))
        header.append(dict(name=name, vertices=len(points), triangles=len(triangles),
                           far=len(far), turned=len(turned), tints=tints))

    def split(values):
        """Low bytes, then high bytes. The high ones are nearly all zero."""
        flat = np.concatenate(values).T.reshape(-1).astype('<u2')
        return (flat & 255).astype('u1').tobytes()+(flat >> 8).astype('u1').tobytes()

    text = json.dumps(header, separators=(',', ':')).encode()
    body = b''.join([
        len(text).to_bytes(4, 'little'), text,
        np.concatenate(streams['links']).tobytes(), split(streams['far']), split(streams['points']),
        np.concatenate(streams['shade']).tobytes(), np.concatenate(streams['tint']).tobytes(),
        split(streams['gap']), np.concatenate(streams['normal']).T.tobytes(),
    ])
    deflate = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return deflate.compress(body)+deflate.flush()
