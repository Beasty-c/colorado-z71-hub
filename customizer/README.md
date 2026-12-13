# Colorado Z71 Studio: 3D truck customizer and panel sculptor

A local web app for planning mods on a **2015 Chevrolet Colorado Z71 Crew Cab Short Box 4WD (`1/T2M43`)**.
It covers lift, tyres, panel sculpting, paint and wraps, add-ons and export. 1 scene unit = 1 m, calibrated so the
model's wheel centres sit at the GM wheelbase of **3,258.8 mm**.

## Run it on a Mac

1. Install Node 20 or newer (`brew install node`, or download it from nodejs.org).
2. Clone the repo, switch to the branch, and start the app:
   ```bash
   git clone https://github.com/Beasty-c/colorado-z71-hub.git
   cd colorado-z71-hub
   git checkout claude/project-thread-lzc34z
   cd customizer
   npm install
   npm run dev
   ```
3. Open **http://localhost:5173**. The 28 MB truck model loads in a few seconds.

To build a static copy instead, run `npm run build && npm run preview`.

## What's in it

| Area | Where | Notes |
| :--- | :--- | :--- |
| Model loading | auto, drag-drop, top-bar menu | Loads `public/models/colorado_2015_z71.glb`. Drop any `.glb`, or a `.gltf` with its `.bin` and textures. If the model fails, a procedural GM-dimension truck loads instead. |
| Part Mapper | left drawer | Meshes are auto-tagged into 31 slots by **position**, because the Sketchfab names are generic. Use "Pick meshes" (shift-click to multi-select, ↑ selects the parent group) to reassign. Large one-piece skins are split per triangle at load. Saved per model in localStorage, with JSON import/export. |
| Pull off / explode | `Pull off` mode, Removed tray | Click a panel to remove it, restore it from the tray, or use the explode slider. |
| Sculpt | `Sculpt` mode, Sculpt tab | Fender bulge, front/rear arch radius and raise, hood cowl, bumper chop, plus an FFD lattice (3×3×3, 4×3×3 or 5×3×4) with a drag gizmo. The L/R symmetry lock mirrors across X=0. Coupled seams apply the same field to neighbouring panels so gaps stay closed. The OEM ghost overlay shows max delta in in/mm. |
| Paint | Paint tab | Gloss, Satin, Matte, Metallic flake, Bedliner, Brushed aluminium, Chrome, Primer/fiberglass, per body or per panel. Trim and beltline blackout. Wrap studio: PNG/SVG upload or presets (stripes, two-tone, hockey stick, topo), with side/top/front/triplanar/UV projection, scale, offset, rotation and tile or decal. |
| Stance | Stance tab | Front lift 0–6″, rear 0–4″. Tyre presets 255/65R17 (stock), 265/70R17, 285/70R17, 33×12.50R17, 35×12.50R17, or custom. Wheel diameter, width and ET (backspacing and track readout), 4 wheel styles, steering ±38°, compression/droop, and a rub checker that marks red zones and shows clearance. |
| Add-ons | Add-ons tab | Tri-fold, roll-up and retractable tonneaus, camper shell, prerunner tube bumper, plate bumper, skid plate, rock sliders or steps, pocket or smooth flares, hood scoop, roof rack, squarebody grille with quad LEDs, roof and bumper light bars. |
| Look | top bar | Overcast, Harsh sun, Zebra (surface-flow check), and Night (headlights, DRL, fogs, light bars). Camera bookmarks (Front, Side, Rear, Top, ¾) in perspective or ortho. Mod, Stock or Split compare. |
| Inspect | Inspect tab + HUD | Live spec summary: ground clearance, height, track, approach angle, tyre size, speedo error, revs/mile, rub clearance. |
| Export | Export tab | Named presets plus 4 starter builds, build JSON, viewport PNG, and the full truck or selected panel as `.glb` or `.stl`, in **mm** (or m), with a CAD Z-up or glTF Y-up frame. |

Keys: `1–4` switch modes, `c` toggles Stock view, `g` toggles the ghost, `Esc` deselects, `Delete` pulls off the selected panel.

## Coordinate frames

- **In the app:** X = passenger side, Y = up (0 = ground), Z = rearward (0 = front axle centreline).
- **"CAD Z-up" export:** X = passenger side, **Y = forward**, Z = up, with the origin on the ground under the front-axle centreline. This frame is right-handed, so the truck is not mirrored.
- ⚠️ The repo's `CLAUDE.md` asks for X = passenger, **Y = rearward**, Z = up. That combination is **left-handed**. Onshape is right-handed, so building in it literally would mirror the truck. To get Y rearward, flip X so that +X is the driver side, or keep Y forward as this exporter does.

## Approximations (read before trusting a number)

- **The mesh is a Sketchfab model, not OEM CAD.** At the GM wheelbase scale (30.03 mm per model unit), the model tyre measures ~853 mm (GM stock 763 mm), track ~1628 mm (GM 1586), and height ~2.02 m (GM 1.793 m), about 12% tall. The HUD numbers come from GM published data plus your changes. They are **not** measured from the mesh. "Model tyre = stock" (Stance tab) rescales the rendered tyres so they look right.
- **Rub check** is analytic. Each front tyre is a rounded cylinder, tested against body vertices and triangle centres, and parts that already overlap at stock (hubs, liners) are ignored. It is a planning aid, not a substitute for cycling the suspension.
- **Lift** raises and pitches the body about the front axle. Frame, axles and liners move with the body, and the suspension is not geometrically modelled.
- **Panel seams** come from position-based splitting, so the edges follow station lines and look ragged up close. Fix any mis-tagged mesh in the Part Mapper.
- **Sculpt** deforms render meshes only. Use exported STL/GLB as a visual reference in Onshape, not as surfacing.
- **Add-ons and the squarebody front** are procedural concept shapes sized from the model's anchors, not real part CAD.
- **Wraps:** side projection is physically mirrored, so the same graphic lands in the same place on both sides. Uploaded text will read backwards on the driver side unless you upload a mirrored copy.

## Model pipeline

The raw Sketchfab GLB (SketchUp → Collada) uses node matrices with shear. Three.js and gltf-transform both drop the shear, which scatters parts, so the transforms are baked first:

```bash
npx tsx scripts/bake-model.ts  raw.glb  baked.glb          # bake world matrices (incl. shear) into vertices
npx tsx scripts/optimize-model.ts baked.glb public/models/colorado_2015_z71.glb dedup,prune
npm run inspect-model                                       # stats + calibration + writes colorado_2015_z71.seed.json
```

The seed file holds the default part map. The app uses it when the model signature matches, and otherwise auto-tags at load.

## Credit

Truck model: **"Chevy Colorado Z71 4x4 2015" by David_Holiday**, from
[Sketchfab](https://sketchfab.com/3d-models/chevy-colorado-z71-4x4-2015-3b1f1f7c18b64be69f46a75f9a152da5), licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and modified as described in
[`public/models/MODEL_LICENSE.md`](public/models/MODEL_LICENSE.md). The credit also shows in the app's viewport.

Stack: Vite, React 19, TypeScript, Tailwind 4, three.js, @react-three/fiber, drei, zustand.
