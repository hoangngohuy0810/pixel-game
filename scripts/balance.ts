import { playthrough } from './playthrough.ts';
import { mkdir, writeFile } from 'node:fs/promises';
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) seeds.push(68142, 9123, 2026);
const reports = [];
for (const seed of seeds) {
  const { report } = playthrough(seed, true);
  reports.push(report);
  const { purchases, ...brief } = report;
  console.log(
    JSON.stringify({
      ...brief,
      purchaseCount: purchases.length,
      firstUpgradeSeconds: purchases[0]?.time,
    }),
  );
}
await mkdir('artifacts', { recursive: true });
await writeFile(
  'artifacts/balance.json',
  JSON.stringify(
    {
      method:
        '60 Hz fixed simulation; manual whole-table swipe every 0.3s; listed purchase plan; no initial funds; autosave roundtrips every 41s',
      reports,
    },
    null,
    2,
  ),
);
