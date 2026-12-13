# 2015 Colorado Z71 Crew Cab Short Box — RPO & Equipment Cheat-Sheet

**Truck:** 2015 Chevrolet Colorado Z71, Crew Cab, Short Box (5 ft), 4WD
**Codes:** Model `12P43` (order guide) = `1/T2M43` (GM Upfitter engineering model) · Equipment group column **`4Z7`** (`4Z74` = 4WD Z71, group note 4 = 12P43/12P53/12V43)

**Sources**
- `manuals/2015_Colorado_Order_Guide.pdf` (GM Vehicle Order Guide, published June 12, 2014; 49 pp) — "OG p.N"
- `manuals/2015-Chevrolet-Colorado.pdf` (2015 retail brochure, Sept 2014; 30 pp) — "Brochure"

**Legend:** `S` standard · `A` available · `A/D` available, dealer-installable (LPO) · `--` not available. A trailing digit (`S1`, `A2`) points to the footnote shown.

> ⚠️ Extraction notes: The order guide prints some marks as graphics (■ "included in group"). Those don't survive text extraction, so a few rows (e.g. `NQ7`, `NY7`) had to be confirmed from the brochure instead. Footnote digits sometimes land on the next line in the PDF text; footnotes below were copied from the guide, not re-numbered.

---

## 1. Model code decoder

| Code | Meaning | Source |
| :--- | :--- | :--- |
| `12P43` | Crew Cab **Short Box**, Z71 (2WD or 4WD) | OG p.37 Dimensions table |
| `12V43` | Crew Cab Long Box, Z71 | OG p.37 |
| `12M43` / `12N43` | Crew Cab Short Box WT / LT | OG p.37 |
| `1/T2M43` | GM engineering model, SWB Crew Cab pickup (2WD/4WD) | Upfitter manual model chart (p.14) |
| `2Z74` / `4Z74` | Z71 equipment group, 2WD / **4WD** | OG column header |

---

## 2. Powertrain, axle, GVWR (4Z7 column)

| RPO | Item | 4Z7 | Notes (verbatim footnote) |
| :--- | :--- | :---: | :--- |
| `LFX` | 3.6L SIDI DOHC V6 VVT, 305 hp @ 6800 rpm, 269 lb-ft (365 N·m) @ 4300 rpm | **S** (A2) | "2 - Standard on Crew Cab models." Brochure lists torque @ 4000 rpm ⚠️ (OG says 4300). |
| `LCV` | 2.5L I4 DI DOHC VVT, 200 hp @ 6300, 191 lb-ft @ 4400 | -- on crew | "Not included on Crew Cab models." |
| `MYB` | 6-speed automatic, HMD, 6L50 | S | Standard on Crew Cab |
| `N8D` | 6-speed manual | -- | Extended Cab + LCV only |
| `GU6` | **Rear axle 3.42 ratio** | **S** (A2) | "Requires (LFX)… Standard on Crew Cab models." |
| `GT5` | Rear axle 4.10 ratio | -- on crew | LCV only, not on Crew Cab |
| `G80` | Automatic locking rear differential | S | Z71 standard |
| `NQ7` | Transfer case, electric, 2-speed | S (4WD) | Order-guide mark not extractable; brochure: "Transfer case: Electric, 2-speed" on 4x4 |
| `NY7` | Transfer case shield | S (4WD) | Brochure: Z71 includes "Transfer case shield (4x4)" |
| `Z71` | Suspension Package, Off-Road | S | |
| `JHD` | Hill Descent Control | S | |
| `JL9` | 4-wheel antilock 4-wheel disc brakes | S | |
| `FX3` / `NW9` | StabiliTrak / traction control | S | |
| `5G8` | Tow/Haul Mode | A1 | "Included and only available with (LFX)" |
| `Z82` | Trailering Package, heavy-duty (hitch + 7-pin connector) | **A1** | "Requires (LFX)… and (G80)." Needed for 7,000 lb rating |
| `K05` | Engine block heater | A | |
| `FE9` / `YF5` / `NE1` | Federal / California / NE-state emissions | A | |

### GVWR (4WD column)
| RPO | GVWR | Applies to |
| :--- | :--- | :--- |
| **`C5J`** | **6,000 lb (2,722 kg)** | **Crew Cab w/ LFX — this truck** |
| `C4F` | 5,900 lb (2,676 kg) | Ext Cab w/ LFX |
| `C5G` | 5,600 lb (2,540 kg) | Ext Cab w/ LCV |

Upfitter model chart (`1/T2M` 4WD, Crew 43): **Front GAWR 1,360.8 kg / 3,200 lb · Rear GAWR 1,587.6 kg / 3,500 lb · GVWR C5J 2,721.6 kg / 6,000 lb** · Wheelbase 3,258.8 mm (128.3") · Cab-to-axle 608.0 mm (23.94").

### Towing (OG p.44)
| Model | Engine | Axle | Max trailer |
| :--- | :--- | :---: | :--- |
| 12M43/12N43/**12P43** | LFX 3.6L V6 | 3.42 | **7,000 lb (3,175 kg)** — requires `Z82` |
| same | LCV 2.5L | 4.10 | 3,500 lb (1,588 kg) |

Tongue load: 10–15% of trailer weight. Brochure max payload 1,590 lb (Crew Short Box, V6).

---

## 3. Wheels, tires, spare

| RPO | Item | 4Z7 | Notes |
| :--- | :--- | :---: | :--- |
| **`R28`** | **17" x 8" Dark Argent Metallic cast aluminum** | **S** | Z71 wheel |
| **`QHE`** | **P255/65R17 all-terrain, blackwall** | **S** | Z71 tire |
| `ZJJ` | Spare tire P265/70R16 all-season | S | With LFX; standard on Crew Cab |
| `S1K` | Spare wheel 16" x 7" steel | S | With LFX; standard on Crew Cab |
| `QDC` / `RTX` | Compact spare T175/80R18 / 18x4.5 | -- | LCV only, not Crew Cab |
| `SE4` | LPO 18" aluminum wheels | A/D | |
| `SFE` | LPO wheel locks | A/D1 | Not with any LPO wheels |
| `SF5` | LPO wheel flares | A/D1 | Not with `VQK` splash guards |
| `Q5U`, `RS1`, `RS2`, `PZX`, `QHR`, `QJJ`, `QIA` | Other trims' wheels/tires | -- | Not on Z71 |

Wheel bolt pattern (Upfitter p.46): **6 x 120.00 mm, M14x1.5 studs, +33.0 mm offset, 1,586.0 mm track.**

---

## 4. Z71 standard equipment (4Z7 = S)

**Exterior:** `T3C` projector headlamps w/ LED signature · `T3U` front fog lamps · `VJQ` front recovery hooks · `VT5` body-color rear bumper · `BWN` CornerStep rear bumper · `D75` body-color door handles · `DL6` power body-color manual-folding mirrors · `9B7` driver spotter mirror · `BW5` black beltline moldings · `AKJ` windshield shade band · `UF2` cargo box lighting · `E63` pickup box · `PPA` EZ-Lift & Lower tailgate · `EN5` locking tailgate · `D87` black tailgate handle · Active aero shutters (brochure) · gunmetal grille + Z71 badging (brochure).

**Interior:** `C68` single-zone auto climate · `IO5` MyLink 8" Color Touch · `UQ3` 6-speaker · `USR`/`MCY` USB (IP + console) · `MCZ` 2 rear USB charge ports · `U2K` SiriusXM · `UE1`/`VV4` OnStar + 4G LTE · `UVC` rear camera · `ATG` RKE · `BTV` remote start · `UTJ`/`BAE` theft deterrent · `K34` cruise · `C49` rear defogger · `DD8` auto-dim mirror · `DK6` overhead console · `D07` floor console · `B30` carpet + `B34` mats · `E33` chrome door release handles · `AR7` front buckets · `AH6` driver 4-way power · `AAQ` passenger 4-way power · `AL9`/`AT9` power lumbar · `KA1` heated front seats · `AM7` rear folding bench (crew) · `N37` tilt/telescope · `NP5` leather wheel · `W1Y` audio controls · `DEG` illuminated visors · `AXG` power windows driver express · `TR0` rear courtesy/reading lamps (crew) · `UDC` mono DIC.

**Z71 interior trim:** `HH1` Jet Black, Cloth/Leatherette (only Z71 trim; brochure calls it "Jet Black/Dark Galvanized Cloth/Leather Appointments").

## 5. Z71 options (4Z7 = A or A/D)

| RPO | Item |
| :--- | :--- |
| `IO6` | MyLink 8" with Navigation |
| `UQA` | Bose 7-speaker premium audio |
| `A28` | Rear-sliding window (not available at start of production) |
| `Z82` / `5Y4` | Trailering package / LPO hitch ball cover |
| `K05` | Block heater |
| **LPO (dealer):** | `RVS` black rect. assist steps · `E25` chrome 5" steps · `RVP` off-road assist steps · `VZX` bedliner · `VBR` rubber bed mat · `VUK` tailgate liner · `RXQ` bed net · `5VI` tie-down rings · `RVY` cargo divider · `RW6` metal bed box · `SIE` cross-rail tiered storage · `S42` rack load stops · `5JY` soft folding tonneau · `VPB` vinyl roll-up tonneau · `VQK` splash guards · `SDS` window deflectors · `SE4` 18" wheels · `SF5` wheel flares · `SFE` wheel locks · `VAV` all-weather mats |
| **SEO / ship-thru:** | `8S3` 97 dB backup alarm · `SFW` backup-alarm calibration · `8X1` belt label · `8E1` +3 gal fuel |

Not available on Z71: `PCK`/`PCM`/`PCN`/`PCX`/`PCW` packages (their content is mostly standard on Z71), `UEU`/`UFL` (FCA/LDW), `DL9`, `E20`, `VJH`.

---

## 6. Exterior paint (OG p.32–33)

| Color | Code | Touch-up | Notes |
| :--- | :---: | :---: | :--- |
| Black | `GBA` | WA-8555 | |
| Summit White | `GAZ` | WA-8624 | |
| Silver Ice Metallic | `GAN` | WA-636R | |
| Cyber Gray Metallic | `GBV` | WA-637R | Not on 2SA |
| Red Rock Metallic | `G7P` | WA-138X | Not on 2SA |
| Red Hot | `G7C` | WA-130X | Not on 2SA |
| Rainforest Green Metallic | `G7J` | WA-136X | Premium (extra-cost), not on 2SA |
| Brownstone Metallic | `GWX` | WA-105V | Not on 2SA |
| Laser Blue | ❓ | ❓ | Brochure only ("late availability"); not in June 2014 order guide |
| SEO fleet: Woodland Green `9V5` (WA-9015) · Doeskin Tan `9V9` (WA-9403) · Wheatland Yellow `9W3` (WA-253A) · Tangier Orange `9W4` (WA-9417) | | | Fleet SEO paint; trim table lists Base/WT/LT only, so likely not Z71 ❓ |

Interior: Z71 = `HH1` Jet Black only. (`H2Q`/`H2R`/`H2S`/`H0U`/`H2V`/`H2U` are Base/WT/LT trims.)

## 7. Published dimensions — 12P43 (OG p.37–38, inches / mm)

| Item | in | mm |
| :--- | ---: | ---: |
| Wheelbase | 128.30 | 3259 |
| Overall length | 212.70 | 5403 |
| Body width | 74.20 | 1885 |
| Overall height at roof | 70.60 | 1793 |
| Front / rear tread | 62.50 / 62.50 | 1588 / 1588 |
| Cargo length at floor | 62.70 | 1593 |
| Cargo width between wheelhousings | 57.80 | 1468 |
| Inside width between wheelhousing (cab table) | 44.40 | 1128 |
| Ground clearance, minimum | 8.40 | 213 |
| Front / rear overhang | 37.20 / 47.30 | 945 / 1201 |
| Head room F/R | 39.50 / 38.30 | 1003 / 973 |
| Leg room F/R | 41.70 / 35.80 | 1059 / 909 |
| Shoulder room F/R | 57.50 / 56.10 | 1460 / 1425 |
| Hip room F/R | 54.20 / 53.40 | 1377 / 1356 |

Brochure extras: fuel tank ~21 gal · cargo volume short box 41.3 cu ft · EPA V6 4x4 17/24/20 mpg. ⚠️ Brochure interior dims differ from OG (e.g. front head room 41.4" vs 39.50"); OG values used above.

## 8. Warranty (brochure)
- Bumper-to-bumper 3 yr / 36,000 mi · Powertrain 5 yr / 100,000 mi (transferable) · Rust-through 6 yr / 100,000 mi.
