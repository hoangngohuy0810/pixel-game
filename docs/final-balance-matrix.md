# Final balance acceptance matrix

Baseline: 29e318c0cced8d081aaebcfcdb56b3a37609f2e6. Runs: 320.

60Hz; 10 fixed seeds, fast two-row swipes >=0.3s, slow >=1.2s; auto receives 60s manual bootstrap then no manual input. Auto uses hammer-focused plan, manual uses existing audit plan. No free cash, one purchase attempt per second. 40min censoring; null finish is not a completed run. Near/far beacons held 30–210s, then free mining. No browser/input-latency or human testing. Separate map-clear and processing complete. All simulated source imports frozen outside checkout. Legacy-save tests owned by Macro worker.

| Version | Play | Complete | Map min/mean/max (min) | Refinery min/mean/max (min) |
|---|---|---|---|---|
| baseline | fast | 10/10 | 12.514 / 13.178 / 13.859 | 12.645 / 13.413 / 14.19 |
| baseline | slow | 10/10 | 13.472 / 14.177 / 14.85 | 14.305 / 15.228 / 16.28 |
| baseline | auto | 10/10 | 29.63 / 31.74 / 33.663 | 31.578 / 33.773 / 35.771 |
| candidate | fast | 10/10 | 13.287 / 13.874 / 14.487 | 13.38 / 14.074 / 14.761 |
| candidate | slow | 10/10 | 14.117 / 14.821 / 15.512 | 14.785 / 15.783 / 16.785 |
| candidate | auto | 10/10 | 20.718 / 21.836 / 23.225 | 21.794 / 23.176 / 24.439 |

Candidate zoom invariance: PASS for every sampled second in all 50 seed/mode/route groups.

Conservation, purchase debits, five-machine limit and free-machine milestone assertions passed in every run. Goals of 12–15 minutes manual and 20–25 minutes automatic are hypotheses, not universal promises; results depend on purchasing and input model. No gameplay parameters were tuned by this script.

Reproduce: `node --experimental-strip-types scripts/final-balance-matrix.mjs`. Outputs are these two new files only; isolated engine copies remain in the system temp directory for inspection.
