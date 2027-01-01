'use client';

import dynamic from 'next/dynamic';

// Os dados estão no telemóvel: a app só se desenha no navegador.
const App = dynamic(() => import('@/components/app').then((m) => m.App), { ssr: false });

export default function Page() {
  return <App />;
}
