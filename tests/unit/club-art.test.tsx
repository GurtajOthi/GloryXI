import { render, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ClubJersey, ClubMonogram, Identity } from '@/features/clubs/Art';
import { resolveArt, type Asset } from '@/features/clubs/assets';
import { catalogue, findClub } from '@/data/clubs/catalogue';
afterEach(cleanup);
const club = findClub('ARS')!;
const asset: Asset = {
  type: 'crest',
  src: '/approved/demo.png',
  approved: ['game'],
  verified: true,
  licence: 'fixture',
  creator: 'test',
  attribution: 'fixture',
  source: 'https://example.invalid',
  reviewed: '2025-01-01',
};
it('renders all original identities with separate SVG definitions', () => {
  const { container } = render(
    <>
      {catalogue.map((c) => (
        <div key={c.id}>
          <ClubJersey club={c} />
          <ClubMonogram club={c} />
        </div>
      ))}
    </>,
  );
  expect(container.querySelectorAll('svg')).toHaveLength(192);
  expect(
    new Set([...container.querySelectorAll('clipPath')].map((el) => el.id))
      .size,
  ).toBe(96);
});
it('renders a numbered back', () => {
  const result = render(
    <ClubJersey club={club} back surname="Sample" number={11} />,
  );
  expect(result.getByText('SAMPLE')).toBeDefined();
  expect(result.getByText('11')).toBeDefined();
});
it('requires verified, licensed and usage-specific local assets', () => {
  expect(resolveArt('crest', asset, club)).toBe(asset.src);
  expect(resolveArt('crest', asset, club, 'share')).toBe('jersey');
  for (const invalid of [
    { verified: false },
    { licence: '' },
    { reviewed: '2025-02-31' },
    { src: 'https://example.invalid/demo.png' },
  ])
    expect(resolveArt('crest', { ...asset, ...invalid }, club)).toBe('jersey');
  expect(resolveArt('portrait', asset)).toBe('silhouette');
  expect(resolveArt('crest')).toBe('text');
});
it('recovers from missing images and supports the silhouette fallback', () => {
  const r = render(<Identity asset={asset} club={club} abbreviation="ARS" />);
  fireEvent.error(r.getByRole('img'));
  expect(r.getByRole('img').tagName).toBe('svg');
  r.rerender(<Identity kind="portrait" abbreviation="ARS" />);
  expect(r.container.querySelector('.bust')).toBeTruthy();
});
