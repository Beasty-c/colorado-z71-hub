# Colorado `1/T2M43` (Crew Cab SWB) — Body Builder Rules, Clearances & Mount Points

**Source:** `manuals/2016_LD_ColCan_081015.pdf` — GM Upfitter *2016 Colorado/Canyon 1/T P.U. and Chassis-Cab* Body Builders Manual (revised 08/10/2015, 61 PDF pages). Page refs below are the **printed page numbers** (PDF page = printed + 4).
**Applies to 2015:** same frame, cab, box, sheet metal and gas engines (LFX/LCV). Ignore diesel `LWN` pages (2016+ only).

> ⚠️ **Caveat on Sections 0–13 (pp. 1–13):** the page footers still read "2004 GMT355 – Colorado/Canyon" (1st-gen boilerplate). Treat the rules as **generic GM upfit guidance**, not GMT31XX-specific engineering values. Some items likely don't apply to this truck (accelerator cable vs. electronic throttle; fan clutch vs. the electric cooling fan on fuse F43; hydroboost vs. the vacuum booster/pump on fuse F45). The fuel-return-line statement is unverified for the LFX ❓. Hard numbers are quoted exactly as printed.

---

## 1. Frame rules (Section 2, pp. 3–4)

| Rule | Value |
| :--- | :--- |
| Drill in frame **flanges** | **Never.** No holes or notching in top or bottom flanges. |
| Where to drill | Vertical side-rail **web** only |
| Max hole diameter | **20 mm (0.75 in)** |
| Edge of hole to inside of upper/lower flange | **≥ 37 mm (1.50 in)** (low-carbon steel, 36,000 psi yield) |
| Spacing between any two holes | **> 2 × diameter of the larger hole** |
| Shear-plate holes | Use existing **16 mm** manufacturing holes (center of web) first; extra holes ≤ 20 mm, **≥ 63.5 mm (2.5 in) apart** |
| Hole centers **forward of rear axle** | ≥ **63.5 mm (2.5 in)** from top/bottom flange; ≥ **89 mm (3.5 in)** from any suspension attachment |
| Hole centers **rearward of rear axle** | ≥ **51 mm (2.0 in)** from top/bottom flange; ≥ **89 mm (3.5 in)** from suspension attachments |
| Rear bodies / flatbeds | Must use the **pickup-box attachment points** with same-diameter fasteners (more fasteners OK) |
| Wheelbase changes | Alterer owns FMVSS compliance + driveline/brake/fuel warranty |

### Welding (Sections 0 & 2)
1. **Drain fuel tank and lines and purge vapors** before any welding, brazing or soldering.
2. Disconnect battery: **negative first**, then positive. Reconnect positive first, then negative.
3. Shield or remove heat-sensitive parts; protect brake lines, fuel lines/tank, wiring and ECM/PCM/TCM/BCM.
4. Remove frame **wax / protective coating** at the weld zone; avoid stress risers (low-carbon rails, 32,000–36,000 psi yield).
5. After cooling: inspect wiring for shorts, then re-apply corrosion protection.

## 2. Clearance minimums

| Item | Minimum | Section |
| :--- | :--- | :--- |
| Any body part / chassis component → **brake hoses** | **2.0 in (51 mm)** in all wheel and axle positions | 5 |
| **Exhaust** → brake hoses | **2.0 in (51 mm)** at closest position (account for hose travel) | 5 |
| **Fuel lines → exhaust** | **12 in (305 mm)**, or a metal heat shield | 8 |
| **Fuel tank** → body & supports | **2 in (51 mm)** top, front, rear and sides | 8 |
| Fuel tank leak-check pressure | **1.25 psi max** | 8 |
| Flexible lines (hoses, wires, conduits) → moving parts | **2.0 in (50 mm)** unless positively routed | 6 |
| Accelerator cable bend radius / to exhaust manifold | ≥ 3 in (76 mm) / ≥ 6.0 in (150 mm) unshielded *(legacy, cable throttle)* | 6 |
| Engine cover → side of accelerator pedal | ≥ 1 in (25 mm) with mat installed | 6 |
| Tire-chain clearance (max grown tire) | **1.66 in** to sides, **2.5 in** to top of tire (SAE J683) | 4, 10 |
| Rear axle/body clearance check | (1) full jounce at metal-to-metal stop, (2) **4.5° axle roll** with one side at full jounce, (3) design position | 4 |
| Exhaust temps | Can **exceed 1600 °F**; tail pipes are 409 aluminized stainless; do not modify exhaust; tail-pipe exit ahead of rear wheels **not recommended** | 8 |

Other no-go items: don't move the brake master cylinder or change pedal position / pushrod length; don't remove factory heat shields or insulation; don't alter steering wheel, horn pad or column mast jacket; don't add belt-driven accessories (serpentine system, not warranted); **no fuel-system alterations** (FMVSS 301, EVAP certification); auxiliary fuel tanks not recommended. Bigger tires need matching-capacity wheels with the **same offset** (+33 mm stock).

## 3. Cooling / grille airflow (Section 13, p. 13)

1. **Nothing large in front of the radiator core or grille** (batteries, spare tires, lights/sirens, etc.).
2. **Do not alter grille opening size/configuration or the external baffles.**
3. Keep continuous coolant flow engine heater port → radiator heater port; no internal flow restrictors. Heater shut-off valves must be teed to maintain that flow.
4. Coolant: **GM 6277M** long-life only.

→ For the **squarebody / prerunner front-clip concept**: keep grille open area ≥ stock and keep any light bar / winch from blocking the core. Z71 also has active **aero shutters** (fuse F19) behind the grille — a custom grille must clear them.

## 4. Electrical: accessory power, ground, battery (Section 12, pp. 11–12)

- **Accessory power feed:** "the junction block on the front of dash above battery", using the small [stud] on the **left-hand side of the junction block**. *(The PDF sentence is missing the word after "small".)*
- **Ground stud:** provided **above the junction block**.
- Add-on wiring: fuse it, size it ≥ the wire it attaches to, route away from cut/pinch/chafe/heat, don't overload existing circuits.
- Wiring repair kit: GM P/N **12085264** (Kent-Moore **J38125-4**).
- Battery relocation cable gauge (combined + and − length, copper): **4 ga ≤ 66 in · 2 ga ≤ 107 in · 0 ga ≤ 170 in.** If negative goes to the frame, add an equal-gauge frame-to-engine strap. Remote battery: use generator "S" sense circuit with a **7.76 Ω ¼ W** resistor in series to battery B+.
- Factory cab accessory feeds: console power outlets on IP fuses F39/F41 (15 A each, fed by F40/F44 50 A). See `docs/maintenance_fuses_bulbs_fluids.md`.
- Full schematics, connector and ground locations: `manuals/Canyon_Colorado_Electrical_Body_Builders_Manual_Service_Manual_2015_en_US.pdf` (not distilled here).

## 5. Ratings & axle data for 1/T2M43 (pp. 14, 46, 48)

| Item | Value |
| :--- | :--- |
| Front / rear GAWR | 1,360.8 kg (3,200 lb) / 1,587.6 kg (3,500 lb) |
| GVWR | 2,721.6 kg (6,000 lb), `C5J` |
| Wheelbase | 3,258.8 mm (128.3") |
| Cab-to-axle | 608.0 mm (23.94") |
| Track (F/R) | 1,586.0 mm |
| Wheel offset | 33.0 mm |
| Bolt pattern | 120.00 mm × 6 lug, M14x1.5 |

**Front axle, `QHE` 255/65R17 (p.46):** SLR 361.7 mm · max tire width 254.8 mm · ground clearance 219.7 mm (lowest point of front suspension).
**Rear axle, `QHE` 255/65R17 (p.48):** SLR 369.7 mm · DIM A 1840.8 · DIM B 1331.2 · DIM C 81 · DIM D 187 · DIM E 387.00 · DIM F 254.8 · DIM G 381.6 · **HE 749.0 mm** (rear top of frame, min/max curb; HE = BOF + 114.80). DIM A–G definitions: see `drawings/p47_rear_axle_tire_data.png`.

## 6. Key drawing callouts (read from images — verify on the PNG)

- **Factory hitch `VR4` (p.45):** rear axle CL → hitch pin ≈ **1,173.6 mm [46.205"]**; hitch centerline below Normal Top of Frame callout **134.7 mm [5.303"]**; other callouts 462.1, 289.9, 259.0, 531.0, 561.0, 32.0, 9.5 mm. Applies to 1/T2M43, 1/T2T43, 1/T2M53.
- **Spare tire (p.44):** under-box, behind rear axle; callouts 209.8 mm [8.26"], 42.8 mm [1.69"], 66.6 mm [2.62"] offset from vehicle centerline. ⚠️ Drawing labels the spare **155/90R16**; 2015 order guide says `ZJJ` P265/70R16 for crew cab V6.
- **Fuel system, gas (p.49), exhaust SWB LFX/LCV (p.53), tailpipe locations (p.55):** geometry only, no text tables — use the PNGs.

## 7. Drawings exported for 1/T2M43 (250 DPI, `drawings/`)

| File | Printed page |
| :--- | :---: |
| `p15_vehicle_general_arrangement_1T2M43.png` | 15 |
| `p19_weight_distribution_crew_cab_1T2M43.png` | 19 |
| `p23_pickup_general_arrangement_1T2M43.png` | 23 |
| `p27_cab_crew_HLW_hood_opening_rear_window.png` | 27 |
| `p29_door_swings_crew_cab.png` | 29 |
| `p31_cab_rear_profile_crew.png` | 31 |
| `p32_hood_profile.png` | 32 |
| `p33_front_end_sheet_metal.png` | 33 |
| `p36_pickup_box_5ft_exterior_tie_downs.png` | 36 |
| `p37_pickup_box_5ft_interior.png` | 37 |
| `p39_cab_interior_crew_cab.png` | 39 |
| `p41_seating_positions_crew_cab.png` | 41 |
| `p42_frame_crossmember_crew_cab_1T2M43.png` | 42 |
| `p44_spare_tire_location.png` | 44 |
| `p45_trailer_hitch_VR4.png` | 45 |
| `p46_front_axle_tire_data.png` | 46 |
| `p47_rear_axle_tire_data.png` | 47 |
| `p48_rear_axle_tire_data_frame_heights.png` | 48 |
| `p49_fuel_system_gas_1T2M43.png` | 49 |
| `p53_exhaust_system_SWB_gas_LFX_LCV.png` | 53 |
| `p55_tailpipe_locations_gas_LFX_LCV.png` | 55 |

Excluded: Extended Cab (53), 6 ft long box (T2T43), chassis-cab ZW9 and diesel LWN pages.
