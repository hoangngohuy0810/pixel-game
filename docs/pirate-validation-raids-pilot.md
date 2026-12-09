# Pirate validation: integrated-engine pilot

108 deterministic completed runs: seeds68142/9123/733 × fast/slow/auto × near/far flag × six policies. This is an integration/economy pilot, **not the final10–20seed balance signoff**. Raw report: `pirate-validation-raids-pilot.json`; source hashes identify the frozen tested version. No reward, resource accounting, legal cargo, no-overlap and unlock assertions passed. Post-analysis found no repeated breach per raid.

Common pacing48/16,return1.5,50%bonus1.5; starter calibration retained. No field assist. Manual two-row .3/1.2s; auto60s bootstrap. At25% a near/far beacon is held110s then cleared. The defensive policy is bought using earned dust, never granted. Armor buys two tiers each hull/shield; station buys two tiers range/damage/cadence. Engine spends on two additional engine upgrades. Retreat reacts immediately at raid-start and resumes at raid-end: an idealized response, not human reaction evidence.

|Policy|Mean cargo lost|Mean dust lost|Mean defensive spend|Mean disables|Recovery machine-seconds|Finish delay vs matched no-raid control|
|---|---:|---:|---:|---:|---:|---:|
|Unprotected|23.11|5.56|0|10.28|154.17|20.33s|
|Retreat|0|8.28|0|0|0|45.34s|
|Armor|31.89|2.67|112|8.17|122.48|50.78s|
|Engine|29.28|7.50|74|11.78|176.49|47.87s|
|Station|15.06|0|198|3.72|55.83|82.40s|

These are18paired scenarios per policy, not claims that each single upgrade is poor. Buying every affordable second tier can overinvest and delay productive upgrades. A restrained tier1/marginal-value comparison is required before setting final defense prices. Armor sometimes preserves a ship longer but loses a larger accumulated load later; upgrades and route timing change which cargo is at risk.

First raids occurred35.22–42.90s after unlock; rests158.03–203.58s; raids16.62–65.02s. Active raid counts were up to3manual/5auto. Largest cargo loss87items; largest dust loss30. Forty runs lostHeavy cargo. All108completed, including43without both technologies (2no-raid controls also lacked both). Losing Heavy may prevent technology purchases without preventing completion, as intended.

**Do not optimize finish time alone:** destroyed cargo no longer needs refinement, so a destructive policy can finish sooner while earning less. Compare lost type/value, refined output, paid upgrades and recovery/retreat downtime. The next harness revision also records final dust and gross earned dust, absent from this first pilot.

Recommendation: retain48/16 and1.5/1.5 as the transport pilot. Combat integration is functioning, but paid-defense economics are not yet accepted. Next wave should compare lower-spend tier1 policies against unprotected/retreat on10seeds before tuning. Dedicated save/Heavy/Relay/full-hopper fixtures belong to the integration suite; natural playthrough coverage is not a substitute for them.
