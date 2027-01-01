import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import type { build } from './build.mts';
export type Data = ReturnType<typeof build>;
export const digest = (v: unknown) =>
  createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function stage<
  T extends { pin: string; version: string; rows: unknown[]; sums: unknown[] },
>(db: PGlite, data: T, dry = false) {
  const key = digest(data);
  const { rows, sums, ...meta } = data;
  await db.exec(readFileSync('db/migrations/005_performance.sql', 'utf8'));
  await db.transaction(async (tx) => {
    const insert = await tx.query(
      'INSERT INTO performance_snapshot(digest,roster,version,metadata) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING digest',
      [key, data.pin, data.version, meta],
    );
    if (insert.rows.length) {
      for (let i = 0; i < sums.length; i += 100)
        await tx.query(
          "INSERT INTO performance_season SELECT $1,(v->>'id'),v->>'season',v->>'league',v FROM jsonb_array_elements($2::jsonb) v",
          [key, JSON.stringify(sums.slice(i, i + 100))],
        );
      for (let i = 0; i < rows.length; i += 500)
        await tx.query(
          "INSERT INTO performance_match SELECT $1,(v->>'id'),v->>'season',v->>'league',v->>'match',v->>'club',v->>'pid',v FROM jsonb_array_elements($2::jsonb) v",
          [key, JSON.stringify(rows.slice(i, i + 500))],
        );
    }
    const check = await tx.query<{ n: number; s: number }>(
      'SELECT (SELECT count(*) FROM performance_match WHERE snapshot=$1) AS n,(SELECT count(*) FROM performance_season WHERE snapshot=$1) AS s',
      [key],
    );
    if (
      Number(check.rows[0]?.n) !== rows.length ||
      Number(check.rows[0]?.s) !== sums.length
    )
      throw Error('Snapshot mismatch');
    if (dry) await tx.rollback();
  });
  return key;
}
