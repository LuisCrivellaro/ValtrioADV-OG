import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@valtrio/ui', '@valtrio/dominio'],
  poweredByHeader: false,
  // O indicador de desenvolvimento fica à direita, longe do botão Sair do menu lateral.
  devIndicators: { position: 'bottom-right' },
  async headers() {
    return [
      {
        source: '/:caminho*',
        headers: [
          // O link de convite leva o token na URL: ele não pode vazar para outros sites.
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default config;
