import { acquire } from './cache.mts';
await acquire(process.argv[2] ?? '', Number(process.env.PITCH_BUDGET ?? 0));
