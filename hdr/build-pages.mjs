// Build the public page from the same Three.js entry as the single-file edition.
// The six large files can be cached independently between releases.
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const parts = [
  'environment/Plaza.glb',
  'environment/Garden.glb',
  'character/Student.glb',
  'viewer/day.hdr',
  'viewer/dusk.hdr',
  'viewer/irradiance.bin',
]
const assets = parts.map((file) => {
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12)
  return [file.split('/').pop().split('.')[0], file + '?v=' + hash]
})
const js = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['viewer/review.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  legalComments: 'inline',
})
const entry = `
const blobs = Object.create(null)
const message = document.getElementById("loading")
let count = 0
async function loadPart([name,src]) {
  const res = await fetch(src)
  if(!res.ok)throw Error(src + " " + res.status)
  const file = await res.blob()
  const data = await new Promise((resolve,reject)=>{
    const reader = new FileReader()
    reader.onload = ()=> resolve(reader.result)
    reader.onerror = ()=> reject(reader.error)
    reader.readAsDataURL(file)
  })
  blobs[name] = data.slice(data.indexOf(',')+1)
  message.textContent = '正在載入校園　' + (++count) + ' / 6'
}
Promise.all(${JSON.stringify(assets)}.map(loadPart)).then(()=>{
  message.textContent='正在建立場景…';
  ${js.outputFiles[0].text.replaceAll('</script', '<\\/script')}
}).catch(error=>{console.error(error);message.textContent='場景無法載入，請檢查網路或 WebGL 2，並重新整理。'})
`
const page = readFileSync('viewer/index.html', 'utf8')
  .replace('connect-src blob: data:', "connect-src 'self' blob: data:")
  .replace('載入本機 3D 模型…', '正在載入校園…')
  .replace(
    '<aside>',
    `<aside><div class="destinations"><a href="../">全校遊戲</a><a href="./compare/">光影對照</a><a href="./materials/">材質試片</a></div>`,
  )
  .replace(
    '</style>',
    `.destinations{display:flex;justify-content:space-between;gap:7px;padding:0 0 13px;border-bottom:1px solid #34413c}.destinations a{color:#c6e8bf;text-underline-offset:3px;font-size:14px}#loading{pointer-events:none}</style>`,
  )
  .replace(
    '</head>',
    () =>
      '<!-- Three.js\n' +
      readFileSync('licenses/Three.txt', 'utf8') +
      '\nPoly Haven CC0 textures. -->\n</head>',
  )
  .replace('/*ENTRY*/', () => entry)
writeFileSync('index.html', page)
