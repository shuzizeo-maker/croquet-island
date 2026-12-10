# 萬城多學跨領域學習島（v0.1.0）

3D 群島式國小跨領域學習網站。創作者：**萬城多學**。靈感來自謝教授。
授權：[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant)（教科書文字與圖片之著作權屬原出版者，不在此授權內）。

## 本機預覽
```bash
python3 serve.py 8765     # 然後開 http://127.0.0.1:8765/
```
純靜態網站、不需建置；請勿直接雙擊 index.html（ES module 需要 http）。

## 部署
只部署 `site/` 資料夾。
- **GitHub**：把整個專案推上去；可用 GitHub Pages（來源選 `/site` 需用 Actions，或直接把 `site/` 內容放在 `docs/`）。
- **Cloudflare Pages**：框架選 None，建置指令留空，輸出目錄 `site`。
- **Vercel**：Root 目錄用本專案，已附 `vercel.json`（outputDirectory: site），或把 Vercel 連到 Cloudflare／GitHub 的網址。

## 結構
- `site/js/content.js`：站名、版號、授權、曲目、島嶼、各年級教材與題庫（**之後新增教材改這裡**）
- `site/js/themes.js`：14 套配色
- `site/js/scene.js`：Three.js 場景；`site/js/app.js`：介面、進度、證書
- `site/audio/`：背景音樂；曲目在 `content.js` 的 `TRACKS` 新增一行即可
- `site/img/emblem.png`：萬城多學徽章（證書鋼印與站標）
- `site/vendor/`：Three.js 0.160.0（MIT）

## 內容規則
- 六年級上學期國語第十一課單元為自編導讀與練習，未轉載課文原文。
- 其他年級與科目為「示意」，提供教材後替換 `UNIT6`／新增 `UNIT{n}`。
- 證書由「萬城多學」發出，為網站內學習紀念，非官方學歷或教育部認證。

## 版本
見 `CHANGELOG.md`；版號在 `site/js/content.js` 的 `SITE.version`。
