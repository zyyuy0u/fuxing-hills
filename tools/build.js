import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const web = process.argv.includes('--web')
const target = process.argv.includes('--stage') ? 'pages' : '.'
const inputs = {
  plaza: 'environment/Plaza.glb',
  garden: 'environment/Garden.glb',
  student: 'character/Student.glb',
  day: 'viewer/day.hdr',
  dusk: 'viewer/dusk.hdr',
  irradiance: 'viewer/irradiance.bin',
}
const files = {}
for (const [id, rel] of Object.entries(inputs)) {
  const dest = path.join('assets', path.basename(rel))
  const local = fs.existsSync('studio/' + rel) ? 'studio/' + rel : dest
  const bytes = fs.readFileSync(local)
  if (web) {
    fs.mkdirSync(path.join(target, 'assets'), { recursive: true })
    if (path.resolve(local) !== path.resolve(target, dest))
      fs.copyFileSync(local, path.join(target, dest))
    files[id] =
      'assets/' +
      path.basename(rel) +
      '?v=' +
      createHash('sha256').update(bytes).digest('hex').slice(0, 12)
  } else files[id] = 'base64:' + bytes.toString('base64')
}
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  loader: { '.webp': 'dataurl', '.jpg': 'dataurl' },
  legalComments: 'inline',
})
const license = fs.readFileSync('node_modules/three/LICENSE', 'utf8')
const page = fs
  .readFileSync('src/index.html', 'utf8')
  .replace('/*STYLE*/', () => fs.readFileSync('src/style.css', 'utf8'))
  .replace('/*FILES*/', () => JSON.stringify(files))
  .replace('/*SCRIPT*/', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace(
    '</head>',
    () => '<!-- Three.js\n' + license + '\nEnvironment textures by Poly Haven, CC0. -->\n</head>',
  )
  .replace(/[ \t]+$/gm, '')
const dest = path.join(target, web ? 'index.html' : 'Fuxing.html')
fs.writeFileSync(dest, page)
console.log(dest, Math.round(Buffer.byteLength(page) / 1024), 'KiB')
