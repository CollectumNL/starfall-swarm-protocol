# U.P.S. — Unpaid Planet Saver (ex-Starfall: Swarm Protocol)

[![🎮 PLAY NOW](.github/play-now.svg)](https://starfall-swarm-protocol.tenderopera16384.chatgpt.site/)

Original arcade space shooter — now a roguelike run. You play the galaxy's last courier in a slightly broken delivery spaceship. Current prototype: v0.6.

## Run locally

Open `dist/index.html` in a browser, or serve the static files from the repository root:

```sh
python -m http.server 8000 --directory dist
```

Then open http://localhost:8000. On this machine `serve.ps1` (PowerShell HttpListener) does the same job.

## How a run works

- One run = 10 dieptes (waves) with procedurally generated enemy formations.
- After each cleared diepte you pick 1 of 3 random upgrades (stacking mods: extra streams, fire rate, damage, piercing, orbitals, shields, magnets, …).
- Mini-boss at diepte 5, final boss (de Overwachter) at diepte 10.
- Permadeath: hull at 0 ends the run. Win = clear all 10 dieptes.
- Highscore and completed runs persist in `localStorage`.

## Controls

- WASD / arrows or mouse: move
- Space or mouse click: fire
- 1 / 2 / 3 or click: choose upgrade
- P: pause
- Esc or Hoofdmenu: return to menu and resume the current run

Music and effects have separate toggles. The soundtrack is `dist/Driven Nights 1 (Remastered).mp3`.

## Project files

- `dist/index.html`: interface and styling
- `dist/game.js`: gameplay, roguelike run logic, rendering and audio controls
- `dist/Driven Nights 1 (Remastered).mp3`: soundtrack
- `serve.ps1`: local static server (PowerShell, no dependencies)
- `.openai/hosting.json`: existing ChatGPT Sites deployment configuration

The four original game versions are preserved as separate imported commits. The GitHub repository is a separate copy; changes here do not automatically publish to the existing hosted game.
