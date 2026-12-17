# Layers – outfit builder

A small web app for building outfits from photos of your own clothes, with stackable
shirts and outerwear. It installs on an iPhone from Safari (Share → Add to Home Screen),
works offline, and keeps everything on the device.

## What it does

- **Closet** – add photos (camera or library, several at once), then tag each piece with
  category, colors, seasons, warmth, formality and free-form tags. Search and filter.
- **Build** – a body-shaped layout: hat, glasses, a stack of shirts + outerwear layers,
  pants, socks, shoes. Reorder layers, tap a layer to peek at it, or switch to Spread.
- **Shuffle** – fills unlocked slots at random, using season/formality settings;
  lighter layers go underneath heavier ones. Lock any slot to keep it.
- **Outfits** – save, rename, duplicate and delete named outfits.
- **Backup** – export the whole closet (photos included) as one `.json` file and import
  it on another device (merge or replace).

## Running it

It is plain HTML/CSS/JavaScript with no build step. Serve the folder over HTTP, e.g.

```
python3 -m http.server 8765
```

and open http://localhost:8765. To use it on an iPhone it needs an HTTPS address, such as
GitHub Pages.

## Updating

`sw.js` caches the app for offline use. When you change files, bump `VERSION` in `sw.js`
(and add any new file to `ASSETS`). Installed copies pick up the update the next time
they are opened with a connection, and show it on the launch after that.

## Data

Items and outfits are stored in the browser's IndexedDB on each device. Nothing is sent
anywhere. Export a backup now and then; deleting the Home Screen app deletes its data.
