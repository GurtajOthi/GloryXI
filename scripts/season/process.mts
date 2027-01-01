import { ratifiedEnd } from '../prior/plan.mts';
import { zeroSupported } from './rules.mts';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { list, record, save, id, type RecordData } from '../pitch/client.mts';
import { gridRole, lineup, statRows } from '../pitch/measure.mts';
import {
  participation,
  enrich,
  flatten,
  values,
} from '../performance/normalize.mts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { digest } from '../performance/store.mts';
import { fixtures, leagues, load, root, resources } from './manifest.mts';
import type { Game } from '../../src/features/players/performance.ts';
export const pin =
  'ef812f009a0c72b6c5fb305dd9a3f3fe9b128b54927c97824d5ecb8def59607b';
export const roster = () =>
  list(
    JSON.parse(readFileSync(root + '/' + pin + '/catalogue.json', 'utf8')),
  ).flatMap((c) => list(c.players));
export type Line = Game & {
  pid: string;
  team: string;
  name: string;
  id: string | null;
  role: string;
  state: string;
  clock: RecordData;
  source: Record<string, string>;
  flags: string[];
  keeper: string;
  shots: number;
};
export type HistoricalInput = {
  matches: RecordData[];
  season: string;
  directory: string;
  club: (name: string) => { id: string; leagueId: string } | undefined;
  identify: (pid: string, name: string, club: string) => RecordData | undefined;
};
export function processLeague(i: number, prior?: HistoricalInput) {
  const schedule = prior?.matches ?? fixtures(i);
  const league = leagues[i]!;
  const people = prior ? [] : roster(),
    byProvider = new Map<string, RecordData>();
  for (const p of people)
    if (p.pitch && p.identity) {
      const old = byProvider.get(String(p.pitch));
      if (old && old.id !== p.id) throw Error('Ambiguous provider identity');
      byProvider.set(String(p.pitch), p);
    }
  const links =
    !prior && existsSync(root + '/links.json')
      ? list(JSON.parse(readFileSync(root + '/links.json', 'utf8'))).filter(
          (link) => findClub(String(link.club))?.leagueId === league,
        )
      : [];
  if (links.length) {
    const ledger = list(
      JSON.parse(
        readFileSync('.private-data/modern/' + league + '.json', 'utf8'),
      ),
    );
    const reviewed = new Set();
    for (const link of links) {
      const candidates = people.filter(
        (p) => p.identity && p.name === link.name && p.clubId === link.club,
      );
      const person = candidates[0];
      const pid = id(link.pid, 'p');
      const observations = ledger.filter(
        (x) => x.player === pid && x.appearance,
      );
      if (
        !person ||
        candidates.length !== 1 ||
        person.pitch ||
        person.id !== link.id ||
        reviewed.has(person.id) ||
        byProvider.has(pid) ||
        !String(link.url).startsWith('https://') ||
        !link.checked ||
        observations.length < 2 ||
        observations.some(
          (x) =>
            x.name !== link.name ||
            x.number !== link.number ||
            findClub(String(x.code))?.id !== link.club,
        )
      )
        throw Error('Unconfirmed link');
      reviewed.add(person.id);
      byProvider.set(pid, person);
    }
  }
  const rows: Line[] = [],
    unused = [],
    sources: RecordData[] = [],
    problems = [];
  const clubs = new Set();
  for (const m of schedule) {
    const match = id(m.id, 'm'),
      home = record(m.home_team),
      away = record(m.away_team);
    const fixture =
      home.name + ' ' + m.score_home + '–' + m.score_away + ' ' + away.name;
    const teams = [home, away].map((t) => id(t.id, 't'));
    const codes = [home, away].map((t) =>
      prior
        ? prior.club(String(t.name))
        : findClub(t.name === 'Deportivo A Coruña' ? 'DEP' : String(t.name)),
    );
    if (codes.some((c) => !c || c.leagueId !== league))
      throw Error('Club mapping');
    const end = prior
      ? ratifiedEnd(
          String(m.date),
          codes.map((c) => c!.id),
          m.score_home,
          m.score_away,
        )
      : undefined;
    const get = (k: string) => {
      const path = '/matches/' + match + '/' + k;
      const { data, at } = load(path, prior?.directory);
      if (k !== 'players' && data.match_id !== match)
        throw Error('Fixture mismatch');
      sources.push({ path, at, hash: digest(data) });
      return data;
    };
    const sheet = lineup(get('lineups'), m),
      events = list(get('events').events);
    const basic = statRows(get('players'), teams),
      advanced = statRows(get('advanced/players'), teams);
    const shots = list(get('shots').periods).flatMap((p) => list(p.shots));
    const lines: Line[] = [];
    for (const [pid, p] of sheet) {
      const club = codes[teams.indexOf(p.team)]!.id,
        person = prior
          ? prior.identify(pid, p.name, club)
          : byProvider.get(pid);
      clubs.add(club);
      const own = events.filter((e) => e.player && record(e.player).id === pid);
      const entry = events.find(
        (e) =>
          e.event_type === 'substitution' && record(e.sub_in_player).id === pid,
      );
      const exit = own.find((e) =>
        ['redcard', 'substitution'].includes(String(e.event_type)),
      );
      const state = participation(p.starter, entry, exit);
      const b = basic.get(pid),
        a = advanced.get(pid);
      if (
        (b && b.team_id !== p.team) ||
        (a && a.team_id !== p.team) ||
        (entry && entry.team_id !== p.team)
      )
        throw Error('Wrong team');
      const stats = values(b?.stats ?? []);
      if (state === 'unused') {
        unused.push({
          match,
          club,
          pid,
          minutes: stats.minutes_played ?? null,
        });
        continue;
      }
      const flags: string[] = [];
      if (end) flags.push('ratified early finish · advanced clock excluded');
      const minutes = stats.minutes_played ?? null;
      const clock =
        state === 'review'
          ? null
          : Math.min(end ?? 90, Number(exit?.minute ?? 90)) -
            Math.min(90, Number(entry?.minute ?? 0));
      if (clock === null || minutes === null || Math.abs(clock - minutes) > 1) {
        flags.push(
          clock === null
            ? 'multiple stints'
            : minutes === null
              ? 'missing exposure'
              : 'clock conflict',
        );
        delete stats.minutes_played;
      }
      if (a) {
        if (!end) flatten(a, stats);
      } else flags.push('advanced missing');
      stats.yellow = own.filter((e) => e.event_type === 'yellowcard').length;
      stats.red = own.filter((e) => e.event_type === 'redcard').length;
      const role = String(person?.primary ?? 'unknown');
      const keeper =
        p.slot === 11 ||
        role === 'GK' ||
        (!p.starter &&
          stats.saves != null &&
          person?.group !== 'DF' &&
          person?.group !== 'MF' &&
          person?.group !== 'FW')
          ? 'specialist'
          : stats.saves != null
            ? 'exception'
            : 'outfield';
      if (keeper === 'exception') flags.push('emergency review');
      lines.push({
        id: person ? String(person.id) : null,
        pid,
        team: p.team,
        name: p.name,
        role,
        club,
        league,
        season: prior?.season ?? '2026/2027',
        ...(prior
          ? { observedRole: p.starter ? gridRole(p.formation, p.slot) : null }
          : {}),
        match,
        fixture,
        date: String(m.date),
        starter: p.starter,
        stats,
        keeper,
        flags,
        source: { yellow: 'events', red: 'events' },
        shots: 0,
        state: prior
          ? !person
            ? 'unmatched'
            : person.clubId === club
              ? 'same club'
              : 'different club'
          : !person
            ? 'unmatched'
            : person.clubId !== club
              ? 'historical'
              : !person.member
                ? 'membership review'
                : !person.ready
                  ? 'position review'
                  : 'linked',
        clock: {
          minutes,
          clock,
          entry: entry?.minute ?? null,
          exit: exit?.minute ?? null,
          addedIn: entry?.minute_added ?? null,
          addedOut: exit?.minute_added ?? null,
          advanced: a?.minutes_played ?? null,
        },
      });
    }
    const attributed = shots.filter(
      (x) => x.event_type !== 'OwnGoal' && x.situation !== 'OwnGoal',
    );
    const goals = events.filter((e) => e.event_type === 'goal');
    const complete =
      shots.length > 0 &&
      new Set(shots.map((x) => x.id)).size === shots.length &&
      attributed.every((x) =>
        lines.some(
          (r) => r.pid === record(x.player).id && r.team === x.team_id,
        ),
      ) &&
      teams.every(
        (t, j) =>
          goals.filter((e) => e.team_id === t).length ===
          [m.score_home, m.score_away][j],
      ) &&
      lines.every((r) => {
        const attempts = attributed.filter(
          (x) => record(x.player).id === r.pid,
        );
        return (
          (r.stats.total_shots ?? 0) === attempts.length &&
          attempts.filter((x) => x.event_type === 'Goal').length ===
            goals.filter(
              (e) =>
                !e.is_own_goal && e.player && record(e.player).id === r.pid,
            ).length
        );
      });
    if (!complete)
      problems.push({ match, fixture, reason: 'shot reconciliation' });
    for (const r of lines) {
      const s = r.stats;
      const own = attributed.filter((x) => record(x.player).id === r.pid);
      r.shots = own.length;
      if (zeroSupported(complete, own.length, s)) {
        for (const k of ['total_shots', 'ShotsOnTarget'])
          if (s[k] == null) {
            s[k] = 0;
            r.source[k] = 'corroborated zero';
          }
      }
      if ((s.total_shots ?? 0) !== own.length)
        r.flags.push('shot count conflict');
      const goalie = r.keeper === 'specialist';
      const boundary =
        goalie &&
        shots.some(
          (x) =>
            x.team_id !== r.team &&
            [r.clock.entry, r.clock.exit].includes(x.minute),
        );
      const full = r.starter && s.minutes_played === 90 && r.clock.exit == null;
      enrich(s, r.pid, r.team, shots, goalie && !boundary, full);
      if (boundary) r.flags.push('keeper boundary');
      if (goalie && s.faced == null) r.flags.push('no matched denominator');
      if (goalie) {
        const penalties = attributed.filter(
          (x) =>
            x.keeper &&
            record(x.keeper).id === r.pid &&
            x.situation === 'Penalty',
        );
        if (penalties.length) {
          s.linkedPenalties = penalties.length;
          r.source.linkedPenalties = 'events';
        }
      }
      if (s.attempts != null) {
        if (s.ShotsOnTarget != null && s.ShotsOnTarget <= s.attempts)
          s.onTarget = s.ShotsOnTarget;
        else delete s.onTarget;
        if (!own.length) {
          delete s.shotXg;
          delete s.aboveExpected;
        }
      }
      for (const k of [
        'attempts',
        'onTarget',
        'shotGoals',
        'penaltyAttempts',
        'penaltyGoals',
        'nonPenaltyGoals',
        'shotXg',
        'aboveExpected',
        'faced',
        'verifiedSaves',
        'prevented',
        'cleanSheet',
      ])
        if (s[k] != null) r.source[k] = 'derived';
      rows.push(r);
    }
  }
  if (
    clubs.size !== (i < 3 ? 20 : 18) ||
    new Set(rows.map((r) => r.match + r.pid)).size !== rows.length ||
    sources.length !== resources.length * schedule.length
  )
    throw Error('Incomplete or duplicate');
  return {
    league,
    rows,
    unused,
    sources,
    problems,
    ...(links.length ? { links } : {}),
  };
}
export async function checkpoint(i: number) {
  const result = processLeague(i);
  const key = digest(result);
  const dir = root + '/batches';
  mkdirSync(dir, { recursive: true });
  if (!existsSync(dir + '/' + key + '.json'))
    await save(dir + '/' + key + '.json', result);
  const info = {
    key,
    league: result.league,
    matches: result.sources.length / 5,
    apps: result.rows.length,
    linked: result.rows.filter((r) => r.id).length,
    unused: result.unused.length,
    shotHolds: result.problems.length,
  };
  await save(root + '/' + result.league + '.json', info);
  console.log(info);
}
