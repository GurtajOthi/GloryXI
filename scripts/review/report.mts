import { writeFileSync } from 'node:fs';
import { baseline } from './baseline.mts';
import { preview } from '../../src/features/players/compatibility.ts';
import { audit } from './audit.mts';
import { read, root } from '../squads/build.mts';
import type { Squad } from '../squads/policy.mts';
const { id } = read<{ id: string }>(root + 'latest.json');
if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Bad checkpoint');
const dir = root + 'checkpoints/' + id + '/';
const current = read<Squad[]>(dir + 'catalogue.json');
if (
  current.length !== 96 ||
  current.some((s) => s.players.some((p) => !p.roleTier))
)
  throw Error('Review required');
const prior = read<Squad[]>(
  root + 'checkpoints/' + baseline + '/catalogue.json',
);
const { layoutsReport, scarcity, draft } = audit(prior, current);
function csv(name: string, rows: Record<string, unknown>[]) {
  const keys = Object.keys(rows[0]!);
  const lines = rows.map((r) =>
    keys
      .map(
        (k) =>
          '"' +
          String(r[k] ?? '')
            .replace(/^([=+@-])/, "'$1")
            .replaceAll('"', '""') +
          '"',
      )
      .join(','),
  );
  writeFileSync(dir + name + '.csv', [keys.join(','), ...lines].join('\n'), {
    mode: 0o600,
  });
}
csv('comparison', layoutsReport);
csv('scarcity', scarcity);
csv('draft', draft);
for (const mode of ['natural', 'strict', 'compatible']) {
  const club = layoutsReport.filter(
    (x) => x.mode === mode && x.baseline !== null,
  );
  const pool = layoutsReport.filter(
    (x) => x.mode === mode && x.baseline === null,
  );
  const scenarios = draft.filter((x) => x.validPartial && x.mode === mode);
  console.log(
    mode,
    club.filter((x) => x.filled).length,
    pool.filter((x) => x.filled).length,
    scenarios.length,
    scenarios.filter((x) => x.dead > 0).length,
    scenarios.filter((x) => !x.safe).length,
  );
}

const original = audit(prior, prior);
csv(
  'baseline-gaps',
  original.layoutsReport.filter(
    (r) => r.mode === 'strict' && r.baseline !== null,
  ),
);
const experiments = (Object.keys(preview) as (keyof typeof preview)[]).map(
  (rule) => {
    const trial = audit(prior, current, { ...preview, [rule]: false });
    return {
      disabled: rule,
      completed: trial.layoutsReport.filter(
        (x) => x.baseline !== null && x.mode === 'compatible' && x.filled,
      ).length,
    };
  },
);
csv('sensitivity', experiments);

const players = current.flatMap((c) => c.players);
const context = new Map(
  players.filter((p) => p.pitch).map((p) => [p.pitch, p]),
);
const mapping = read<{ player: string; club: string; status: string }[]>(
  dir + 'provider.json',
);
csv(
  'provider-context',
  mapping.map((m) => ({
    ...m,
    canonical: context.get(m.player)?.id,
    linkedClub: context.get(m.player)?.clubId,
  })),
);
csv(
  'readiness',
  players.map((p) => ({
    id: p.id,
    name: p.name,
    club: p.clubId,
    season: p.season,
    linked: p.providerLinked,
    member: p.member,
    appeared: p.senior,
    role: p.primary,
    tier: p.roleTier,
    local: p.ready,
    publication: p.publication,
    candidateForMatchReview: !!(
      p.ready &&
      p.pitch &&
      p.senior &&
      !/Conflict|Provisional/.test(p.roleTier ?? '')
    ),
    reason: p.review,
  })),
);
const cautious = structuredClone(current);
for (const s of cautious)
  for (const p of s.players)
    if (/Conflict|Provisional/.test(p.roleTier ?? '')) p.ready = false;
const conservative = audit(prior, cautious);
csv(
  'cautious',
  conservative.layoutsReport.filter((r) => r.mode === 'strict'),
);
console.log(
  'Excluding provisional or conflicting profiles',
  conservative.layoutsReport.filter(
    (r) => r.mode === 'strict' && r.baseline !== null && r.filled,
  ).length,
  conservative.layoutsReport.filter(
    (r) => r.mode === 'strict' && r.baseline === null && r.filled,
  ).length,
);
