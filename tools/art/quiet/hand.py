"""The torch, and the own hand that holds it: what the eyes behind it see. The sleeve takes the colour a player has chosen."""
from shape import *
from hands import capsule, finger, melt, lump, rings, unit, np
SKIN, NAIL, THREAD = (.67, .475, .37), (.80, .63, .55), (.62, .10, .09); KIT = {}
def xlamp(): # a long torch, its beam goes forward
    with at(0, 0, -.115, lie='z'):
        turn([(.0165, 0), (.0185, .006), (.0185, .150), (.0205, .154), (.0205, .166), (.0185, .170), (.0185, .186), (.0300, .214), (.0325, .222), (.0325, .246), (.0300, .249)], 'metal', (.15, .155, .165), 20, cap=False); disc(0, .242, 0, .030, 'plain', (1., .97, .90), 18, g=254); lathe(0, 0, [(.0300, .249), (.0290, .242)], 'metal', (.62, .64, .67), 20)
        for y in (.03, .055, .08, .105, .13): lathe(0, 0, [(.0186, y), (.0196, y + .002), (.0196, y + .010), (.0186, y + .012)], 'metal', (.21, .215, .225), 16)
    bx(0, .0185, .058, .010, .005, .022, 'plain', (.80, .20, .14), .002)
def hand(): # around the torch, the thumb on top beside its switch
    J = [[(.0345, -.004, .034), (.0300, -.031, .040), (-.004, -.0325, .042), (-.0275, -.012, .041)], [(.0355, -.007, .013), (.0300, -.0345, .018), (-.005, -.0335, .020), (-.0285, -.011, .019)], [(.0350, -.009, -.008), (.0290, -.0350, -.004), (-.005, -.0325, -.002), (-.0280, -.011, -.003)], [(.0330, -.011, -.028), (.0270, -.0340, -.026), (-.004, -.0310, -.024), (-.0262, -.013, -.025)]]
    R_ = [(.0118, .0108, .0100, .0084), (.0122, .0112, .0102, .0087), (.0118, .0108, .0099, .0083), (.0106, .0098, .0090, .0075)]; W = np.array([.044, -.006, -.088]); D = (.24, -.40, -.88)
    def f(q):
        palm = None
        for a, k in zip(J, (.0148, .0150, .0146, .0136)): e = capsule(q, W + (np.array(a[0]) - W)*.18, a[0], .0195, k); palm = e if palm is None else melt(palm, e, .010)
        palm = melt(palm, finger(q, [(.036, .006, -.062), (.0245, .0245, -.030), (.0115, .0310, .006), (.0035, .0300, .0340)], (.0190, .0142, .0114, .0090)), .010); d = melt(palm, capsule(q, W, W + unit(D)*.040, .0262, .0270), .012)
        for a, r in zip(J, R_): d = melt(d, finger(q, a, r), .0050)
        return d
    def col(p): # a little redder over the knuckles, a nail on the thumb
        q = np.array(p, float); n = np.linalg.norm((q - (.0032, .0385, .0325))/(.0062, .0060, .0080)); k = min(np.linalg.norm(q - a[0]) for a in J); r = max(0., 1 - k/.020)*.35; c = np.array(SKIN)*(1 - r) + np.array((.66, .40, .32))*r; return tuple(NAIL if n < 1 else c)
    lump(f, (-.050, -.060, -.150), (.090, .058, .066), .0021, 1250, 'plain', col); w = W + unit(D)*.022; d = unit(D); at_ = lambda s: w + d*s
    for s, c in ((.004, THREAD), (.0075, (.80, .56, .14)), (.011, THREAD)): rings([(at_(s - .0022), d, .0268, 0), (at_(s - .001), d, .0290, 0), (at_(s + .001), d, .0290, 0), (at_(s + .0022), d, .0268, 0)], 'plain', c, 20) # a red and yellow thread around the wrist
    t = O_; rings([(at_(.026), d, .0262, 0), (at_(.0265), d, .0325, 0), (at_(.032), d, .0350, 0), (at_(.052), d, .0348, .0003), (at_(.056), d, .0318, 0)], 'weave', t, 20, True) # cuff and sleeve
    rings([(at_(.055), d, .0316, 0), (at_(.066), d, .0375, .0014), (at_(.085), d, .0385, .0022), (at_(.105), d, .0400, .0018), (at_(.135), d, .0425, .0026), (at_(.170), d, .0450, .0030), (at_(.215), d, .0485, .0030), (at_(.280), d, .0530, .0034), (at_(.360), d, .0580, .0034)], 'fabric', t, 18)
def xownl(): xlamp(); hand()
KIT.update(xlamp=xlamp, xownl=xownl)
