# Starfall: Swarm Protocol

[![🎮 PLAY NOW](.github/play-now.svg)](https://starfall-swarm-protocol.tenderopera16384.chatgpt.site/)

Original arcade space shooter. Current prototype: v0.3.

## Run locally

Open `dist/index.html` in a browser, or serve the static files from the repository root:

```sh
python -m http.server 8000 --directory dist
```

Then open http://localhost:8000.

## Controls

- WASD / arrows or mouse: move
- Space or mouse click: fire
- P: pause
- Esc or Hoofdmenu: return to menu and resume the current mission

Music and effects have separate toggles. The original 16-bit ambient soundtrack is included in `dist/starfall-ambience.mp3` and the embedded playback data in `dist/soundtrack-data.js`.

## Project files

- `dist/index.html`: interface and styling
- `dist/game.js`: gameplay, rendering and audio controls
- `dist/starfall-ambience.mp3`: soundtrack
- `dist/soundtrack-data.js`: embedded soundtrack for compatible playback
- `.openai/hosting.json`: existing ChatGPT Sites deployment configuration

The four original game versions are preserved as separate imported commits. The GitHub repository is a separate copy; changes here do not automatically publish to the existing hosted game.
