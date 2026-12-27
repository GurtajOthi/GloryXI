import { brand } from '@/lib/brand';
export function BrandLogo({ light = false }: { light?: boolean }) {
  return (
    <span
      aria-label={brand.name}
      role="img"
      className={'logo display' + (light ? ' ink' : '')}
    >
      <i
        style={{
          backgroundImage:
            'url(' + (light ? brand.logo.lightSurface : brand.logo.mark) + ')',
        }}
      />
      {brand.logo.word}
      <em>{brand.logo.suffix}</em>
    </span>
  );
}
