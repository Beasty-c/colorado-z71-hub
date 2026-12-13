# 2015 Chevy Colorado Z71 (`1/T2M43`) — CAD Reference Spec Sheet

**Configuration:** 2015 Chevrolet Colorado Z71 Crew Cab, Short Box (5 ft), 4WD (`T2M43`)  
**Platform:** GMT31XX (2nd Gen, 2015–2022)  
**Primary Source:** GM Upfitter 2016 Colorado/Canyon Body Builders Manual (`2016_LD_ColCan_081015.pdf`, revised 08/10/2015). 2015 and 2016 share identical frame, cab, bed, front-end sheet metal, and gas engines (`2.5L LCV`, `3.6L LFX`).  
**Companion Wiring Reference:** [2015 Colorado/Canyon Electrical Body Builder Manual (715 pp.)](https://www.gmupfitter.com/wp-content/uploads/2021/05/Canyon_Colorado_Electrical_Body_Builders_Manual_Service_Manual_2015_en_US.pdf)

> **Manual Caveat:** Ignore text Sections 0–13 (pp. 1–13), which contain legacy `2004 GMT355` first-gen boilerplate, and ignore `LWN` diesel pages (pp. 50, 52, 56–57). Use **pages 14–55** and the extracted PNGs in `drawings/`.

---

## 1. Master Coordinate System & GM Datums

- **GM Drawing Datums:** Vehicle Centerline = `0.0`, Front Axle = `-363` (`-363.0` / `-363.3`), Normal Top of Frame = `-36.5`, Pickup Box Floor Ribs = `248.3`.
- **Recommended Onshape Master Origin (mm):**
  - `X = 0`: Vehicle centerline (`+X` Passenger / Right, `-X` Driver / Left)
  - `Y = 0`: Front axle centerline (`+Y` Rearward, `-Y` Forward)
  - `Z = 0`: Normal Top of Frame (`-36.5` datum in GM drawings; Ground is roughly `Z = -539` to `-749` depending on station—use `p48` `HE = 749.0 mm` at rear axle for ground reference)

---

## 2. Overall Envelope (`1/T2M43` — pp. 14, 19, 23, 27, 33)

| Parameter | Metric (mm) | Imperial (in) | Source Page |
| :--- | ---: | ---: | :--- |
| Wheelbase (Spec / Model Chart) | 3,258.8 | 128.30 | p. 14, p. 19 |
| Wheelbase (Frame Drawing) | 3,237.1 | 127.44 | p. 42 |
| Cab-to-Axle (SWB Crew Cab) | 608.0 | 23.94 | p. 14 |
| Front Overhang (Chevy Front End) | 959.8 | 37.79 | p. 33 |
| Front Axle to Rear Bumper | 4,443.1 | 174.92 | p. 23 |
| Overall Length (Computed) | 5,402.9 | 212.71 | p. 23 + p. 33 |
| Front Axle to Tailgate Down | 4,889.1 | 192.48 | p. 23 |
| Overall Body Width (Max) | 1,874.5 | 73.80 | p. 23 |
| Overall Cab Width | 1,885.0 | 74.21 | p. 27 |
| Overall Width w/ Mirrors | 2,110.8 | 83.10 | p. 23 |
| Roof Height above Normal Top of Frame | 1,491.5 | 58.72 | p. 23 |
| Bed Top Height above Normal Top of Frame | 824.8 | 32.47 | p. 23 |
| Open Hood Max Height above Frame | 1,745.3 | 68.71 | p. 23 |
| Front Axle to Back of Cab | 2,664.7 | 104.91 | p. 23 |
| Cab-to-Bed Gap | 43.8 | 1.72 | p. 23 |
| Stock Approach / Departure Angle (Z71) | 17.4° / 22.1° | — | GM/Edmunds |

---

## 3. Front-End Sheet Metal & Hood (`p. 32`, `p. 33`)

- **Chevrolet Front End (`p. 33`):**
  - Front overhang from front axle: **959.8 mm** (`37.79"`)
  - Front wheel opening length: **894.4 mm** (`35.21"`), extending **473.0 mm** forward and **421.4 mm** rearward of front axle centerline
  - Front wheel opening top height above Normal Top of Frame: **439.0 mm** (`17.28"`)
  - Factory airdam bottom below Normal Top of Frame: **213.7 mm** (`8.41"`)
  - Grille setback from front bumper face: **33.6 mm** (`1.32"`)
- **Hood Profile (`p. 32`):**
  - Front axle to hood leading edge: **878.9 mm** (`34.60"`)
  - Hood rear height above Normal Top of Frame: **816.1 mm** (`32.13"`)
  - Hood front height above Normal Top of Frame: **620.9 mm** (`24.44"`) / lower lip **594.7 mm** (`23.41"`)
  - **28 exact driver-side planform coordinates** (`PT #1` through `PT #28`, symmetric about centerline) are stored in `colorado_2015_z71_specs.json` under `hood_profile_p32_mm.driver_side_planform_points_mm`.

---

## 4. Crew Cab (`p. 27`, `p. 29`, `p. 31`) & 5 ft Short Box (`p. 36`, `p. 37`)

- **Cab Rear Profile (`p. 31`):** 28 exact `Y/Z` cross-section points (`PT #1` at `Y=-860.39, Z=631.92` to `PT #28` at `Y=0.00, Z=1238.60`) are in `colorado_2015_z71_specs.json` under `cab_crew_43_rear_profile_p31_mm`.
- **Door Swings from Centerline (`p. 29`):** Front door `1,831.6 mm` normal (`1,907.9 mm` overtravel); Rear door `1,615.0 mm` normal (`1,637.9 mm` overtravel).
- **5 ft Short Box (`p. 36`, `p. 37`):**
  - Exterior overall width (Z71/Z59): **1,872.4 mm** (`73.72"`) | Base: **1,748.6 mm** (`68.84"`)
  - Box length (top / interior top / interior floor): **1,712.4 mm** / **1,705.9 mm** / **1,591.1 mm**
  - Box length w/ tailgate down: **2,198.5 mm** (`86.55"`)
  - Interior widths: Top front **1,408.3 mm**, Floor front **1,119.7 mm**, Between wheelhouses **1,249.3 mm** (floor) / **1,408.0 mm** (top), Rear opening **1,410.3 mm**
  - Interior depth to floor ribs: **508.2 mm** (front) / **532.6 mm** (rear)
  - Floor ribs above Normal Top of Frame: **284.8 mm** (`248.3 - (-36.5)`)
  - Front of box to rear axle centerline: **586.4 mm** (outside) / **542.9 mm** (inside front panel)

---

## 5. Frame, Crossmembers & Mounts (`p. 42`)

- **Front of frame forward of front axle:** **745.7 mm** (`29.36"`)
- **Rear of frame behind rear axle:** **987.3 mm** (`38.87"`)
- **Cab Mount Longitudinal Stations (relative to Front Axle `Y=0`):**
  - Front Body Mount: `-584.7 mm` (half-width `454.0 mm`)
  - A-Pillar Cab Mount: `+549.8 mm` (half-width `628.0 mm`)
  - B-Pillar Cab Mount: `+1,563.3 mm` (half-width `632.5 mm`)
  - C-Pillar Cab Mount: `+2,471.3 mm` (half-width `624.5 mm`)
- **Body / Pickup Box Mounts (`1/T2M43` Table, rearward of Front Axle):**
  - `A = 628.0 mm`, `B = 1,418.3 mm`, `C = 2,097.3 mm`, `D = 2,908.8 mm`
  - Half-widths: Front PUBX `595.0 mm`, Mid PUBX `475.0 mm`, Rear PUBX `610.0 mm`, Rear outer bracket `660.8 mm`
- **Rear Frame Width (outside-to-outside at rear axle):** **1,120.0 mm** (`44.09"`, half-width `560.0 mm`)
- **Frame Rail Height (`p. 48`):** **114.8 mm** (`4.52"`) | Rear kickup above Normal Top of Frame: **209.8 mm** (`8.26"`)

---

## 6. Axles, Wheels & Tire Envelopes (`p. 46`, `p. 47`, `p. 48`)

- **Hub / Bolt Pattern:** `6×120.00 mm`, `M14×1.5` lugs, `66.9 mm` hub bore
- **Track Width (Front & Rear):** **1,586.0 mm** (`62.44"`)
- **Factory Z71 Wheel:** `17×8.0"`, **`+33.0 mm` offset**
- **Factory Tire (`255/65R17`, `QHR/QHE`):**
  - Max tire width: **254.8 mm**
  - Front SLR / Ground Clearance: **361.7 mm** / **219.7 mm**
  - Rear SLR / Axle Clearance (`Dim G`): **369.7 mm** / **381.6 mm**
  - Rear outer tire-to-tire (`Dim A`): **1,840.8 mm** | Inner tire-to-tire (`Dim B`): **1,331.2 mm**
  - Rear tire-to-frame clearance (`Dim C`): **81.0 mm**
  - Rear Top-of-Frame Height (`HE`): **749.0 mm**

---

## 7. What Still Needs Physical Measurement / Scans (Not in GM Upfitter PDF)

Capture these directly from your truck (or a collision frame dimension sheet like Mitchell/Chief) before finalizing bolt-on front-end parts:

- [ ] **Right-front fender 3D scan (`PanelScanner`)** — mirror across `X=0` in Blender/Onshape to reconstruct the factory left-front fender envelope and bolt-flange positions.
- [ ] **Radiator core support (`GM 84023465`):** outer width/height, upper tie-bar height above frame datum, and mounting bolt coordinates.
- [ ] **Front frame horn / bumper bracket face:** bolt-hole pattern, spacing, and exact distance forward of front axle (`~745.7 mm` nominal frame tip).
- [ ] **Headlight bucket & grille mounting tabs:** X/Y/Z offsets relative to core support and fender edge.
- [ ] **Hood hinge & latch locations:** hinge pivot coordinates and striker pin centerline/height.
- [ ] **Front suspension travel envelope:** full-lock turn + full-jounce clearance arc for your planned `265/70R17` tires + `2"`–`3"` lift.
