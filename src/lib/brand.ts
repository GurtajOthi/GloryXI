const name = 'GloryXI';
const tagline = 'Build Your XI. Conquer Europe.';
const description =
  'Draft a historical starting XI from five European leagues and aim for the Champions League trophy.';
export const brand = {
  name,
  shortName: 'GXI',
  tagline,
  description,
  logo: {
    mark: '/mark.svg',
    lightSurface: '/mark-ink.svg',
    word: 'Glory',
    suffix: 'XI',
  },
  colors: {
    navy: '#070e1d',
    midnight: '#0d172b',
    surface: '#162641',
    grass: '#147646',
    lime: '#b8ff43',
    blue: '#486bff',
    gold: '#ffcf62',
    white: '#f8faff',
    muted: '#b3c2d9',
  },
  metadata: { title: name, applicationName: name, description },
  social: { title: name + ' — ' + tagline, description, siteName: name },
};
