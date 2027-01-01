import { readFileSync } from 'node:fs';
import { list, record, id, type RecordData } from '../pitch/client.mts';
import { lineup, statRows } from '../pitch/measure.mts';
import { completed } from '../pitch/fixtures.mts';
import { targets } from '../pitch/targets.mts';
import { findClub } from '../../src/data/clubs/catalogue.ts';
import { plan, pathFor, read, root } from './cache.mts';
import { flatten, values, enrich, participation } from './normalize.mts';
import {
  summarize,
  ratios,
  type Game,
} from '../../src/features/players/performance.ts';
export function build() {
  const { players, matches, pin } = plan();
  if (
    !/^[a-f0-9]{64}$/.test(pin) ||
    JSON.parse(readFileSync('.private-data/modern/latest.json', 'utf8')).id !==
      pin
  )
    throw Error('Stale plan');
  const ids = new Set<string>();
  const roster = list(
    JSON.parse(readFileSync(root + '/' + pin + '/catalogue.json', 'utf8')),
  ).flatMap((c) => list(c.players));
  const ready = new Set(
    readFileSync(root + '/' + pin + '/readiness.csv', 'utf8')
      .split('\n')
      .filter((l) => l.endsWith(',"true",""'))
      .map((l) => l.split('"')[1]),
  );
  for (const [pid, p] of Object.entries(players)) {
    if (
      ids.has(p.id) ||
      p.pitch !== pid ||
      !ready.has(p.id) ||
      !roster.some(
        (r) =>
          r.id === p.id &&
          r.pitch === pid &&
          r.ready &&
          r.primary === p.role &&
          r.clubId === p.club,
      )
    )
      throw Error('Identity mismatch ' + ready.size);
    ids.add(p.id);
  }
  const evidence: Record<string, string> = {};
  const get = (path: string) => {
    const result = read(path);
    evidence[path] = result.at;
    return record(result.data);
  };
  const wanted = new Set(matches),
    seen = new Set<string>();
  const rows = [],
    clocks = [],
    unused = [],
    issues = [];
  for (const [code, provider] of targets)
    for (const season of ['2026/2027', '2025/2026']) {
      const league = findClub(code)!.leagueId;
      const data = get(
        '/leagues/' +
          provider +
          '/matches?season=' +
          encodeURIComponent(season) +
          '&status=played',
      );
      if (
        record(data.league).id !== provider ||
        record(data.league).season !== season
      )
        throw Error('League mismatch');
      for (const m of list(data.matches)) {
        const match = id(m.id, 'm');
        if (!wanted.has(match)) continue;
        if (
          !completed(m, season, Date.parse('2027-01-01T07:00:00Z')) ||
          seen.has(match)
        )
          throw Error('Invalid match');
        seen.add(match);
        const resource = (k: string) => {
          const d = get(pathFor(match, k));
          if (k !== 'players' && d.match_id !== match)
            throw Error('Wrong match');
          return d;
        };
        const home = record(m.home_team),
          away = record(m.away_team),
          teams = [id(home.id, 't'), id(away.id, 't')];
        const fixture =
          home.name + ' ' + m.score_home + '–' + m.score_away + ' ' + away.name;
        const sheet = lineup(resource('lineups'), m),
          events = list(resource('events').events);
        const basic = statRows(resource('players'), teams),
          advanced = statRows(resource('advanced/players'), teams);
        const shots = list(resource('shots').periods).flatMap((p) =>
          list(p.shots),
        );
        if (
          new Set(shots.map((x) => x.id)).size !== shots.length ||
          shots.some((x) => !teams.includes(String(x.team_id)))
        )
          throw Error('Shot mismatch');
        const subTime = (e?: RecordData) => (e ? Number(e.minute) : null);
        for (const [pid, p] of sheet) {
          const person = players[pid];
          if (!person) continue;
          const b = basic.get(pid),
            a = advanced.get(pid);
          if ((b && b.team_id !== p.team) || (a && a.team_id !== p.team))
            throw Error('Team mismatch');
          const own = events.filter(
            (e) => e.player && record(e.player).id === pid,
          );
          const entry = events.find(
            (e) =>
              e.event_type === 'substitution' &&
              record(e.sub_in_player).id === pid,
          );
          const exit = own.find(
            (e) =>
              e.event_type === 'substitution' || e.event_type === 'redcard',
          );
          const s = values(b?.stats ?? []);
          const status = participation(p.starter, entry, exit);
          if (status === 'unused') {
            unused.push({ match, pid, minutes: s.minutes_played ?? null });
            if (s.minutes_played)
              issues.push({ match, pid, reason: 'minutes without entry' });
            continue;
          }
          if (entry && entry.team_id !== p.team) throw Error('Entry team');
          const clubData = p.team === home.id ? home : away;
          const club =
            findClub(
              clubData.name === 'Deportivo A Coruña'
                ? 'DEP'
                : String(clubData.name),
            )?.id ?? p.team;
          const game: Game = {
            season,
            league,
            club,
            fixture,
            match,
            date: String(m.date),
            starter: p.starter,
            stats: s,
          };
          if (a) flatten(a, s);
          s.yellow = own.filter((e) => e.event_type === 'yellowcard').length;
          s.red = own.filter((e) => e.event_type === 'redcard').length;
          const basicMinutes = s.minutes_played ?? null,
            advancedMinutes = s['adv.minutes_played'] ?? null;
          const full = p.starter && !exit && basicMinutes === 90;
          const uncertain = status === 'review';
          if (uncertain) {
            issues.push({
              match,
              pid,
              reason: 'Multiple stints or reversed clock. Withhold exposure.',
            });
            delete s.minutes_played;
          }
          const clock = {
            pid,
            match,
            fixture,
            starter: p.starter,
            entry: subTime(entry),
            exit: subTime(exit),
            addedIn: entry?.minute_added ?? null,
            addedOut: exit?.minute_added ?? null,
            red: s.red,
            full,
            basicMinutes,
            advancedMinutes,
            regulation: uncertain
              ? null
              : Math.min(90, subTime(exit) ?? 90) -
                Math.min(90, subTime(entry) ?? 0),
          };
          clocks.push(clock);
          enrich(s, pid, p.team, shots, person.role === 'GK', full);
          rows.push({
            ...game,
            id: person.id,
            pid,
            team: p.team,
            provider,
            role: person.role,
          });
        }
      }
    }
  if (
    seen.size !== wanted.size ||
    ids.size !==
      new Set(rows.filter((r) => r.season === '2026/2027').map((r) => r.id))
        .size
  )
    throw Error('Missing fixtures or players ' + seen.size);
  const actual = new Set(
    rows
      .filter((r) => r.season === '2026/2027')
      .map((r) => [r.match, r.pid, r.team].join('/')),
  );
  const expected = new Set<string>();
  for (const league of new Set(rows.map((r) => r.league))) {
    const ledger = list(
      JSON.parse(
        readFileSync('.private-data/modern/' + league + '.json', 'utf8'),
      ),
    );
    for (const item of ledger)
      if (item.appearance && players[String(item.player)])
        expected.add([item.match, item.player, item.team].join('/'));
  }
  if (
    actual.size !== expected.size ||
    [...expected].some((k) => !actual.has(k))
  )
    throw Error('Appearance ledger mismatch');
  const groups = Map.groupBy(rows, (r) => [r.id, r.season, r.league].join('/'));
  const sums = Array.from(groups.values(), (games) => {
    const { id, season, league } = games[0]!;
    const fields = new Set([
      ...games.flatMap((g) => Object.keys(g.stats)),
      ...Object.keys(ratios),
    ]);
    return {
      id,
      season,
      league,
      appearances: games.length,
      starts: games.filter((g) => g.starter).length,
      metrics: Object.fromEntries(
        [...fields]
          .filter(
            (k) =>
              k in ratios ||
              !/(rating|fantasy|physical_metrics|accuracy|_pct|avg_|claim_rate|adv.minutes)/.test(
                k,
              ),
          )
          .map((k) => [k, summarize(games, k)]),
      ),
    };
  });
  return {
    pin,
    version: 'pilot-3',
    players,
    evidence,
    rows,
    sums,
    clocks,
    unused,
    issues,
  };
}
