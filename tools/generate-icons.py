#!/usr/bin/env python3
"""Génère les icônes PWA de Muscu 2027 : haltère rouge sur fond noir.
Usage : python3 tools/generate-icons.py
Produit : icons/icon-180.png, icon-192.png, icon-512.png, icon-maskable-512.png
"""
from PIL import Image, ImageDraw
import os

ROUGE = (230, 35, 45)
NOIR = (10, 10, 12)
GRIS = (60, 60, 66)

def draw_dumbbell(draw, cx, cy, scale):
    """Dessine une haltère horizontale stylisée centrée en (cx, cy)."""
    bar_h = 0.10 * scale
    draw.rounded_rectangle([cx - 0.42 * scale, cy - bar_h / 2, cx + 0.42 * scale, cy + bar_h / 2],
                           radius=bar_h / 2, fill=GRIS)
    # Plaques : (décalage x, largeur, hauteur)
    plaques = [(0.30, 0.10, 0.62), (0.19, 0.085, 0.46), (0.095, 0.07, 0.32)]
    for dx, w, h in plaques:
        for signe in (-1, 1):
            x = cx + signe * dx * scale
            draw.rounded_rectangle([x - w * scale / 2, cy - h * scale / 2,
                                    x + w * scale / 2, cy + h * scale / 2],
                                   radius=0.03 * scale, fill=ROUGE)

def make_icon(path, size, scale_ratio=0.9):
    img = Image.new("RGB", (size, size), NOIR)
    d = ImageDraw.Draw(img)
    draw_dumbbell(d, size / 2, size / 2, size * scale_ratio)
    img.save(path, "PNG")
    print("OK", path)

if __name__ == "__main__":
    base = os.path.join(os.path.dirname(__file__), "..", "icons")
    os.makedirs(base, exist_ok=True)
    make_icon(os.path.join(base, "icon-180.png"), 180)
    make_icon(os.path.join(base, "icon-192.png"), 192)
    make_icon(os.path.join(base, "icon-512.png"), 512)
    # Maskable : zone de sécurité plus large, haltère plus petite
    make_icon(os.path.join(base, "icon-maskable-512.png"), 512, scale_ratio=0.62)
