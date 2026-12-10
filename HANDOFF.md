# 交接筆記（2026-12-09）

## 目前狀態：v0.1.0 初步版，本機驗收通過，尚未發布
- 預覽：`python3 serve.py 8765` → http://127.0.0.1:8765/（不可直接雙擊 index.html）
- 已實測（無頭 Chromium）：首頁 3D、配色切換、島嶼對話框、五島測驗達標 → 證書下載、無 WebGL 備援、手機版、三年級示意＋數學小挑戰，皆無錯誤。
- 未實測：真實 GPU 效能、iOS Safari、音樂實際播放。

## 檔案地圖
| 要改什麼 | 檔案 |
|---|---|
| 站名、版號、授權、曲目、島嶼、教材、題庫 | `site/js/content.js` |
| 14 套配色 | `site/js/themes.js` |
| 3D 場景（島、人物、船、相機） | `site/js/scene.js` |
| 介面、進度、護照、證書、關於頁 | `site/js/app.js`、`site/index.html`、`site/css/style.css` |
| 音樂 / 徽章 | `site/audio/`、`site/img/emblem.png` |

## 待辦（依優先）
1. 補教材：照 `UNIT6` 結構新增其他年級（目前 1–5 年級與六年級其他課只有示意）。
2. 確認國語第十一課生字表：目前 15 字，「訂」是否為本課生字待查。
3. 決定預設曲目（目前預設「平安夜的奇蹟」，第二首 Gold and Velvet）。
4. 數學／自然／社會／藝術島內容為自編示意，請老師審稿。
5. 手機版島嶼偏小，可再調相機或改成分區導覽。
6. 發布：等你指定平台（GitHub / Cloudflare Pages 輸出 `site` / Vercel 已附 vercel.json）。
7. 每次改版：更新 `SITE.version` 與 `CHANGELOG.md`。

## 注意
- 教專與習作 PDF 是出版社著作，不放進專案（.gitignore 已排除），網站只放自編內容。
- 證書：發證者「萬城多學」，註明非官方認證；門檻 75%。
- 授權：CC BY-NC-SA 4.0；致謝只寫「謝教授」。
