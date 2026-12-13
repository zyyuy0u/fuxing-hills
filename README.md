# 復興山城

[直接遊玩《復興山城》](https://zyyuy0u.github.io/fuxing-hills/)

載入後就能在雨後的中央廣場自由走動。按住 W，朝復興大樓前進，靠近黃色相機圖示時按 C 拍下第一張校景。沿階梯走向穿堂，按 R 進教室。點右上角的時鐘就能在同一位置切換雨後黃昏、午後和上午。

## 玩法

| 操作 | 鍵盤與滑鼠 |
| --- | --- |
| 步行、跑步 | WASD 移動，按住 Shift 跑步 |
| 環顧、切換第一與第三人稱 | 拖曳滑鼠或按 Q、E 轉向，按 V 切換視角 |
| 騎車 | F 上下車，W、S 加速或倒車，A、D 轉向，空白鍵煞車 |
| 室內探索 | 到入口按 R 進出復興大樓 4 樓教室或圖書館 3 樓閱覽區 |
| 七處地標攝影 | C 拍照，P 開攝影誌，M 開地圖或快速移動 |
| 更換光線 | 按 T 或點時鐘 |
| 環場計時跑 | 按 Esc 開啟選單，開始挑戰後依序通過 24 個檢查點 |

手機可用左側搖桿移動、拖曳右側轉向，點畫面按鈕操作。遊戲需要 WebGL 2。照片與最佳成績保留在目前瀏覽器，重要照片可另存 JPEG。舊的 HDR 廣場連結會直接進入這款遊戲。

## 場景範圍

這是臺北市立復興高級中學的非官方校園探索遊戲。校園分區、外觀與室內配置參考[校方平面圖](https://www.fhsh.tp.edu.tw/about/校園平面圖/)、[圖書館介紹](https://www.fhsh.tp.edu.tw/office/div_600/圖書館簡介/)、[教育局校景照片](https://www.doe.gov.taipei/News_Content.aspx?n=B3DDF0458F0FFC11&s=09058014F58B6B72&sms=72544237BBE4C5F6)與[廣場改造照片](https://www.hh2oarch.com/portfolio-collections/all/project-title-1)。校舍尺寸、高低差、動線與擺設仍有推估，角色為原創。穿堂後方樓梯暫未開放，後院可從建築側面繞行。

戶外共用 HDR 天空與時段光照。中央廣場的間接光以兩次漫反射預先計算，雨後水窪以鏡面相機即時繪製。這兩項效果會在離開廣場時逐漸淡出。

## 重新建置

使用 Node.js 22 與 Python 3。在網站原始碼目錄執行下列命令，然後開啟 [本機網站](http://127.0.0.1:8000/)。

```sh
npm ci
npm run build:web
python3 -m http.server 8000 --bind 127.0.0.1
```

若更改廣場或植栽模型，在建置前執行 `npm run bake` 重算光照。執行 `npm run build` 可將同一款遊戲連同資源內嵌至 `Fuxing.html`，供離線直接開啟。測試使用 Python Playwright 與 Chromium。

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
npm test
```

[Three.js](licenses/Three.txt) 與 [three-mesh-bvh](licenses/ThreeMeshBVH.txt) 的授權隨附於專案。HDR 天空使用 Poly Haven 的 [Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 與 [Industrial Sunset](https://polyhaven.com/a/industrial_sunset_puresky)。鋪面、草地、樹皮、外牆與天空素材依 [CC0](https://polyhaven.com/license) 使用。
