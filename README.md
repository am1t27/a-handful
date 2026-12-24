# A handful

**Live: [a-handful.vercel.app](https://a-handful.vercel.app/)**

![The gallery: five bands, one verb each](previews/gallery/desktop-1440-rest.jpg)

Five interactive websites, one for each finger. Each site asks for one gesture, and every motion on it comes from the physics of its subject.

| Verb | Site | What it is |
|---|---|---|
| Shelter | [Averse](https://a-handful.vercel.app/averse/) in `sites/averse` | An umbrella maker's street, seen from straight above in the rain |
| Strike | [Hum & Tierce](https://a-handful.vercel.app/hum-and-tierce/) in `sites/hum-and-tierce` | Draw a bell, cast it, ring what you drew |
| Blow | [Beaufort](https://a-handful.vercel.app/beaufort/) in `sites/beaufort` | The wind scale, set in type that has to survive it |
| Hold | [Still Standing](https://a-handful.vercel.app/still-standing/) in `sites/still-standing` | A pop-up book of lost buildings that stand while you hold the page |
| Feed | [Oatway](https://a-handful.vercel.app/oatway/) in `sites/oatway` | A railway planned by slime mould |

## Run it

```bash
npm install
```

```bash
npm run build
```

```bash
npm run preview
```

Then open http://localhost:4170. The gallery is at the root and each site is at its own path (`/averse/`, `/hum-and-tierce/`, `/beaufort/`, `/still-standing/`, `/oatway/`).

For live reload, `npm run dev` starts the gallery on 5170 and the sites on 5171 upwards. `npm run dev -- oatway` starts one.

Needs Node 22 or newer. Nothing is fetched from the network at runtime.

## Deploy

The live site is on Vercel, and every push to `main` updates it. The settings are in `vercel.json`.

`npm run build` writes a plain static folder, `dist/`. Upload it to any static host. All paths are relative, so it also works in a subfolder. Serve it over HTTPS: the microphone on Beaufort needs a secure origin (localhost counts as one).

To ship one site alone, copy its folder out, run `npm install` and `npm run build` in it, and upload its `dist/`. No site imports anything from outside its own folder.

## Layout

- `gallery/`: the index
- `sites/<slug>/`: one self-contained app each, with its own README, and `blender/` where custom 3D was made
- `tools/`: build, preview server, screenshots, clip recorder, house-rule checker (`npm run check`)
- `docs/`: concepts, per-site specs, conventions, verification, reviews
- `research/`: references, facts with sources, technique notes
- `previews/`: screenshots and recordings
- `ATTRIBUTION.md`: every third-party asset and licence

## Rebuild the Blender assets

The scripts use Blender as a Python module, no app needed:

```bash
uv venv --python 3.13 .venv-blender && VIRTUAL_ENV=$PWD/.venv-blender uv pip install bpy==5.2.6 pillow
```

Then run any script in `sites/*/blender/` with `.venv-blender/bin/python`. The `.blend` files next to them open in Blender 5.2.
