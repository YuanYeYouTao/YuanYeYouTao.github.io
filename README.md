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

把 `draft` 改為 `false` 即可發佈。首頁會顯示最近兩篇，日誌、標籤與 RSS 同步生成。原本的開站短文與 Yuki 初版介紹可在 Git 歷史中查閱。

### 閱讀與書籤

- 中文內文使用 Noto Serif TC，英文及夾在中文裡的拉丁字母使用 Crimson Pro。標題與內文分檔，英文長文中的箭頭和下標不會要求下載中文字型。選單和日期沿用像素字，公式和程式碼有各自的排版。
- 按閱讀工具列的「Aa」可調整字級，設定由兩個語言共用。閱讀到一半會自動保存進度。首頁的「繼續閱讀」回到上次的位置，讀到文末會清除這篇的進度。
- 輕點段落再按書籤或連結圖示，即可記下或複製該段位置。捲動之後，目標會跟隨閱讀線。手動書籤和進度分開保存在此瀏覽器，書籤不會因為讀完而消失。從日誌列表的書籤數量可以直接打開摘錄。
- 文章的段落錨點依內容產生，插入前文不影響原有連結。改寫該段可能使舊連結失效，找不到的書籤會在下次增刪時清理。

## 湖畔的四季

依訪客裝置的當地月份選圖。三至五月為春天，六至八月為夏天，九至十一月為秋天，其餘為冬天。按箭頭或在風景上左右滑動可以換季，點季節名稱可選「跟隨日期」。手動選擇在站內切頁時保留，重新載入回到自動。點提燈或「看風景」暫時隱藏介面，按左右鍵仍可換季，輕點畫面或按 Esc 返回。

光線每分鐘依本地時間更新，不取用定位。清晨和傍晚的色溫、深夜的窗燈和倒影由 src/scripts/almanac.ts 與 src/styles/lake.css 控制。四季共用一套湖岸座標。人物是靜態插畫。流星、飄雪、花瓣等畫在獨立的低解析度畫布上。輕觸天空可讓一顆星落入湖中，點水面會激起漣漪。離開首屏、打開相機或切到背景時暫停，開啟減少動態效果後，特殊天象保留靜止畫面。

- 7 月 23 日，Yuki 第一次提交程式碼的日子，天空會出現一組 Y 形的星。
- 8 月 12 日晚間七點到隔天清晨五點，流星會成群出現。
- 12 月 31 日晚間八點到元旦清晨五點，有跨年煙火。

點「留影」打開湖畔明信片，選擇季節、時刻，寫下一句話，再將 1600 × 1000 的 PNG 存到裝置。日期取自訪客的本地日曆。取景不會切換首頁的季節，文字與圖檔都在瀏覽器內處理。第一次選到某個季節時需要載入對應風景。

音樂預設關閉，第一次按下播放才載入。音樂盒在本機保留曲目與音量。

## 風吹過草原

在湖畔選「遊玩 Yuki」進入[中文版](https://yuanyeyoutao.github.io/play/)或[英文版](https://yuanyeyoutao.github.io/en/play/)。A、D 移動，空白鍵跳躍，J 連斬，K 冰槍，L 閃避，滿 SP 時按 I 施放雪華。按 P 或點暫停鍵可以調整配樂音量、繼續遊戲或回到湖畔。

手機橫放或直放都能玩。左手按住方向鍵滑動換向，滑到中央停下。右手按住「斬」連擊，也可以從跳躍滑到斬擊或閃避。滿 SP 後點按發亮的「雪華」施放大招，滑過不會觸發。暫停選單可以對調跳躍與閃避的位置，瀏覽器會記住這個選擇。

遊戲入口在 `src/pages/[...locale]/play.astro`。首頁不預取遊戲。兩種語言共用一份圖像包，進入遊戲後優先載入。畫面就緒後才在背景讀取 AAC 配樂，首次操作時開始播放。只有 AAC 載入或解碼失敗才會讀取 Ogg。音量、暫停和循環銜接由 Web Audio 控制。

`src/game/meadow.assets.json` 是建置用的原始素材，瀏覽器不會下載它。`npm run dev` 和 `npm run build` 先執行 `scripts/meadow/build.mjs`，產出兩種遊戲配樂包。圖像包 `src/game/generated/meadow-visuals.pack` 隨倉庫保存。素材或繪製程式變動時，建置會用本機 Chrome 重畫六層景物、角色的 32 幀動作與殘影、桌面狀態列和觸控按鍵圖示。怪物保留原始 PNG 色彩描述。更新圖像時請一起提交產出的圖像包。戰鬥、握劍、粒子與視差位移仍在 `src/game/` 即時計算，模擬步長為 1/120 秒。

本機執行 `npm run preview` 後，另開終端執行 `npm run test:meadow`。測試使用 Chrome 檢查配樂延遲時的操作、備用格式、雙指攻擊、滑動換向、移動中暫停、恢復和重開，將截圖和請求記錄存入 `.astro/meadow-check/`。安裝 Playwright WebKit 後可另跑 `npm run test:meadow -- --webkit`，兩者都會確認圖像包只下載一次。也可以用 `npm run test:meadow -- https://yuanyeyoutao.github.io` 驗證發布版本。

## 作品與素材

作品文字、連結與展示順序在 src/works.ts。首頁的四張作品插畫合在 public/art/portfolio.webp，依作品 ID 確定取景位置。首頁的文章封面和作品插畫靠近畫面時才載入。展示圖放在 public/works/，動圖由訪客點選後載入。下列圖片直接取自各專案的公開展示目錄，附帶授權文件同放在 public/works/。

- [Yuki Desktop](https://github.com/Institute-of-Agent-Life/Yuki-Desktop/tree/main/img/showcase) 的對話和工作詳情，以及 [meniscus-glass](https://github.com/YuanYeYouTao/meniscus-glass/tree/main/docs/media) 的元件、滑桿和融合示範，見 Yuki-Contributors-LICENSE.txt。
- [SeekTTY](https://github.com/Hilbert-beinghappy/seektty/tree/main/assets) 的程式碼、深色及淺色介面，見 seektty-LICENSE.txt。
- [網易雲音樂 MCP](https://github.com/YuanYeYouTao/netease-music-mcp) 以本機範例說明工具的用途，不連線查詢音樂帳戶。[hello-2004](https://github.com/YuanYeYouTao/hello-2004) 的 47 格由原始提交日期重現。

液態玻璃的互動示範在 src/components/GlassDemo.astro，使用 meniscus-glass 的 Clear 折射曲線取樣靜態條紋。可以拖曳、觸控或用鍵盤操作。在同一個作品區切換到原始截圖與錄影。

### 更新本機字型

新增中文文章或修改介面後，在專案根目錄執行 `uv run scripts/book-fonts.py`，將產出的 WOFF2 一起提交。第一次會從固定版本的 Google Fonts 取得 Noto Serif TC 原檔並快取在 .astro。日常建置和部署直接使用倉庫內的字型。若有新字尚未收錄，會使用裝置上的宋體或襯線體。

介面使用 Ark Pixel 的字型子集 ark-ui.woff2，遇到其他字元會回退至完整字型。新增常用的介面文字後可在專案根目錄執行以下指令更新子集。

```sh
find src -type f \( -name '*.astro' -o -name '*.ts' \) -exec cat {} + > .astro/interface.txt
uvx --from 'fonttools[woff]' pyftsubset public/fonts/ark.woff2 --text-file=.astro/interface.txt --unicodes=U+0020-007E --flavor=woff2 --output-file=public/fonts/ark-ui.woff2
```

## 創作與授權

- 〈風吹過草原〉使用 [HI-TIME / Tomo](http://raineru03.web.fc2.com/) 的怪物圖像和 [ユーフルカ（YouFulca）作曲的〈Beast From Hell〉](https://youfulca.com/2022/08/14/boss_beast-from-hell/)。圖像與配樂僅供遊戲使用，請勿拆出轉載。其他用途請查看[圖像使用規定](http://raineru03.web.fc2.com/page002.html)與[音樂使用規定](https://youfulca.com/kiyaku_jp/)。
- 第二篇日誌封面與四幅作品配圖是為本站生成的像素插畫。兩篇日誌的英文版含各自的圖說。

- 四季湖畔與書房為 AI 輔助繪製的《神之天平》同人插畫。角色參考 [KEIZO](https://www.keizo.games/astlibra-revision) 與 [ASTLIBRA Revision](https://en.astlibrarevision.com/) 的官方美術。花田圖沿用[個人 GitHub 首頁](https://github.com/YuanYeYouTao/YuanYeYouTao/blob/main/ART.md)。作品與角色的相關權利屬於原作者，本站為個人網站。
- 〈追憶の海〉由 [Neosold.（神庭 Neon）](https://melodisk-her.amebaownd.com/) 作曲。本個人網站使用作者在 [SAMPLES](https://melodisk-her.amebaownd.com/pages/748841/samples) 提供的版本，依[使用規定](https://melodisk-her.amebaownd.com/pages/749026/readme)在本站託管作為背景音樂。請勿作為素材轉載或直接連結音檔。其他用途請至作者網站查閱條款。
- 〈The Long Way Home〉為本站原創 6/8 拍配樂，由 Web Audio 合成，隨季節調整音高、速度與音色。
- 字型使用 [Noto Serif TC](https://github.com/google/fonts/tree/main/ofl/notoseriftc)、[Ark Pixel](https://github.com/TakWolf/ark-pixel-font) 12px 繁體、[Jersey 10](https://fontsource.org/fonts/jersey-10) 與 [Crimson Pro](https://fontsource.org/fonts/crimson-pro)。SIL Open Font License 隨檔案保存在 `public/fonts/`。
