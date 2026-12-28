export default {
  devIndicators: false,
  pageExtensions:
    process.env.NODE_ENV === 'development'
      ? ['tsx', 'ts', 'jsx']
      : ['tsx', 'ts'],
};
