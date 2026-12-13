# CLAUDE.md — 2015 Chevy Colorado Z71 (`1/T2M43`) Parametric Onshape Build

## Goal
Build a modular, piece-by-piece 3D CAD model of a **2015 Chevrolet Colorado Z71 Crew Cab Short Box 4WD (`1/T2M43`)** in Onshape so individual body panels, front-end components, suspension/tire envelopes, and custom prerunner/squarebody front-clip parts can be modified or swapped independently.

## Truck identity
2015 Chevrolet Colorado **Z71, Crew Cab, Short Box (5 ft), 4WD** · order-guide model `12P43` · GM engineering model `1/T2M43` · equipment group `4Z7` · LFX 3.6L V6 · 6L50 6-speed auto · 3.42 axle (`GU6`) · G80 locker · GVWR 6,000 lb (`C5J`).

## Directory index — where to look first
**Read the Markdown in `docs/` before opening any PDF in `manuals/`.** The docs are distilled, Z71-filtered, and cite page numbers back to the manuals.

| Path | What it is | Use it for |
| :--- | :--- | :--- |
| `CLAUDE.md` | This file | Start here |
| `truck_specs.md` | *Not yet in repo* — Bob's own truck spec sheet (upload pending) | Owner-confirmed specs |
| `measurements.md` | *Not yet in repo* — Bob's physical tape measurements (upload pending) | Real-truck dims that override GM nominal |
| `colorado_2015_z71_specs.json` | Machine-readable mm dims: 28-pt hood planform (`p32`), 28-pt cab rear profile (`p31`), frame/mounts (`p42`), 5 ft box (`p36–p37`), axle/tire (`p46–p48`), Onshape Variable Studio starter | CAD variables, scripts |
| `colorado_2015_z71_specs.md` | Human-readable version + missing-measurement checklist | Quick dims lookup |
| `docs/z71_rpo_and_equipment.md` | Z71 4WD standard vs. optional equipment, RPO codes, engine/axle/GVWR/towing, wheel & tire codes, paint & trim codes, published dimensions | "Does my truck have X?", part/option fitment |
| `docs/maintenance_fuses_bulbs_fluids.md` | Fluids & capacities, GM/ACDelco part numbers, wheel torque, 7-wire trailer colors, bulb chart, underhood + IP fuse tables with amps, normal/severe schedule | Wrenching, maintenance, wiring add-ons |
| `docs/body_builder_rules_and_clearances.md` | GM frame drill/weld rules, brake/fuel/exhaust/tank clearances, grille/cooling rules, accessory power feed + ground stud, axle/frame-height data, drawing index | Mods, bumpers, hitches, wiring, anything bolted/welded to the frame |
| `drawings/` | 21 × 250 DPI PNGs of `1/T2M43` pages from the upfitter manual, named `p<printed page>_<topic>.png` (`p42` frame, `p45` VR4 hitch, `p44` spare, `p49` fuel, `p53` exhaust, `p39` cab interior…) | Visual reference, `vision-decompose`, CAD tracing |
| `manuals/` | Raw sources (see below) | Only when a doc says "verify" or you need a page not distilled |

### `manuals/` contents
- `2015_Colorado_Order_Guide.pdf` — GM order guide (June 2014), 49 pp.
- `2015-Chevrolet-Colorado.pdf` — 2015 retail brochure, 30 pp.
- `2016_LD_ColCan_081015.pdf` — GM Upfitter body builder manual, 61 pp (printed page = PDF page − 4). Same frame/cab/box/gas engines as 2015.
- `2k15colorado1stPrint.pdf.txt` — 2015 Owner's Manual, **text-only** export (no images; some tables lost their layout).
- `Canyon_Colorado_Electrical_Body_Builders_Manual_Service_Manual_2015_en_US.pdf` — GM electrical body builder/service manual, 717 pp: schematics, connectors, fuse block usage. Search with `pdftotext -layout` + `grep`.

### Searching the raw manuals
`pdftotext -layout manuals/<file>.pdf - | grep -n -i "<term>"` · render a page: `pdftoppm -f N -l N -r 150 -png manuals/<file>.pdf /tmp/page`.

## Ground-Truth Reference Files in This Repo
- `colorado_2015_z71_specs.json` — Exact millimeter dimensions, 28-point hood planform (`p32`), 28-point cab rear profile (`p31`), frame/mount coordinates (`p42`), 5 ft short box (`p36–p37`), and axle/tire specs (`p46–p48`).
- `colorado_2015_z71_specs.md` — Human-readable summary and missing physical measurement checklist.
- `drawings/` — 250 DPI PNGs extracted from GM Upfitter `2016_LD_ColCan_081015.pdf` (`1/T2M43` only; 6 ft long-box, extended cab, ZW9 and diesel pages excluded). File prefix `pNN` = printed manual page, matching the `pNN` refs in the specs files.

## Recommended MCP Servers & Skills
1. **Primary Part Studio / Assembly MCP:** `navipilot/onshape-mcp` (Jarvis Onshape MCP)
   - Use `/skill vision-decompose` before modeling from any image in `drawings/`.
   - Use `extract_drawing_dimensions` (OCR) if any small callout in `drawings/` is unclear.
   - Use `render_part_studio_views` / `render_assembly_views` / `compare_to_reference` after every major feature.
2. **Official FeatureScript MCP (optional, via Onshape App Store):** Onshape Labs FeatureScript MCP Server for custom reusable features (e.g., parametric squarebody grille slats, fender-flare loft profiles, CNC foam-slice ribs).
3. **Zero-Config Alternative:** `claude mcp add onshape -- npx -y @gpambrozio/onshape-mcp` (Note: free Onshape accounts require `public: true` when creating documents).
4. **Curved Sheet-Metal Companion (optional):** `blender-mcp` for cleaning/mirroring photogrammetry scans before importing into Onshape as reference meshes.

## Mandatory CAD Architecture Rules
1. **Units & Master Coordinate System (NEVER deviate):**
   - Units: **Millimeters (`mm`)**.
   - `X = 0`: Vehicle centerline (`+X` Passenger / Right, `-X` Driver / Left).
   - `Y = 0`: Front axle centerline (`+Y` Rearward toward bed, `-Y` Forward toward bumper).
   - `Z = 0`: GM **Normal Top of Frame** (`-36.5` datum in `drawings/`).
   - Every Part Studio MUST be modeled in this exact global coordinate frame so parts drop into the Master Assembly at the origin without brittle mates.

2. **Variable Studio First:**
   - Create a shared Variable Studio (`Colorado_Vars`) populated from `onshape_variable_studio_starter_mm` in `colorado_2015_z71_specs.json` before sketching any solid geometry.
   - Drive wheelbase (`3258.8 mm`), track width (`1586.0 mm`), tire OD/width (stock vs. planned `265/70R17`), lift height, and fender bulge width from variables.

3. **Modular Piece-by-Piece Part Studio Structure:**
   - `00_Master_Skeleton` — Master layout sketches (side profile, planform, axle planes, cab/bed/frame datums, wheel-clearance envelopes).
   - `01_Frame_Chassis` — Main rails, crossmembers, body/cab/box mounts (`p42`).
   - `02_Axles_Wheels_Tires` — Front/rear axles, hubs (`6x120`, `+33 mm` offset), and toggleable stock (`255/65R17`) vs. planned (`265/70R17`) tire clearance envelopes.
   - `03_Cab_Shell` — Crew Cab envelope driven by `p23`, `p27`, and the 28-point `p31` rear profile.
   - `04_Bed_5ft` — 5 ft Short Box (`p36`, `p37`), Z71 `1872.4 mm` outer width.
   - `05_Core_Support_Front_Hardpoints` — Radiator support, frame horn bumper mounts, and reference datum planes (mark unmeasured bolt holes as placeholder variables).
   - `06_Hood` — Driven by the 28-point `p32` planform spline + side-view Z heights.
   - `07_Fenders_L_R` — Left/Right front fenders (or mirrored from imported passenger-side photogrammetry scan) + wide-bulge prerunner variant.
   - `08_Front_Clip_Bumper_Grille` — Custom squarebody grille, quad-rectangular LED headlight buckets, and prerunner bumper.
   - `99_Master_Assembly` — Assembles all sub-parts at the global origin with interference checks enabled.

4. **Strict Verification Gate:**
   - Never guess missing bolt-hole coordinates—parameterize them as `TBD_*` variables and flag them to the user.
   - After building each Part Studio, render Front, Side, Top, and Iso views, check bounding-box dimensions against `colorado_2015_z71_specs.json`, and fix any regeneration warnings before moving to the next Part Studio.
