import { build } from 'esbuild'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const js = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['review.js'],
  write: false,
  minify: true,
  bundle: true,
  target: 'es2020',
  legalComments: 'inline',
})
const read = (file) => fs.readFileSync(file)
const chunks = Object.fromEntries(
  [
    'environment/Plaza.glb',
    'environment/Garden.glb',
    'character/Student.glb',
    'viewer/day.hdr',
    'viewer/dusk.hdr',
    'viewer/irradiance.bin',
  ].map((file) => [file.split('/').pop().split('.')[0], read('../' + file).toString('base64')]),
)
const result = read('index.html')
  .toString('utf8')
  .replace(
    '/*ENTRY*/',
    () =>
      'const blobs=' +
      JSON.stringify(chunks) +
      ';\n' +
      js.outputFiles[0].text.replaceAll('</script', '<\\/script'),
  )
fs.writeFileSync(
  '../Review.html',
  result.replace(
    '</head>',
    () =>
      '<!-- Three.js\n' + read('../licenses/Three.txt') + '\nPoly Haven CC0 textures. -->\n</head>',
  ),
)
console.log(result.length, 'characters')
