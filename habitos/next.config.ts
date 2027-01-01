import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Site estático: toda a app corre no telemóvel, sem servidor.
  output: 'export',
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
