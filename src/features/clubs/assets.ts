import type { Club } from '@/data/clubs/catalogue';
export type Usage = 'game' | 'share';
export type Asset = {
  type: 'portrait' | 'crest';
  src: string;
  source: string;
  creator: string;
  licence: string;
  attribution: string;
  verified: boolean;
  approved: Usage[];
  reviewed: string;
};
export function resolveArt(
  kind: Asset['type'],
  asset?: Asset,
  club?: Club,
  usage: Usage = 'game',
) {
  if (
    asset?.verified &&
    asset.type === kind &&
    asset.approved.includes(usage) &&
    /^\/approved\/[a-zA-Z0-9_-]+\.(webp|png|jpg)$/.test(asset.src) &&
    /^https:\/\/[^/]+/.test(asset.source) &&
    asset.creator.trim() &&
    asset.licence.trim() &&
    asset.attribution.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(asset.reviewed) &&
    Number.isFinite(Date.parse(asset.reviewed)) &&
    new Date(asset.reviewed).toISOString().slice(0, 10) === asset.reviewed &&
    Date.parse(asset.reviewed) <= Date.now()
  )
    return asset.src;
  return club ? 'jersey' : kind === 'portrait' ? 'silhouette' : 'text';
}
