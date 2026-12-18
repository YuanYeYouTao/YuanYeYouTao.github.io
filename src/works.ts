import { GITHUB } from './consts';
const institute = 'https://github.com/Institute-of-Agent-Life/';
const tty = 'https://github.com/Hilbert-beinghappy/seektty';
const glass = GITHUB + '/meniscus-glass';

export type Example = [label: string, file: string, alt: string];

interface Work {
  id: string;
  name: string;
  kind: string;
  short: string;
  body: string[];
  links: [string, string][];
  examples?: Example[];
}

export const works: Work[] = [
  {
    id: 'yuki',
    name: 'Yuki',
    kind: 'Social AI Agent',
    short: '和同一個 Agent 長久相處',
    body: [
      '最初，我只想讓 QQ 群裡的 bot 記得昨天聊過什麼。後來發現，在幾十個人一起說話的時候，光是判斷該不該接話，就夠我琢磨很久。',
      '現在我會請 Yuki 找 Claude 和 Codex 一起做事。中途可以聊別的，也可以換到 Telegram。等我再問「後來呢？」，我希望她知道我指的是哪件事。',
      '我還想知道，假如我們一起工作了一年，有多少事可以不說就懂？',
    ],
    links: [
      ['Yuki', GITHUB + '/Yuki'],
      ['桌面端', institute + 'Yuki-Desktop'],
      ['群聊參與機制', institute + 'Yuki-Semantic-Participation'],
      ['開發日誌', '/blog/yuki-dev-journey/'],
    ],
    examples: [
      ['對話', 'conversation-dark.webp', 'Yuki Desktop 裡的一段訪談筆記整理對話'],
      ['工作詳情', 'work-detail.webp', '對話旁展開工作詳情，查看執行步驟和產出'],
    ],
  },
  {
    id: 'meniscus-glass',
    name: 'meniscus-glass',
    kind: 'React · Chromium · Electron',
    short: '把原生液態玻璃的折射帶到網頁上',
    body: [
      '一塊玻璃最難模仿的地方，是邊緣那一圈。背景裡一條筆直的線，到了這裡會彎向哪裡？又會被壓縮多少？',
      '我把 SwiftUI 和網頁上的元件擺在同一張底圖上，逐像素比較折射、色調和邊光。量出來的數據寫進材質表，再用 SVG 濾鏡和 CSS 做出透鏡。試著看滑桿被按下的瞬間，後面的斜線會跟著彎起來。',
    ],
    links: [
      ['原始碼', glass],
      ['和原生並排看', glass + '#和原生并排'],
    ],
    examples: [
      ['元件展示', 'hero.webp', 'meniscus-glass 模擬的 iPhone 主畫面和 Mac 桌面'],
      ['播放滑桿', 'slider.webp', '拖動滑桿時，玻璃透鏡折射底下的條紋'],
      ['播放融合', 'fusion.webp', '兩塊玻璃靠近、融合，再分開'],
    ],
  },
  {
    id: 'seektty',
    name: 'SeekTTY',
    kind: 'Open source · TUI',
    short: '為 DeepSeek Harness 做一套終端介面',
    body: [
      '我參與維護 SeekTTY，是從一個 Esc 鍵開始的。想像你在設定裡搜尋，打開一項，又進去改一個欄位。這時候按 Esc，應該回到哪裡？',
      '我把返回改成一次退一層，連上一層的搜尋詞和游標也一起保留。後來和團隊一起處理長對話的排版、子代理的串流輸出，也發布了 v1.3.0。',
    ],
    links: [
      ['上游專案', tty],
      ['我的第一個 PR', tty + '/pull/3'],
      ['v1.3.0', tty + '/releases/tag/v1.3.0'],
    ],
    examples: [
      ['程式碼', 'seektty-code-dark.png', 'SeekTTY 深色介面的工具呼叫和程式碼差異'],
      ['深色', 'seektty-tui-dark.png', 'SeekTTY 深色啟動畫面'],
      ['淺色', 'seektty-tui.png', 'SeekTTY 淺色啟動畫面'],
    ],
  },
  {
    id: 'netease-music-mcp',
    name: 'netease-music-mcp',
    kind: 'Python · MCP',
    short: '讓 Agent 讀懂歌單、專輯和歌詞',
    body: [
      '同一個歌名可能有錄音室版、現場版，還有翻唱。想跟 Yuki 聊某一句歌詞，得先讓她找到我正在聽的那個版本。',
      '這套社群工具把網易雲音樂的資料整理成小份的查詢結果。Agent 可以先看歌手和專輯，確定版本後再讀原文、翻譯或羅馬音。音樂留在播放器裡。',
    ],
    links: [
      ['原始碼', GITHUB + '/netease-music-mcp'],
      ['工具說明', GITHUB + '/netease-music-mcp/blob/main/docs/tools.md'],
    ],
  },
];
