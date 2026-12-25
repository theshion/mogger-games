"""A human figure for Blender: the CC0 base mesh of MakeHuman, skinned with numpy.
MH points to a folder with base.obj, default.mhskel, default_weights.mhw and the two *-young.target files
(raw.githubusercontent.com/makehumancommunity/makehuman, makehuman/data, CC0)."""
import json, math, os
import numpy as np
MH = os.environ.get('MH', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../mh')) + '/'
ax = lambda a: np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1) * .1  # to metres, z up, looking along -y

def rot(axis, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y, z = axis
    return np.array([[c + x*x*(1-c), x*y*(1-c) - z*s, x*z*(1-c) + y*s], [y*x*(1-c) + z*s, c + y*y*(1-c), y*z*(1-c) - x*s], [z*x*(1-c) - y*s, z*y*(1-c) + x*s, c + z*z*(1-c)]])
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)

class Human:
    def __init__(self, who='male', slim=1.0):
        v, self.groups, cur = [], {}, None
        for l in open(MH + 'base.obj'):
            p = l.split()
            if not p: continue
            if p[0] == 'v': v.append([float(q) for q in p[1:4]])
            elif p[0] == 'g': cur = p[1]
            elif p[0] == 'f': self.groups.setdefault(cur, []).append([int(q.split('/')[0]) - 1 for q in p[1:]])
        v = np.array(v)
        for l in open(MH + f'caucasian-{who}-young.target'):
            if l[0] != '#' and l.strip(): i, *d = l.split(); v[int(i)] += [float(q) for q in d]
        self.v = ax(v); sk = json.load(open(MH + 'default.mhskel')); w = json.load(open(MH + 'default_weights.mhw'))['weights']
        J = {k: self.v[i].mean(0) for k, i in sk['joints'].items()}
        self.parent = {b: d['parent'] for b, d in sk['bones'].items()}; self.head = {b: J[d['head']] for b, d in sk['bones'].items()}; self.tail = {b: J[d['tail']] for b, d in sk['bones'].items()}
        self.order = []; todo = list(self.parent)
        while todo: b = todo.pop(0); (self.order.append(b) if not self.parent[b] or self.parent[b] in self.order else todo.append(b))
        self.w = np.zeros((len(v), len(self.order)), np.float32)
        for i, b in enumerate(self.order):
            for vi, q in w.get(b, []): self.w[vi, i] = q
        s = self.w.sum(1, keepdims=True); self.none = s[:, 0] < .01; self.w /= np.maximum(s, 1e-6)
        self.w[self.none, self.order.index('root')] = 1
        lo = np.array([0, 0, self.v[self.ids('body')][:, 2].min()]); self.v -= lo
        for t in (self.head, self.tail):
            for b in t: t[b] = t[b] - lo
    def ids(self, g): return np.array(sorted({i for f in self.groups[g] for i in f}))
    def bone_of(self, *names): return self.w[:, [i for i, b in enumerate(self.order) if any(b.startswith(n) for n in names)]].sum(1)
    def pose(self, turn={}, move=(0, 0, 0), v=None, w=None):
        """turn: bone -> list of (axis, degrees) about its joint, in the space of the standing figure."""
        M = {}
        for b in self.order:
            R = np.eye(3)
            for a, d in turn.get(b, []): R = rot(a, d) @ R
            T = np.eye(4); T[:3, :3] = R; T[:3, 3] = self.head[b] - R @ self.head[b]
            M[b] = (M[self.parent[b]] if self.parent[b] else np.eye(4)) @ T
        A = np.stack([M[b] for b in self.order]); v = self.v if v is None else v; w = self.w if w is None else w
        B = np.einsum('vb,bij->vij', w, A); out = np.einsum('vij,vj->vi', B[:, :3, :3], v) + B[:, :3, 3]
        self.M = M; return out + np.array(move)
    def follow(self, b, p):
        return (self.M[b][:3, :3] @ np.asarray(p, float).T).T + self.M[b][:3, 3]
