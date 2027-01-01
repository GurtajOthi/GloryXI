import { existsSync } from 'node:fs';
import { type Position } from '../../src/engine/formations.ts';
import { position } from '../../src/server/data/normalize.ts';
import { type Squad, type Modern } from '../squads/policy.mts';
import { read } from '../squads/build.mts';
import { type Decision, dir } from './evidence.mts';
const terms: Partial<Record<Position, string>> = {
  GK: 'tor|torwart|torhüter|gardien de but|doelman|portero',
  CB: 'innenverteidigung|innenverteidiger|abwehr (innenverteidigung)|défenseur central|centrale verdediger|defensa central|defensor central',
  LB: 'linksverteidiger|linke außenverteidigung|linker außenverteidiger|außenverteidiger (links)|außenverteidigung (links)|arrière gauche|linksback|linksachter|lateral izquierdo',
  RB: 'rechtsverteidiger|rechte außenverteidigung|rechter außenverteidiger|außenverteidiger (rechts)|außenverteidigung (rechts)|arrière droit|rechtsback|rechtsachter|lateral derecho',
  CDM: 'defensives mittelfeld|milieu défensif|defensieve middenvelder|verdedigende middenvelder|pivote',
  CM: 'zentrales mittelfeld|milieu central|centrale middenvelder',
  CAM: 'offensives mittelfeld|mittelfeldspieler (offensiv)|milieu offensif|aanvallende middenvelder|offensieve middenvelder|mediocentro ofensivo',
  LM: 'linkes mittelfeld|milieu gauche|linkermiddenvelder',
  RM: 'rechtes mittelfeld|milieu droit|rechtermiddenvelder',
  RW: 'rechtsaußen|rechter flügel|ailier droit|rechtsbuiten|extremo derecho',
  LW: 'linksaußen|linker flügel|ailier gauche|linksbuiten|extremo izquierdo',
  ST: 'spits',
  CF: 'mittelstürmer|avant-centre|centrumspits|delantero centro',
};
export function precise(raw: string) {
  const word = raw.trim().toLowerCase();
  return (
    position(word) ??
    (Object.entries(terms).find(([, tokens]) =>
      tokens.split('|').includes(word),
    )?.[0] as Position | undefined)
  );
}
interface Label {
  label: string;
  url: string;
  revision: string;
  at: string;
}
export function assess(p: Modern, labels: Label[], d: Decision) {
  if (d.role && (!position(d.role) || (d.role === 'GK') !== (p.group === 'GK')))
    throw Error('Invalid reviewed position');
  const before = p.primary;
  const explicit = [
    ...new Set(
      labels
        .flatMap((x) => x.label.split(/[,;/]/))
        .map(precise)
        .filter((r): r is Position => !!r),
    ),
  ];
  const dates = new Map<Position, Set<string>>();
  for (const { role, day } of p.roleStarts) {
    if (!role) continue;
    const days = dates.get(role) ?? new Set<string>();
    days.add(day);
    dates.set(role, days);
  }
  const usage = [...dates]
    .map(([role, days]) => ({
      role,
      starts: days.size,
      recent: [...days].filter((d) => d >= '2026-10-03').length,
    }))
    .sort((a, b) => b.starts - a.starts);
  const lead = usage[0];
  const strong =
    lead &&
    lead.starts >= 4 &&
    lead.recent >= 2 &&
    lead.starts > (usage[1]?.starts ?? 0) &&
    lead.starts * 2 >= p.roleStarts.length;
  const safe = explicit.filter((r) => (r === 'GK') === (p.group === 'GK'));
  let tier: string =
    p.confidence === 'reviewed'
      ? 'Prior review'
      : p.primary
        ? 'Explicit profile or category'
        : 'Insufficient evidence';
  const conflict =
    explicit.length !== safe.length || p.review.includes('Role conflict');
  const supported = safe.filter((r) => (dates.get(r)?.size ?? 0) >= 2);
  if (d.role && d.official) {
    p.primary = d.role;
    tier = 'Official profile';
    p.positionSource = d.official;
  } else if (p.confidence === 'repeated' && before) {
    tier = safe.includes(before)
      ? 'Profile and starts'
      : safe.length
        ? 'Conflicting profile'
        : strong
          ? 'Strong repeated starts'
          : 'Provisional starts';
    if (tier === 'Conflicting profile' && !strong) {
      p.primary = null;
      p.review.push('Role conflict');
    }
  } else if (!before) {
    if (conflict) tier = 'Conflicting evidence';
    else if (
      supported.length === 1 ||
      (safe.length === 1 &&
        !usage.some((u) => u.starts >= 3 && u.role !== safe[0]))
    ) {
      p.primary = supported[0] ?? safe[0]!;
      tier = supported.length ? 'Profile and starts' : 'Supplementary profile';
      p.positionSource = labels.find((x) =>
        x.label.split(/[,;/]/).some((y) => precise(y) === p.primary),
      )!.url;
    } else if (strong && lead && !safe.length) {
      p.primary = lead.role;
      tier = 'Strong repeated starts';
    } else if (safe.length) tier = 'Conflicting evidence';
  }
  if (p.primary) {
    const additions = usage
      .filter(
        (u) =>
          u.recent > 0 &&
          (u.starts >= 4 || (supported.includes(u.role) && u.starts >= 2)),
      )
      .map((u) => u.role);
    p.secondary = [...new Set([...p.secondary, ...additions])].filter(
      (r) => r !== p.primary && (r === 'GK') === (p.primary === 'GK'),
    );
    p.review = p.review.filter(
      (x) => x !== 'Precise role needed' && x !== 'Role conflict',
    );
  } else {
    p.secondary = [];
    if (!p.review.some((x) => /role/i.test(x))) p.review.push(tier);
  }
  p.sources = [...new Set([...p.sources, ...labels.map((x) => x.url)])];
  p.confidence = !p.primary
    ? 'review'
    : d.role
      ? 'reviewed'
      : !before
        ? tier === 'Strong repeated starts'
          ? 'repeated'
          : 'explicit'
        : p.confidence;
  p.ready = p.gameplay = p.member && !!p.primary;
  p.roleTier = tier;
  p.providerLinked = !!p.pitch;
  return {
    before,
    primary: p.primary,
    secondary: p.secondary,
    tier,
    usage,
    explicit,
    labels,
  };
}
export function evaluate(clubs: Squad[], decisions: Record<string, Decision>) {
  return clubs.flatMap((s) =>
    s.players.map((p) => {
      const labels = p.external
        ? ['', 'extra/'].flatMap((part) => {
            const path = dir + part + p.external + '.json';
            return existsSync(path) ? read<Label[]>(path) : [];
          })
        : [];
      const previous = p.confidence,
        secondaryBefore = p.secondary;
      return {
        club: s.code,
        name: p.name,
        previous,
        secondaryBefore,
        ...assess(p, labels, decisions[s.code + '|' + p.name] ?? {}),
      };
    }),
  );
}
