# Pirate validation: frozen no-raid pacing

120 complete deterministic real-engine runs: 10 seeds × fast/slow/automatic × four candidate configurations. No defense or combat. Starter calibration retained, actual navigation and Heavy cargo retained. Raw results: `pirate-validation-no-raid.json`. Reproduce using `node scripts/pirate-validation.mjs` (freezes the current source first; a later source version can legitimately differ).

| Base speed/mining; return; 50% bonus | Fast clear / finish s | Slow clear / finish s | Auto clear / finish s |
|---|---:|---:|---:|
|64/10;2.5;2|680.40 /692.98|744.89 /803.15|1223.81 /1303.02|
|48/16;2.5;2|738.75 /750.62|782.96 /837.27|1207.21 /1287.19|
|48/16;1.5;1.5|817.88 /832.06|859.66 /911.38|1224.91 /1308.09|
|48/16;1.5;1|831.98 /846.10|873.45 /921.42|1225.17 /1308.13|

The middle return setting is the recommended **combat pilot**, not proof of balanced raids. For 48/16, changing return2.5/bonus2 to return1.5/bonus1.5 increases the mean per-run P90 normal-return duration at25–50% from about2.2s to3.8s (manual); at50–75% from1.5–1.6s to3.4–3.5s. Auto equivalent is4.7/4.8s. Removing the50% bonus altogether gives late auto7.36s and little timing benefit; it is not the preferred starting point.

Early180s empty intervals are defined as hopper0 **and shellCount0**, not every frame lacking a valid manual action. Mean longest interval for baseline fast/slow/auto:3.97/3.97/2.94s; recommended pilot3.62/3.42/2.48s. Empty intervals alone do not establish player engagement.

All runs conserved resources and completed inside40min. Means above are arithmetic means of10 independent seeds. P90 summaries are means of each run's P90, not pooled trip percentiles. Auto has60s manual bootstrap and a hammer-focused purchase plan; manual uses the existing playthrough plan. No free dust, field assist or human response was assumed. Completed return trips exclude blocked unloading time. Fight exposure and actual defense value require the separate real raid matrix.
