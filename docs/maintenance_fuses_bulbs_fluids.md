# 2015 Colorado Z71 (LFX 3.6L V6, 4WD) — Maintenance, Fuses, Bulbs, Fluids

**Sources**
- `manuals/2k15colorado1stPrint.pdf.txt` — 2015 Colorado Owner's Manual, **text-only export** (no page images). Cited as "OM §page".
- `manuals/Canyon_Colorado_Electrical_Body_Builders_Manual_Service_Manual_2015_en_US.pdf` — GM Upfitter electrical manual, Rev 1.4 (9/19/2014), 717 pp. Cited as "Elec p.N/715". Used **only for fuse amperages**, which the OM text omits.

> Z71 crew cab = LFX 3.6L V6 (see `docs/z71_rpo_and_equipment.md`). 2.5L values shown only for reference.

---

## 1. Fluids & capacities (OM 11-13, 12-2)

| System | Spec | Capacity | GM P/N (Canada) |
| :--- | :--- | :--- | :--- |
| Engine oil (3.6L V6) | **dexos1, SAE 5W-30** (below −29 °C/−20 °F: 0W-30) | **5.7 L / 6.0 qt** w/ filter | — |
| Engine oil (2.5L I4) | dexos1, SAE 5W-20 (cold: 0W-20) | 4.7 L / 5.0 qt | — |
| Coolant (3.6L V6) | 50/50 DEX-COOL + clean drinkable water | **12.4 L / 13.1 qt** | — |
| Coolant (2.5L) | same | 9.1 L / 9.6 qt | — |
| Automatic trans (6L50) | DEXRON-VI ATF | not listed in OM | — |
| Manual trans | DEXRON-VI ATF | not listed | — |
| **Transfer case (4WD)** | DEXRON-VI ATF | **1.9 L / 2.0 qt** | — |
| **Front & rear axle** | SAE 75W-90 axle lubricant | not listed in OM | **88863089** (88863090) |
| Brake & clutch hydraulic | DOT 3 | — | **19299818** (19299819) |
| Fuel tank | — | **80 L / 21 gal** | — |
| A/C refrigerant | see under-hood label | — | — |
| Washer | regional freeze-rated fluid | — | — |
| Chassis lube | NLGI #2, Cat. LB or GC-LB | — | 12377985 (88901242) |
| Floor shift linkage | Lubriplate aerosol | — | 89021668 (89021674) |
| Hinges, lock cylinders, tailgate linkage, fuel door | Superlube multi-purpose | — | 12346241 (10953474) |
| Weatherstrip conditioning | Weatherstrip lube / dielectric silicone grease | — | 3634770 (10953518) / 12345579 (10953481) |
| Weatherstrip squeaks | Superlube synthetic w/ Teflon | — | 12371287 (10953437) |

Body-builder manual (cooling section) also specifies **GM 6277M** long-life coolant.

## 2. Maintenance replacement parts (OM 11-15)

| Part | GM P/N | ACDelco |
| :--- | :--- | :--- |
| Engine air filter | 94775933 | A3195C |
| **Oil filter, 3.6L V6** | **25177917** | **PF2129** |
| Oil filter, 2.5L | 12640445 | PF64 |
| Cabin (passenger compartment) air filter | 23135671 | CF196 |
| **Spark plugs, 3.6L V6** | **12622561** | **41-109** |
| Spark plugs, 2.5L | 12627160 | 41-115 |
| Wiper blade, driver 55 cm (21.7 in) | 23117447 | — |
| Wiper blade, passenger 45 cm (17.7 in) | 23117448 | — |

Spark plug gap (both engines): **0.95–1.10 mm (0.037–0.043 in)**. VIN 8th digit: `3` = 3.6L V6, `A` = 2.5L.

## 3. Torque & tires

- **Wheel nut torque: 140 lb ft** (OM 12-2). The text export reads "190Y 140 lb ft"; the metric value is garbled — ⚠️ likely **190 N·m**, verify on the door-jamb/printed manual.
- Wheels: 6 x 120 mm, M14x1.5 studs (Upfitter p.46).
- Compact spare (if equipped): 420 kPa / 60 psi. Normal tire pressure: see door-jamb Tire & Loading label (not in OM text).

## 4. 7-wire trailer harness (OM 9-65)

Non-`Z82` trucks: harness is secured under the **left side, next to the spare tire**; needs a dealer connector.

| Wire | Circuit |
| :--- | :--- |
| Yellow | Left stop/turn |
| Green | Right stop/turn |
| Brown | Tail/park lamps |
| Black | Ground |
| Gray | Back-up lamps |
| Orange | Battery feed |
| Blue | Trailer brake |

Related underhood fuses: F24 Trailer 30A · F27 Trailer brake control module 30A · F50 Trailer park lamps 20A · F64 Trailer reverse 10A · F65/F66 Trailer stop/turn L/R 10A.

## 5. Replacement bulbs (OM 10-32)

| Lamp | Bulb |
| :--- | :--- |
| Low-beam headlamp | **H11 LL** |
| High-beam headlamp | **9005 LL** |
| Front turn/park | 7444NA-T |
| Sidemarker | W5W LL |
| Stop/tail/turn | 7443 W21/5W LL-T |
| Back-up | 921 (W16W) |
| Cargo lamp | 921 (W16W) |
| CHMSL | 921LL |
| *Chassis-cab only:* back-up 1156, stop/turn/tail 1157 | |

⚠️ Z71 has `T3C` projector headlamps with LED signature; the OM table doesn't split halogen vs projector — confirm H11/9005 fit before buying.

## 6. Fuses

Amps from **Elec p.275** (underhood legend) and **p.299–301** (IP usage table). Usage names from OM 10-35…10-40. ⚠️ = OM and Elec disagree.

### 6a. Engine compartment fuse block — driver side under-hood, lift cover (fuse puller inside)

| Fuse | Usage (OM) | Amps (Elec label) |
| :--- | :--- | :---: |
| F01 | Traction control module power ⚠️ Elec: "TCC BATT" | 15 |
| F02 | ECM power | 15 |
| F03 | A/C compressor clutch | 10 |
| F05 | Fuel module ignition | 10 |
| F06 | Wipers | 30 |
| F07 | Cargo lamp | 15 |
| F08 / F09 | Fuel injectors even / odd | 15 / 15 |
| F10 | ECM | 20 |
| F11 | Misc 1 ignition | 10 |
| F12 | Starter | 30 |
| F13 | Traction control module ⚠️ Elec: "TCM" | 15 |
| F17 | Front axle actuator | 10 |
| F19 | Aeroshutters | 10 |
| F21 | Front blower | 40 |
| F22 | ABS valves | 30 |
| F24 | Trailer | 30 |
| F25 | Transfer case electronic control | 30 |
| F26 | ABS pump | 60 |
| F27 | Trailer brake control module | 30 |
| F28 | Rear window defogger | 40 |
| F30 / F32 | Heated seat power 1 / 2 | 15 / 15 |
| F33 | BCM 3 ⚠️ Elec: EMPTY | — |
| F34 | Fuel system control module | 30 |
| F36 | CHMSL | 10 |
| F37 / F38 | High beam R / L | 10 / 10 |
| F43 | Cooling fan | 60 |
| F45 | Brake vacuum pump | 60 |
| F47 | Misc 2 ignition | 10 |
| F48 | Fog lamps | 15 |
| F50 | Trailer park lamps | 20 |
| F51 | Horn | 15 |
| F56 | Washer pump | 15 |
| F60 | Mirror defogger | 7.5 |
| F62 | Canister vent solenoid | 10 |
| F64 | Trailer reverse lamp | 10 |
| F65 / F66 | Trailer stop/turn L / R | 10 / 10 |
| F67 | Electric power steering | 15 |
| F69 | Battery regulated voltage control ⚠️ Elec: "RVC" | 5 |
| F74 | Generator (midi) | 200 |
| Unused | F04, F14–F16, F18, F20, F23, F29, F31, F35, F39–F42, F44, F46, F49, F52–F55, F57–F59, F61, F63, F68, F70–F73, F75 | |

Relays: K01 A/C clutch · K02 starter · K04 wiper speed · K05 wiper control · K06 cargo lamp · K07 powertrain · K11 CHMSL · K13 vacuum pump · K14 park lamps · K15 run/crank · K17 rear defog.

### 6b. Instrument panel fuse block — behind passenger-side cowl side trim (remove plastic nut at front of cover)

| Fuse | Usage | Amps |
| :--- | :--- | :---: |
| F01 | BCM 1 | 15 |
| F04 | Steering wheel controls | 5 |
| F05 | BCM 2 | 20 |
| F08 | Mirror/window module (driver window switch, mirror switch) | 5 |
| F09 | Instrument cluster / info display / heated-seat switches / HVAC controls | 10 |
| F11 | BCM 8 | 30 |
| F13 | OnStar / HVAC (3-pin) | 10 |
| F14 | Radio / HMI | 20 |
| F15 | BCM 6 | 15 |
| F16 | BCM (OM: not used) ⚠️ | 20 |
| F17 | BCM 4 | 20 |
| F18 | Airbag (passenger presence + SDM) | 10 |
| F20 | Amplifier (Bose `UQA`, if equipped) | 30 |
| F23 | Data link connector / aux audio | 10 |
| F24 | HVAC ignition | 5 |
| F25 | BCM 7 | 20 |
| F28 | IP / SDM ignition (cluster, PAB indicator) | 10 |
| F29 | Misc ignition (rear camera, **transfer case control module**, inside mirror) | 10 |
| F31 | Front camera | 10 |
| F32 | Switch backlighting (multifunction, **transfer case switch**, headlamp switch) | 2 |
| F35 | PRNDL indicator | 10 |
| F36 | Discrete logic ignition sensor | 2 |
| F39 | Aux power outlet 2 (console) | 15 |
| F40 | Aux power outlet feed (F39/F41) | 50 |
| F41 | Aux power outlet 1 / lighter (console) | 15 |
| F42 | Left power windows | 30 |
| F43 | Driver power seat | 30 |
| F44 | Aux power outlet feed (retained accessory) | 50 |
| F45 | Right power windows | 30 |
| F46 | Passenger power seat | 30 |
| Relays | K1 retained accessory power · K2 run/crank (ignition main) | |

---

## 7. Maintenance schedule (OM §11)

**Every fuel stop:** check oil level. **Monthly:** tire pressure, tire wear, washer fluid.
**Oil:** change when CHANGE ENGINE OIL SOON shows (within 1,000 km / 600 mi), **at least once a year**; reset Oil Life System. If reset by accident, service within 5,000 km / 3,000 mi.
**Every 12,000 km / 7,500 mi — Tire rotation + Required Services:** check oil/oil life, coolant, washer; inspect wipers, tires, leaks, engine air filter, brakes, steering/suspension/chassis, restraints, fuel system, exhaust + heat shields; lube body; check starter switch, shift lock, ignition lock, park brake/P mechanism, accelerator pedal, gas strut; lube spare-tire key lock.

### Additional Required Services

> ⚠️ The OM text export lost the chart grid. Intervals below are **inferred from how many check marks each row has over 150,000 mi** (20 columns of 7,500 mi), plus the footnotes. Verify against a printed manual before relying on them.

| Service | Normal | Severe | Footnote |
| :--- | :--- | :--- | :--- |
| Rotate tires + Required Services | 7,500 mi | 7,500 mi | |
| Replace cabin air filter | 22,500 mi | 22,500 mi | or 2 years |
| Replace engine air filter | 45,000 mi | 45,000 mi | or 4 years |
| Inspect evaporative control system | 45,000 mi | 45,000 mi | fuel/vapor lines & hoses |
| Replace spark plugs, inspect wires | 97,500 mi | 97,500 mi | |
| Change auto trans fluid & filter | — (not on Normal chart) | 45,000 mi | |
| Change manual trans fluid | — | 45,000 mi | |
| Transfer case fluid — Severe | — | 45,000 mi | don't pressure-wash t-case output seals |
| Transfer case fluid — **Extreme** (mostly off-road 4WD, farm/mining/forestry) | — | **22,500 mi** | same |
| Drain & fill cooling system | 150,000 mi | 150,000 mi | or 5 years |
| Inspect accessory drive belts | 150,000 mi | 150,000 mi | or 10 years |
| Replace brake fluid | 45,000 mi | 45,000 mi | or 3 years |
| Replace clutch fluid (manual) | 45,000 mi | 45,000 mi | or 3 years |

**Severe =** mainly heavy city traffic in hot weather, hilly/mountain driving, frequent towing, high-speed/competitive driving, taxi/police/delivery.
**Special:** severe commercial use — lube chassis every 5,000 km / 3,000 mi; underbody flushing.
