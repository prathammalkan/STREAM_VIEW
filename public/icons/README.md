# MultiView Monitor — Icon Placeholder

This directory should contain PWA icon files.

Required files for full PWA support:
- `icon-192x192.png` — 192×192 PNG (Android home screen)
- `icon-512x512.png` — 512×512 PNG (Splash screen, app stores)
- `apple-touch-icon.png` — 180×180 PNG (iOS home screen)

## Generating Icons

Use any of the following approaches:

### From the SVG favicon
The `favicon.svg` in this directory can be used as a source image.

**Using Inkscape (CLI):**
```bash
inkscape favicon.svg -w 192 -h 192 -o icon-192x192.png
inkscape favicon.svg -w 512 -h 512 -o icon-512x512.png
inkscape favicon.svg -w 180 -h 180 -o apple-touch-icon.png
```

**Using ImageMagick:**
```bash
magick favicon.svg -resize 192x192 icon-192x192.png
magick favicon.svg -resize 512x512 icon-512x512.png
magick favicon.svg -resize 180x180 apple-touch-icon.png
```

**Online tools:**
- https://realfavicongenerator.net/
- https://favicon.io/

## Note
During development, the PWA manifest will reference these files.
If they don't exist, the browser will show a broken icon but the app will still work.
The build will succeed; only PWA installability/icon display is affected.
