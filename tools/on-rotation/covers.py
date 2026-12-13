# Five sleeves for ON ROTATION: one series, Studio Veritas colours, IBM Plex Mono.
import cairocffi as cairo, math, random, sys, os
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
S = 1200
BLUE = (0x56 / 255, 0x83 / 255, 0xDD / 255)
NAVY = (0x0f / 255, 0x0f / 255, 0x3d / 255)
PAPER = (0.95, 0.94, 0.91)
INK = (0.03, 0.03, 0.04)


def grain(ctx, seed, amt=0.07, n=60000):
    r = random.Random(seed)
    for _ in range(n):
        a = r.random() * amt
        ctx.set_source_rgba(1, 1, 1, a) if r.random() < .5 else ctx.set_source_rgba(0, 0, 0, a)
        ctx.rectangle(r.random() * S, r.random() * S, 1.6, 1.6); ctx.fill()


def type_(ctx, n, title, fg):
    ctx.set_source_rgb(*fg)
    ctx.select_font_face('IBM Plex Mono SemiBold', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(30); ctx.move_to(64, 100); ctx.show_text(f'{n:02d}')
    ctx.set_font_size(46); ctx.move_to(64, S - 92); ctx.show_text(title.upper())
    ctx.select_font_face('IBM Plex Mono', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(20)
    t = 'STUDIO VERITAS · ON ROTATION'
    w = ctx.text_extents(t)[4]
    ctx.move_to(S - 64 - w, 100); ctx.show_text(t)


def first_light(ctx):  # dawn: navy sky lifting to blue, a rising arc of light on the horizon line
    g = cairo.LinearGradient(0, 0, 0, S)
    g.add_color_stop_rgb(0, *NAVY); g.add_color_stop_rgb(0.62, *BLUE); g.add_color_stop_rgb(0.63, *INK); g.add_color_stop_rgb(1, *INK)
    ctx.set_source(g); ctx.paint()
    for i in range(14):
        r = 120 + i * 34
        ctx.arc(S / 2, S * 0.63, r, math.pi, 2 * math.pi)
        ctx.set_source_rgba(1, 0.96, 0.86, 0.5 * (1 - i / 14) ** 2); ctx.set_line_width(3); ctx.stroke()
    ctx.arc(S / 2, S * 0.63, 110, math.pi, 2 * math.pi); ctx.close_path()
    ctx.set_source_rgb(1, 0.95, 0.82); ctx.fill()
    return PAPER


def signal(ctx):  # a pulse emerging from noise: horizontal scan lines, one clear wave across them
    ctx.set_source_rgb(*INK); ctx.paint()
    r = random.Random(2)
    for y in range(180, S - 180, 9):
        x = 0
        while x < S:
            w = r.randint(4, 40)
            ctx.set_source_rgba(1, 1, 1, r.random() * 0.18)
            ctx.rectangle(x, y, w, 3); ctx.fill(); x += w + r.randint(2, 24)
    ctx.set_line_width(7); ctx.set_source_rgb(*BLUE)
    for i in range(0, S + 1, 4):
        x = i; d = (x - S / 2) / (S / 2)
        y = S / 2 - math.sin(x / S * math.pi * 6) * 150 * math.exp(-4 * d * d)
        ctx.line_to(x, y) if i else ctx.move_to(x, y)
    ctx.stroke()
    return PAPER


def long_way(ctx):  # one unbroken line wandering across warm paper towards a point
    ctx.set_source_rgb(*PAPER); ctx.paint()
    r = random.Random(7)
    x, y, a = 140, S * 0.78, -0.6
    ctx.move_to(x, y)
    for k in range(900):
        a += r.uniform(-0.12, 0.12) + 0.004 * math.sin(k / 40)
        tx, ty = S * 0.78, S * 0.26
        a += 0.02 * math.atan2(math.sin(math.atan2(ty - y, tx - x) - a), math.cos(math.atan2(ty - y, tx - x) - a))
        nx, ny = x + math.cos(a) * 4.2, y + math.sin(a) * 4.2
        if not (140 < nx < S - 140 and 190 < ny < S - 190):  # turn away from the edges, never run along them
            a += 0.35; continue
        x, y = nx, ny
        ctx.line_to(x, y)
    ctx.set_source_rgb(*INK); ctx.set_line_width(5); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke()
    ctx.arc(x, y, 18, 0, 2 * math.pi); ctx.set_source_rgb(*BLUE); ctx.fill()
    return INK


def truth_serum(ctx):  # bold triangle built from stacked bars, the Veritas mark abstracted
    ctx.set_source_rgb(*BLUE); ctx.paint()
    top, base, h = S * 0.2, S * 0.8, S * 0.6
    bars = 22
    for i in range(bars):
        y0 = top + h * i / bars
        half = (h * (i + 0.5) / bars) / math.sqrt(3) * 1.15
        ctx.rectangle(S / 2 - half, y0, half * 2, h / bars * 0.62)
        ctx.set_source_rgb(*INK); ctx.fill()
    ctx.arc(S / 2, top + h * 0.66, 46, 0, 2 * math.pi); ctx.set_source_rgb(*BLUE); ctx.fill()
    return INK


def quiet_hours(ctx):  # late: deep navy, a single small light, a few stars
    g = cairo.RadialGradient(S * 0.68, S * 0.34, 10, S * 0.68, S * 0.34, S * 0.9)
    g.add_color_stop_rgb(0, 0.12, 0.13, 0.32); g.add_color_stop_rgb(1, 0.02, 0.02, 0.06)
    ctx.set_source(g); ctx.paint()
    r = random.Random(5)
    for _ in range(140):
        ctx.arc(r.random() * S, r.random() * S * 0.8, r.random() * 1.8 + 0.4, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, r.random() * 0.7); ctx.fill()
    for i in range(10, 0, -1):
        ctx.arc(S * 0.68, S * 0.34, 26 + i * 9, 0, 2 * math.pi); ctx.set_source_rgba(1, 0.95, 0.85, 0.025); ctx.fill()
    ctx.arc(S * 0.68, S * 0.34, 26, 0, 2 * math.pi); ctx.set_source_rgb(1, 0.96, 0.88); ctx.fill()
    return PAPER


for n, (title, fn) in enumerate([('First Light', first_light), ('Signal', signal), ('The Long Way', long_way), ('Truth Serum', truth_serum), ('Quiet Hours', quiet_hours)], 1):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, S, S); ctx = cairo.Context(surf)
    fg = fn(ctx); grain(ctx, n); type_(ctx, n, title, fg)
    surf.write_to_png(f'{OUT}/track-{n:02d}.png')
print('covers ok')
