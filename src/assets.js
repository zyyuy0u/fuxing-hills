import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Both the online game and the single-file download use the same decoder.
export async function loadCampus() {
  const manifest = JSON.parse(document.getElementById('files').textContent)
  document.getElementById('files').remove()
  const loading = document.querySelector('#loading span')
  const total = Object.keys(manifest).length
  const loader = new GLTFLoader()
  const assets = {}
  let loaded = 0
  await Promise.all(
    Object.entries(manifest).map(async ([key, source]) => {
      let bytes
      if (source.startsWith('base64:')) {
        const s = atob(source.slice(7))
        bytes = new Uint8Array(s.length)
        for (let j = 0; j < s.length; j++) bytes[j] = s.charCodeAt(j)
      } else {
        let response
        for (let i = 0; i < 2; i++) {
          try {
            response = await fetch(source, { cache: i ? 'reload' : 'default' })
            if (response.ok) break
          } catch (error) {
            if (i) throw error
          }
        }
        if (!response?.ok) throw Error('Failed to load ' + key)
        bytes = new Uint8Array(await response.arrayBuffer())
      }
      assets[key] = ['plaza', 'garden', 'student'].includes(key)
        ? await loader.parseAsync(bytes.buffer, '')
        : bytes
      loading.textContent =
        ++loaded === total ? '準備進入中央廣場…' : '正在載入校園　' + loaded + ' / ' + total
    }),
  )
  return assets
}
