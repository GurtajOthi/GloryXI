import { leagues } from './manifest.mts';
import { checkpoint } from './process.mts';
for (const [i, l] of leagues.entries())
  if (!process.argv[2] || process.argv[2] === l) await checkpoint(i);
