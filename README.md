# 遠野 · YuanYeYouTao

[首頁](https://yuanyeyoutao.github.io/) · [日誌](https://yuanyeyoutao.github.io/blog/) · [RSS](https://yuanyeyoutao.github.io/rss.xml)

Astro 靜態網站。使用 Node.js 22，推送至 `main` 後由 GitHub Actions 建置並部署到 GitHub Pages。網站不依賴線上字型服務或後端。

## 本機預覽

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## 寫作

在 `src/content/blog/` 新增 Markdown，檔名會成為網址的一部分。文章可使用 KaTeX。封面放在 `public/art/`，在 frontmatter 加入 `cover` 即可。不指定封面時，閱讀頁會使用當季風景。

```yaml
---
title: 文章標題
description: 一句話摘要
pubDate: 2026-12-18
tags: [開發筆記]
draft: true
---
```

把 `draft` 改為 `false` 即可發佈。首頁會顯示最近三篇，日誌、標籤與 RSS 同步生成。原本的開站短文與 Yuki 初版介紹可在 Git 歷史中查閱。

## 湖畔的四季

預設依訪客裝置的當地月份選圖。三至五月為春天，六至八月為夏天，九至十一月為秋天，其餘為冬天。左右箭頭可切換風景，點季節名稱可切回自動。手動選擇在站內切頁時保留，重新載入即回到自動。開啟減少動態效果時會停止飄落的粒子。

音樂預設關閉，第一次按下播放才載入。訪客可在音樂盒裡切歌或調整音量。閱讀進度只記在瀏覽器本機，按首頁的「繼續閱讀」可回到最新日誌上次讀到的章節。

## 創作與授權

- 四季湖畔與書房為 AI 輔助繪製的《神之天平》同人插畫。角色參考 [KEIZO](https://www.keizo.games/astlibra-revision) 與 [ASTLIBRA Revision](https://en.astlibrarevision.com/) 的官方美術。花田圖沿用[個人 GitHub 首頁](https://github.com/YuanYeYouTao/YuanYeYouTao/blob/main/ART.md)。作品與角色的相關權利屬於原作者，本站為個人網站。
- 〈追憶の海〉由 [Neosold.（神庭 Neon）](https://melodisk-her.amebaownd.com/) 作曲。本個人網站使用作者在 [SAMPLES](https://melodisk-her.amebaownd.com/pages/748841/samples) 提供的版本，依[使用規定](https://melodisk-her.amebaownd.com/pages/749026/readme)在本站託管作為背景音樂。請勿作為素材轉載或直接連結音檔。其他用途請至作者網站查閱條款。
- 〈The Long Way Home〉為本站原創 6/8 拍配樂，由 Web Audio 合成，隨季節調整音高、速度與音色。
- 字型使用 [Ark Pixel](https://github.com/TakWolf/ark-pixel-font) 12px 繁體、[Jersey 10](https://fontsource.org/fonts/jersey-10) 與 [Crimson Pro](https://fontsource.org/fonts/crimson-pro)。SIL Open Font License 隨檔案保存在 `public/fonts/`。
