# Vehicle sources and calibration

The current garage uses the eleven named entries in the approved roster. The two Mustang engines share one card. The stock cars use representative years within their production runs. The selected years, power figures and transmission choices below define the game configurations. Source links identify data checked during development. Full factory datasets for every year and trim were unavailable.

## Reference points

| Entry | Verified or supplied basis | Configuration notes |
| --- | --- | --- |
| [2014 Mazda MX-5 NC3](https://en.wikipedia.org/wiki/Mazda_MX-5_%28NC%29) | NC body, 2.33 m wheelbase and 4.00 m length | Custom K-series, 400 WHP, 11,000 RPM and six-speed manual supplied for this game. See assumptions below. |
| [1990 Ferrari F40](https://en.wikipedia.org/wiki/Ferrari_F40) | European 2.9 L twin-turbo V8, 478 PS at 7,000 RPM, 577 Nm at 4,000 RPM, five-speed manual | Slow boost buildup, abrupt power delivery, three exhaust tips and fixed high wing. |
| [2011 Ferrari 458 Italia](https://en.wikipedia.org/wiki/Ferrari_458) | 4.5 L V8, 570 PS at 9,000 RPM, 540 Nm, seven-speed DCT and published 5.14 final drive | Fast shifts. The game uses 326 km/h for the supplied figure above 325. |
| [2013 Dodge Charger SRT8](https://en.wikipedia.org/wiki/Dodge_Charger_%28LX/LD%29) | 2012–14 6.4 L, 470 hp / 477 PS and 637 Nm | Five-speed automatic. The game retains the supplied 280 km/h target. |
| [2012 Mercedes-Benz C63 AMG Black Series](https://en.wikipedia.org/wiki/Mercedes-Benz_C-Class_%28W204%29) | 6,208 cc M156 V8, 517 PS, 620 Nm and 4.2 s to 100 km/h | Seven-speed MCT with a firm torque cut. |
| [2008 BMW M5 E60](https://en.wikipedia.org/wiki/BMW_M5) | S85 V10, 507 PS, 520 Nm, seven-speed SMG and North American six-speed manual | Both physical gearboxes can be controlled automatically or manually. |
| [2018 Porsche 911 GT2 RS](https://en.wikipedia.org/wiki/Porsche_911_GT2) | 991.2, 3.8 L flat-six, 700 PS, 750 Nm, seven-speed PDK and 2.453 m wheelbase | Upper ratios are estimates calibrated to reach the 340 km/h target. |
| [2017 Dodge Viper ACR](https://en.wikipedia.org/wiki/Dodge_Viper_%28VX_I%29) | [645 hp V10](https://www.caranddriver.com/dodge/viper-2017), equivalent to about 654 PS | Extreme Aero trim matches the specified 285 km/h. Large wing, side exhausts and high drag. |
| [2023 Toyota GR Supra](https://www.caranddriver.com/toyota/supra-2023) | [B58 and gearboxes](https://en.wikipedia.org/wiki/Toyota_GR_Supra), 382 hp / 387 PS and 500 Nm | Six-speed manual or eight-speed automatic. |
| [2022 Cadillac CT5-V Blackwing](https://www.caranddriver.com/cadillac/ct5-v-blackwing-2022) | 668 hp and 659 lb-ft, approximately 677 PS and 893 Nm. [Cadillac](https://www.cadillac.com/sedans/ct5-v-blackwing) also lists both gearbox types. | Six-speed manual or ten-speed automatic. Uses the manual's approximate curb mass for both. |
| [2020 Ford Mustang Shelby GT350](https://www.caranddriver.com/ford/mustang-shelby-gt350-gt350r-2020) | 5.2 L Voodoo, 526 hp, 8,250 RPM and six-speed manual | High-frequency flat-plane V8. Top speed is a tuning target. |
| [2026 Shelby GT350](https://www.shelby.com/Vehicles/2026-Shelby-GT350) | Shelby lists the supercharged 5.0 L package at up to 810 hp with manual and automatic options | The supplied supercharged version uses an estimated 850 Nm, 7,500 RPM, 1,780 kg and 325 km/h. |

## Estimated values

The MX-5 represents a custom build. The 2.4 L naturally aspirated configuration, 312 Nm at the wheels, 1,090 kg, 4.10 final drive, ratios and 0.66 m² drag area are modeling assumptions. Its engine curve is normalized to approximately 298 kW at the wheels, with no extra driveline loss. A 12,000 RPM tachometer displays the requested 11,000 RPM limit. Its speed is calculated without a catalog speed cap.

Factory power is stored as metric PS. Ford and Shelby display the supplied mechanical horsepower. The Miata displays WHP. Torque curves interpolate idle, midrange, peak torque, rated power and limiter points. The rated torque point uses approximately 7,023 × PS / RPM. Turbo and supercharger response is modeled as normalized pressure buildup.

Unless identified above, individual ratios, final drives, mass, drag area, tire radius, RPM, acceleration, shift times and grip values are calibration inputs. Ratings compare simulated handling, braking and traction within the roster. There are no AWD or hybrid variants in this roster. A power cap at the catalog top speed is bypassed under nitro, while the rev limiter stays active. Matching a capped speed checks the game limiter. It provides no independent factory measurement.

## Straight-line simulation results

Each test starts at rest on level dry pavement with automatic shift control and nitro off. The speed column reports the maximum in 100 simulated seconds. The real-world garage targets can differ from these results.

| Entry | Gearbox | 0–100 km/h (s) | Maximum (km/h) |
| --- | --- | ---: | ---: |
| MX-5 NC3 K-Swap | 6 MT | 3.83 | 314 |
| F40 | 5 MT | 4.03 | 324 |
| 458 Italia | 7 DCT | 3.18 | 326 |
| Charger SRT8 | 5 AT | 4.94 | 280 |
| C63 AMG Black Series | 7 MCT | 4.08 | 300 |
| M5 E60 | 7 SMG / 6 MT | 4.47 / 4.80 | 250 |
| 911 GT2 RS | 7 PDK | 2.71 | 340 |
| Viper ACR Extreme Aero | 6 MT | 3.34 | 285 |
| GR Supra | 6 MT / 8 AT | 4.33 / 4.23 | 250 |
| CT5-V Blackwing | 6 MT / 10 AT | 3.75 / 3.57 | 322 |
| 2020 GT350 | 6 MT | 4.32 | 280 |
| 2026 GT350 | 6 MT / 10 AT | 3.65 / 3.52 | 325 |
