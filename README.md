# 復興山城

[全校探索](https://zyyuy0u.github.io/fuxing-hills/)　·　[HDR 廣場](https://zyyuy0u.github.io/fuxing-hills/hdr/)　·　[日夜與間接光對照](https://zyyuy0u.github.io/fuxing-hills/hdr/compare/)　·　[材質試片](https://zyyuy0u.github.io/fuxing-hills/hdr/materials/)

本專案為非官方校園探索作品。復興大樓和廣場依公開照片估製，尺寸及部分細節仍待實景校正。HDR 版本提供局部步行與場景比對。選「步行校對」後以 WASD 走動、拖曳轉向、按 V 切換視角。可在手機尺寸下使用方向鍵。選取的影片在本機讀取。

## 重新建置 HDR 版本

使用 Node.js 22 或 24，在專案根目錄執行以下命令。網站讀取同源模型、天空及光照資料，開發時請透過 HTTP 開啟。若修改校舍模型，先執行 `npm run bake` 重算間接光。

```sh
cd hdr
npm ci
npm test
node build-pages.mjs
cd ..
python3 -m http.server 8000 --bind 127.0.0.1
```

在瀏覽器開啟 [本機網站](http://127.0.0.1:8000/hdr/)。在 hdr 內執行 `npm run build` 可另行輸出離線單檔 Review.html。

[Three.js](hdr/licenses/Three.txt) 及 [three-mesh-bvh](hdr/licenses/ThreeMeshBVH.txt) 的使用條款隨附於專案。日夜天空來自 Poly Haven 的 [Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 和 [Industrial Sunset](https://polyhaven.com/a/industrial_sunset_puresky)。鋪面、草地、樹皮與天空資源依 [CC0](https://polyhaven.com/license) 使用。
