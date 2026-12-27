# Draws the app's own Indian motifs. Run from android-app: python native/art.py
from math import cos, sin, pi
W, G = '#fff', '#ffc53d'
def save(name, w, h, body): open(f'www/art/{name}.svg', 'w', newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>\n')
def petals(n, r0, r1, wide, fill, turn=0):  # n petals between two radii, centred on 0,0
    p = f'M0 {-r0}C{wide} {-(r0+(r1-r0)*.35):.1f} {wide} {-(r0+(r1-r0)*.8):.1f} 0 {-r1}C{-wide} {-(r0+(r1-r0)*.8):.1f} {-wide} {-(r0+(r1-r0)*.35):.1f} 0 {-r0}Z'
    return ''.join(f'<path d="{p}" fill="{fill}" transform="rotate({turn+i*360/n:.1f})"/>' for i in range(n))
dot = lambda x, y, r, f=W: f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
at = lambda x, y, s, b, rot=0: f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{b}</g>'

marigold = petals(14, 13, 24, 5, W) + petals(10, 6, 14, 4, G, 18) + dot(0, 0, 4.5)
lotus = ''.join(f'<path d="M0 14C{-w} 6 {-w} -10 0 {-h}C{w} -10 {w} 6 0 14Z" fill="{f}" transform="rotate({r} 0 14)"/>' for r, w, h, f in [(-66, 7, 14, W), (66, 7, 14, W), (-34, 8, 20, W), (34, 8, 20, W), (0, 9, 25, G)]) + f'<path d="M-24 19Q0 27 24 19" fill="none" stroke="{W}" stroke-width="2.5" stroke-linecap="round"/>'
paisley = f'<path d="M-3 25C-20 25-22 5-12-5C-4-13 6-14 7-22C7-26 3-27 0-25C4-33 16-29 16-17C16-6 19 0 17 9C15 19 8 25-3 25Z" fill="none" stroke="{W}" stroke-width="3" stroke-linejoin="round"/>' + at(0, 9, .42, petals(8, 7, 20, 6, G) + dot(0, 0, 6)) + dot(8, -10, 2.2) + dot(11, -17, 1.8)
leaf = 'M0 0C12-7 13-21 0-32C-13-21-12-7 0 0Z'
pair = f'<path d="{leaf}" fill="{W}" transform="rotate(-38 0 14) translate(0 12)"/><path d="{leaf}" fill="{W}" transform="rotate(38 0 14) translate(0 12)"/><path d="M0 12V25" stroke="{W}" stroke-width="3" stroke-linecap="round"/>' + dot(0, -14, 5, G)
small = petals(6, 2.5, 8, 2.6, W) + dot(0, 0, 1.8, G)
for name, m in dict(o=marigold, m=lotus, f=paisley, p=pair).items():
    flip = f'<g transform="scale(-1 1)">{m}</g>' if name == 'f' else m
    save(name, 112, 112, at(28, 28, .86, m) + at(84, 84, .86, flip) + at(84, 28, .8, small) + at(28, 84, .8, small))
# sari "temple" border: a row of gold steps with dots
save('border', 24, 18, f'<path d="M0 18V14H4V10H8V6H11V1H13V6H16V10H20V14H24V18Z" fill="{G}"/>' + dot(0, 5, 1.8, G) + dot(24, 5, 1.8, G))
# marigold ring worn by the selected person and the profile photo
save('ring', 120, 120, at(60, 60, 1, petals(24, 40, 59, 7, '#f2a900') + petals(24, 38, 51, 4.6, '#ffd26a', 7.5)))
# toran: the marigold and mango leaf string hung over a doorway
def bloom(x, y, r): return at(round(x, 1), round(y, 1), 1, petals(9, r*.25, r, r*.42, '#ffb21a') + dot(0, 0, round(r*.45, 1), '#ff8a1f'))
b = '<path d="M0 4H96" stroke="#ffd26a" stroke-width="3"/>'
for x, s in [(24, .92), (48, 1.12), (72, .92)]: b += f'<path d="M0 0C9 9 9 25 0 38C-9 25-9 9 0 0Z" fill="#2fa36b" transform="translate({x} 6) scale({s})"/><path d="M0 4V32" stroke="#c9f0d9" stroke-width="1.4" transform="translate({x} 6) scale({s})"/>'
for i in range(9): x = 96*i/8; b += bloom(x, 8, 6.5) if 0 < i < 8 else ''
for x in (0, 96): b += ''.join(bloom(x, 8 + 11*k, 6.5) for k in range(5)) + f'<path d="M{x} 58V68" stroke="#ffd26a" stroke-width="2"/>' + dot(x, 70, 3, '#ffd26a')
save('toran', 96, 76, b)
