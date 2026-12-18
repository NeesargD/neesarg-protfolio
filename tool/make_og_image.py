"""Generates web/og-image.png — the 1200x630 social-share preview card.

Racing-red theme to match the favicon. Rendered at 2x and downscaled so the
text and rounded corners stay crisp. Re-run this if the name or title changes:
    python3 tool/make_og_image.py
"""
from PIL import Image, ImageDraw, ImageFont

S = 2  # supersample factor
W, H = 1200 * S, 630 * S

BG = (18, 19, 22)        # near-black charcoal
PANEL = (24, 25, 29)     # subtle inner panel
RED = (217, 19, 43)      # racing red (#D9132B)
WHITE = (245, 246, 248)
GREY = (150, 152, 158)

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_M = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"


def f(path, size):
    return ImageFont.truetype(path, size * S)


img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

# Top racing stripe accent.
d.rectangle([0, 0, W, 10 * S], fill=RED)

# Red monogram tile with white "ND".
tile = 150 * S
tx, ty = 90 * S, 120 * S
d.rounded_rectangle([tx, ty, tx + tile, ty + tile], radius=28 * S, fill=RED)
nd_font = f(FONT_B, 72)
box = d.textbbox((0, 0), "ND", font=nd_font)
d.text(
    (tx + (tile - (box[2] - box[0])) / 2 - box[0],
     ty + (tile - (box[3] - box[1])) / 2 - box[1]),
    "ND", font=nd_font, fill=WHITE,
)

# Name + title block.
left = 90 * S
d.text((left, 320 * S), "Neesarg Darji", font=f(FONT_B, 82), fill=WHITE)
d.text((left, 430 * S), "Senior Flutter Developer", font=f(FONT, 44), fill=RED)
d.text(
    (left, 505 * S),
    "5+ years  ·  Production iOS & Android  ·  Healthcare & E-commerce",
    font=f(FONT, 26), fill=GREY,
)

# URL tag, top-right.
url = "neesarg-darji.netlify.app"
uf = f(FONT_M, 26)
ub = d.textbbox((0, 0), url, font=uf)
d.text((W - (ub[2] - ub[0]) - 90 * S, 150 * S), url, font=uf, fill=GREY)

img = img.resize((1200, 630), Image.LANCZOS)
img.save("web/og-image.png", optimize=True)
print("wrote web/og-image.png")
