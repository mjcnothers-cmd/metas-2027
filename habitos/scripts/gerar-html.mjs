// Gera habitos.html: a app inteira num só ficheiro. Usa o CSS e a letra de out/, por isso corre depois do build.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { rolldown } from 'rolldown';

const RAIZ = join(import.meta.dirname, '..');
const ENTRADA = 'virtual:entrada.tsx';
const pacote = await rolldown({
  input: ENTRADA,
  cwd: RAIZ,
  platform: 'browser',
  logLevel: 'silent',
  resolve: { alias: { '@': join(RAIZ, 'src') } },
  transform: { jsx: 'react-jsx', define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_HTML': '"1"' } },
  plugins: [{
    name: 'entrada',
    resolveId: (id) => (id === ENTRADA ? join(RAIZ, 'src', 'entrada-html.tsx') : null),
    load: (id) => (id.endsWith('entrada-html.tsx')
      ? `import { createRoot } from 'react-dom/client'; import { App } from '@/components/app'; createRoot(document.getElementById('app')!).render(<App />);`
      : null),
  }],
});
const { output } = await pacote.generate({ format: 'iife', minify: true });
const js = output[0].code.replace(/<\/script/g, '<\\/script');

const estaticos = join(RAIZ, 'out', '_next', 'static');
const ficheiros = readdirSync(estaticos, { recursive: true }).map(String);
const css = ficheiros
  .filter((f) => f.endsWith('.css'))
  .map((f) => readFileSync(join(estaticos, f), 'utf8'))
  .join('\n')
  // Só os caracteres latinos: chegam para português.
  .replace(/@font-face\{[^}]*\}/g, (m) => (/raleway.latin/.test(m) ? m : ''))
  .replace(/url\(([^)]*\.woff2)\)/g, (_, u) => {
    const nome = basename(u.replace(/["']/g, ''));
    const f = ficheiros.find((x) => x.endsWith(nome));
    return `url(data:font/woff2;base64,${readFileSync(join(estaticos, f)).toString('base64')})`;
  });
const icone = readFileSync(join(RAIZ, 'public', 'apple-touch-icon.png')).toString('base64');

// Sem armazenamento (pré-visualizações), a app funciona em memória e avisa.
const armazenamento = `try{localStorage.setItem('_t','1');localStorage.removeItem('_t')}catch{const m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}});document.getElementById('sem-dados').hidden=false}`;

writeFileSync(
  join(RAIZ, 'habitos.html'),
  `<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1a1a1a"><title>Hábitos</title><link rel="icon" href="data:image/png;base64,${icone}"><style>${css}</style></head><body><p id="sem-dados" role="alert" hidden style="margin:0;padding:10px 16px;background:#f0bb55;color:#1a1a1a;font-size:14px">Aberta assim, a app não consegue guardar dados: os registos perdem-se ao fechar.</p><div id="app"></div><script>${armazenamento}</script><script>${js}</script></body></html>\n`,
);
console.log('habitos.html gerado');
