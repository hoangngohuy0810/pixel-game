import fs from 'node:fs';
const path = process.argv[2];
if (!path) throw Error('report or JSONL path required');
let rows;
const raw = fs.readFileSync(path, 'utf8');
try {
  rows = JSON.parse(raw).reports;
} catch {
  rows = raw.split(/\r?\n/).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const net = (x) => x.grossEarned - x.spend - x.lostDust;
const output = [];
for (const policy of [...new Set(rows.map((r) => r.policy))]) {
  const rs = rows.filter((r) => r.policy === policy),
    matched = rs
      .map((r) => ({
        r,
        u: rows.find(
          (x) =>
            x.seed === r.seed &&
            x.mode === r.mode &&
            x.route === r.route &&
            x.policy === 'unprotected',
        ),
      }))
      .filter((x) => x.u);
  output.push({
    policy,
    n: rs.length,
    meanNet: mean(rs.map(net)),
    meanLost: mean(rs.map((x) => x.lostResources)),
    heavyLost: mean(rs.map((x) => x.lostCargoByType[3])),
    meanSpend: mean(rs.map((x) => x.spend)),
    meanDisabled: mean(rs.map((x) => x.disabled)),
    meanMachineDowntime: mean(rs.map((x) => x.downTime)),
    netDeltaVsIgnore: mean(matched.map(({ r, u }) => net(r) - net(u))),
    betterNet: matched.filter(({ r, u }) => net(r) > net(u) + 0.01).length,
    matched: matched.length,
    censored: rs.filter((x) => x.finish === null).length,
  });
}
console.log(JSON.stringify({ runs: rows.length, summary: output }, null, 2));
