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

## 中英文與寫作

中文網址保持不變，英文放在 [/en/](https://yuanyeyoutao.github.io/en/)。頁面共用 `src/pages/[...locale]/`。兩份 RSS 分別位於 [中文](https://yuanyeyoutao.github.io/rss.xml) 和 [英文](https://yuanyeyoutao.github.io/en/rss.xml)，各自只收錄本語言的文章。

文章以同名的兩份 Markdown 配對，中文在 `src/content/blog/`，英文在 `src/content/blog/en/`。翻譯時保留標題、段落、清單、圖表和程式碼區塊的順序。讀者從目錄切換語言時，瀏覽器會取譯文對應區塊的永久連結。各語言分別保留閱讀進度。標籤若使用不同名稱，請在 `src/i18n.ts` 登記兩種寫法。

檔名會成為網址的一部分。可用 `author` 指定文章署名，首頁、文章頁與 RSS 會一併顯示。文章可使用 KaTeX。封面放在 `public/art/`，在 frontmatter 加入 `cover` 即可。不指定封面時，閱讀頁會使用當季風景。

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

依訪客裝置的當地月份選圖。三至五月為春天，六至八月為夏天，九至十一月為秋天，其餘為冬天。按箭頭或在風景上左右滑動可以換季，點季節名稱可選「跟隨日期」。手動選擇在站內切頁時保留，重新載入回到自動。點提燈或「看風景」暫時隱藏介面，按左右鍵仍可換季，輕點畫面或按 Esc 返回。

光線每分鐘依本地時間更新，不取用定位。清晨和傍晚的色溫、深夜的窗燈和倒影由 src/scripts/almanac.ts 與 src/styles/lake.css 控制。四季共用一套湖岸座標。人物是靜態插畫。流星、飄雪、花瓣等畫在獨立的低解析度畫布上。離開首屏或切到背景時暫停，開啟減少動態效果後，特殊天象保留靜止畫面。

- 7 月 23 日，Yuki 第一次提交程式碼的日子，天空會出現一組 Y 形的星。
- 8 月 12 日晚間七點到隔天清晨五點，流星會成群出現。
- 12 月 31 日晚間八點到元旦清晨五點，有跨年煙火。

音樂預設關閉，第一次按下播放才載入。音樂盒在本機保留曲目與音量。閱讀位置按段落或圖表存放在本機，首頁「繼續閱讀」可回到上次的位置。在文章目錄列可複製該位置的連結。段落錨點依內容產生，插入前文不影響既有連結，重寫該段可能改變錨點。

## 作品與素材

作品文字、連結與展示順序在 src/works.ts。展示圖放在 public/works/，動圖由訪客點選後載入。下列圖片直接取自各專案的公開展示目錄，附帶授權文件同放在 public/works/。

- [Yuki Desktop](https://github.com/Institute-of-Agent-Life/Yuki-Desktop/tree/main/img/showcase) 的對話和工作詳情，以及 [meniscus-glass](https://github.com/YuanYeYouTao/meniscus-glass/tree/main/docs/media) 的元件、滑桿和融合示範，見 Yuki-Contributors-LICENSE.txt。
- [SeekTTY](https://github.com/Hilbert-beinghappy/seektty/tree/main/assets) 的程式碼、深色及淺色介面，見 seektty-LICENSE.txt。
- [網易雲音樂 MCP](https://github.com/YuanYeYouTao/netease-music-mcp) 以本機範例說明工具的用途，不連線查詢音樂帳戶。[hello-2004](https://github.com/YuanYeYouTao/hello-2004) 的 47 格由原始提交日期重現。

介面使用 Ark Pixel 的字型子集 ark-ui.woff2，遇到其他字元會回退至完整字型。新增常用的介面文字後可在專案根目錄執行以下指令更新子集。

```sh
find src -type f \( -name '*.astro' -o -name '*.ts' \) -exec cat {} + > .astro/interface.txt
uvx --from 'fonttools[woff]' pyftsubset public/fonts/ark.woff2 --text-file=.astro/interface.txt --unicodes=U+0020-007E --flavor=woff2 --output-file=public/fonts/ark-ui.woff2
```

## 創作與授權

- 第二篇日誌的封面是為這篇文章生成的像素插畫。兩篇日誌的英文版含各自的圖說。

- 四季湖畔與書房為 AI 輔助繪製的《神之天平》同人插畫。角色參考 [KEIZO](https://www.keizo.games/astlibra-revision) 與 [ASTLIBRA Revision](https://en.astlibrarevision.com/) 的官方美術。花田圖沿用[個人 GitHub 首頁](https://github.com/YuanYeYouTao/YuanYeYouTao/blob/main/ART.md)。作品與角色的相關權利屬於原作者，本站為個人網站。
- 〈追憶の海〉由 [Neosold.（神庭 Neon）](https://melodisk-her.amebaownd.com/) 作曲。本個人網站使用作者在 [SAMPLES](https://melodisk-her.amebaownd.com/pages/748841/samples) 提供的版本，依[使用規定](https://melodisk-her.amebaownd.com/pages/749026/readme)在本站託管作為背景音樂。請勿作為素材轉載或直接連結音檔。其他用途請至作者網站查閱條款。
- 〈The Long Way Home〉為本站原創 6/8 拍配樂，由 Web Audio 合成，隨季節調整音高、速度與音色。
- 字型使用 [Ark Pixel](https://github.com/TakWolf/ark-pixel-font) 12px 繁體、[Jersey 10](https://fontsource.org/fonts/jersey-10) 與 [Crimson Pro](https://fontsource.org/fonts/crimson-pro)。SIL Open Font License 隨檔案保存在 `public/fonts/`。
