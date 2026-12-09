# Pirate defense: final measured numeric defaults

## Selected configuration

Production `DefenseConfig.ts` matches the measured survival candidate byte-for-byte (SHA256 `8FA0363568D81DF767340D4795CB23C09E0C523D80BD60713C07A43B938BD989`). Base station damage10; hull35+30/level; magnetic armor60/level. First-tier dust prices: station damage/cadence/range8 each; station hull12; collector hull12; armor14. Existing1.65 cost growth,20/50/75% tier gates, raid timing, enemy strength and no-reward rules unchanged. No auto-withdraw behavior was added.

## Coverage and what was reused

Final evidence `pirate-validation-final.json`:10 seeds ×3 play styles with deterministically alternating near/far initial-raid routes =30 paired scenarios ×6 policies =180. Near/far is15scenarios each, **not both routes for every seed/style**. Beacon is held110s from25%, then cleared; this is not a permanent station-local/far policy.

Changed-policy shield/range cells were rerun60times under exact selected values.120 control/unprotected/retreat/extra-engine cells reused the previous calibrated matrix: these have defense levels0, unchanged base gun10, hull35, armor0, and do not purchase the changed defenses. Their simulation behavior is invariant to changed upgrade prices/per-level bonuses. Both source hash sets are retained. Separate60run bundle tests and72early candidate comparisons remain in diagnostic reports. All final runs completed; no censored results.

60Hz real engine, actual navigation/cargo, no free cash, no field assist, manual two-row swipes0.3/1.2s, automatic after60s manual bootstrap. Immediate retreat/resume is an ideal response, not evidence of human reaction. No real saves used. Resource conservation and per-frame dust checks prohibit duplicated resources or kill rewards.

## Economics, not just finish time

Net produced value = gross earned dust - defense spend - dust stolen. It is **not final wallet cash**, nor a claim about resale value of upgrades. Compare each policy to the same seed/style/route without defenses.

| First choice | Fast: net delta / better cases | Slow | Auto |
|---|---:|---:|---:|
|Armor only,14dust|+2.49 /6 of10|+6.41 /5 of10|-38.90 /5 of10|
|Range only,8dust|-7.08 /4 of10|-4.62 /4 of10|+17.41 /6 of10|

Across all30 scenarios: armor reduces mean disables10.37→6.60 and recovery machine-seconds155.50→99, but net value is10dust lower on average. Range reduces disables10.37→8.50, Heavy losses0.93→0.60, and gains1.90net dust on average. Range gains3.42net in near-initial-route scenarios and0.39 in far; it still only shoots inside actual station range. No magical protection beyond range.

Armor+hull bundle26dust: fast+1.74net, slow-8.82, auto-50.67. Station range/damage/cadence bundle24dust: fast-27.40, slow-23.79, auto+14.03. Extra tiers/bundles are not automatically better than the cheap first choice.

Perfect retreat preserves all cargo, gains75.37net dust vs ignore on average, but interrupts collection and requires responding to each raid. Ignoring remains possible: all30unprotected runs complete, averaging28.70cargo lost and10.37disables. The extra-engine policy wins net only1/30 and averages-57.65dust; do not recommend it as a proven standalone raid-defense purchase.

## Decision and remaining tradeoffs

Accept these as legible **initial numeric defaults**, not universally optimal defense or completed human playtesting. There are paid choices that outperform ignoring under relevant play styles, while retreat remains a strong zero-cost active alternative and far-field collectors remain exposed. Station/armor choices are not guaranteed to pay back; automatic armor particularly remains weak.

The old failure mode is understood: more hull may let a collector accumulate a larger load before eventual destruction. A future behavioral comparison could evaluate latched low-hull return along real paths, with genuine travel downtime and no teleportation, so armor buys escape time. That behavior was not implemented or claimed tested here. Higher-tier survival mechanics retain gates/caps, but their economic ROI under the new stronger armor has not been measured. Lost cargo shortening refinement makes finish time alone a misleading success metric.

## Validation

Focused numeric/cost/gating tests added in `tests/pirate-balance-config.test.ts`, including zero starting upgrade levels. TypeScript check passes. Full suite101/101 passes after the kernel owner made its price assertion config-derived. No gameplay-source edits outside DefenseConfig numeric values in this wave.
