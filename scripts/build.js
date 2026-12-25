import { images } from './assets.js'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const fonts = [
  ['@fontsource/barlow-condensed', 'barlow-condensed-latin-700-normal', 'Barlow', '700', 'normal'],
  ['@fontsource/barlow-condensed', 'barlow-condensed-latin-800-italic', 'Barlow', '800', 'italic'],
  [
    '@fontsource-variable/noto-sans-georgian',
    'noto-sans-georgian-georgian-wght-normal',
    'Noto',
    '100 900',
    'normal',
  ],
  [
    '@fontsource-variable/noto-sans-georgian',
    'noto-sans-georgian-latin-wght-normal',
    'Noto',
    '100 900',
    'normal',
  ],
]
const faces = fonts
  .map(([pkg, file, font, weight, style]) => {
    const data = readFileSync(`node_modules/${pkg}/files/${file}.woff2`, 'base64')
    return `@font-face{font-family:${font};font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${data}) format('woff2')}`
  })
  .join('\n')
const licenses = [...new Set(['three', ...fonts.map((f) => f[0])])]
  .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE'))
  .join('\n')
const result = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  banner: { js: 'addEventListener("load", () => {' },
  footer: { js: '})' },
  target: 'chrome120',
})
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>sloppy racing</title><link rel="icon" href="data:,">
<style>${faces}${read('src/style.css')}</style></head>
<body>${images()}${read('src/layout.html')}<script>${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>
<!-- ${licenses.replaceAll('--', '—')} --></body></html>`
mkdirSync('docs', { recursive: true })
writeFileSync('docs/index.html', html)
console.log('Standalone game:', Buffer.byteLength(html), 'bytes')
