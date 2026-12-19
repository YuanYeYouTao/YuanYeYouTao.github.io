import { GITHUB } from './consts';
import { localPath } from './i18n';

const institute = 'https://github.com/Institute-of-Agent-Life/';
const tty = 'https://github.com/Hilbert-beinghappy/seektty';
const glass = GITHUB + '/meniscus-glass';

export type Example = [label: string, file: string, alt: string, motion?: boolean];

interface Work {
  id: string;
  name: string;
  kind: string;
  short: string;
  body: string[];
  links: [string, string][];
  examples?: Example[];
}

export function getWorks(en: boolean): Work[] {
  return [
    {
      id: 'yuki',
      name: 'Yuki',
      kind: 'Social AI Agent',
      short: en ? 'Living with the same agent over time' : '和同一个 Agent 长久相处',
      body: en
        ? [
            'All I wanted was a bot in our QQ group chat that could remember what we talked about yesterday. With dozens of people talking at once, I spent ages just figuring out when she should chime in.',
            'These days I ask Yuki to bring in Claude and Codex to work on things together. We might change the subject halfway through or move the conversation to Telegram. When I come back, I want to be able to ask “So what happened?” and have her know which thread I mean.',
            'I wonder how much we’ll be able to leave unsaid after a year of working together.',
          ]
        : [
            '最初，我只想让 QQ 群里的 bot 记得昨天聊过什么。后来发现，在几十个人一起说话的时候，光是判断该不该接话，就够我琢磨很久。',
            '现在我会请 Yuki 找 Claude 和 Codex 一起做事。中途可以聊别的，也可以换到 Telegram。等我再问“后来呢？”，我希望她知道我指的是哪件事。',
            '我还想知道，假如我们一起工作了一年，有多少事可以不说就懂？',
          ],
      links: [
        ['Yuki', GITHUB + '/Yuki'],
        [en ? 'Desktop' : '桌面端', institute + 'Yuki-Desktop'],
        [en ? 'Group chat logic' : '群聊参与机制', institute + 'Yuki-Semantic-Participation'],
        [en ? 'Dev journal' : '开发日志', localPath('/blog/yuki-dev-journey/', en)],
      ],
      examples: [
        [
          en ? 'Conversation' : '对话',
          'conversation-dark.webp',
          en
            ? 'Organizing interview notes in a chat with Yuki Desktop'
            : 'Yuki Desktop 里的一段访谈笔记整理对话',
        ],
        [
          en ? 'Task details' : '工作详情',
          'work-detail.webp',
          en
            ? 'Task steps and results open alongside the conversation'
            : '对话旁展开工作详情，查看执行步骤和产出',
        ],
      ],
    },
    {
      id: 'meniscus-glass',
      name: 'meniscus-glass',
      kind: 'React · Chromium · Electron',
      short: en ? 'Recreating Liquid Glass refraction on the web' : '把原生液态玻璃的折射带到网页上',
      body: en
        ? [
            'The hardest part of getting glass right is the rim. Take a straight line in the background. Which way should it bend as it meets the edge? How much should it shrink?',
            'I put SwiftUI controls and their web counterparts against the same background and compared the refraction, tint and highlights pixel by pixel. I saved the measurements in a table of material properties and built the lens with SVG filters and CSS. Watch the stripes bend the instant the slider is pressed.',
          ]
        : [
            '一块玻璃最难模仿的地方，是边缘那一圈。背景里一条笔直的线，到了这里会弯向哪里？又会被压缩多少？',
            '我把 SwiftUI 和网页上的组件摆在同一张底图上，逐像素比较折射、色调和边光。量出来的数据写进材质表，再用 SVG 滤镜和 CSS 做出透镜。试着看滑块被按下的瞬间，后面的斜线会跟着弯起来。',
          ],
      links: [
        [en ? 'Source' : '源代码', glass],
        [en ? 'Compare with SwiftUI' : '和原生并排看', glass + '#和原生并排'],
      ],
      examples: [
        [
          en ? 'Overview' : '组件展示',
          'hero.webp',
          en
            ? 'An iPhone home screen and a Mac desktop recreated with meniscus-glass'
            : 'meniscus-glass 模拟的 iPhone 主屏幕和 Mac 桌面',
        ],
        [
          en ? 'Slider demo' : '播放滑块',
          'slider.webp',
          en ? 'Stripes bend under a glass slider as it moves' : '拖动滑块时，玻璃透镜折射底下的条纹',
          true,
        ],
        [
          en ? 'Fusion demo' : '播放融合',
          'fusion.webp',
          en ? 'Two pieces of glass move together, merge and separate' : '两块玻璃靠近、融合，再分开',
          true,
        ],
      ],
    },
    {
      id: 'seektty',
      name: 'SeekTTY',
      kind: 'Open source · TUI',
      short: en ? 'A terminal interface for DeepSeek Harness' : '为 DeepSeek Harness 做一套终端界面',
      body: en
        ? [
            'My first contribution to SeekTTY had to do with the Esc key. Say you search the settings, open a result and start editing a field. Where should Esc take you?',
            'I made Esc go back one level at a time, keeping the search query and cursor right where you left them. Later I worked with the team on laying out long conversations and streaming output from subagents. I also shipped v1.3.0.',
          ]
        : [
            '我参与维护 SeekTTY，是从一个 Esc 键开始的。想象你在设置里搜索，打开一项，又进去改一个字段。这时候按 Esc，应该回到哪里？',
            '我把返回改成一次退一层，连上一层的搜索词和光标也一起保留。后来和团队一起处理长对话的排版、子代理的流式输出，也发布了 v1.3.0。',
          ],
      links: [
        [en ? 'Upstream' : '上游项目', tty],
        [en ? 'My first PR' : '我的第一个 PR', tty + '/pull/3'],
        ['v1.3.0', tty + '/releases/tag/v1.3.0'],
      ],
      examples: [
        [
          en ? 'Code' : '代码',
          'seektty-code-dark.png',
          en
            ? 'Tool calls and code changes in SeekTTY’s dark theme'
            : 'SeekTTY 深色界面的工具调用和代码差异',
        ],
        [
          en ? 'Dark' : '深色',
          'seektty-tui-dark.png',
          en ? 'SeekTTY start screen in dark mode' : 'SeekTTY 深色启动画面',
        ],
        [
          en ? 'Light' : '浅色',
          'seektty-tui.png',
          en ? 'SeekTTY start screen in light mode' : 'SeekTTY 浅色启动画面',
        ],
      ],
    },
    {
      id: 'netease-music-mcp',
      name: 'netease-music-mcp',
      kind: 'Python · MCP',
      short: en ? 'Giving agents access to playlists, albums and lyrics' : '让 Agent 读懂歌单、专辑和歌词',
      body: en
        ? [
            'A studio recording, a live performance and a cover can all share a title. Before I can talk to Yuki about a line in a song, she needs to find the version I’m listening to.',
            'This community toolkit returns small chunks of data from NetEase Cloud Music. Yuki can check the artist and album first, then look up the original lyrics, a translation or the romanization. The music stays in the player.',
          ]
        : [
            '同一个歌名可能有录音室版、现场版，还有翻唱。想跟 Yuki 聊某一句歌词，得先让她找到我正在听的那个版本。',
            '这套社区工具把网易云音乐的数据整理成小份的查询结果。Agent 可以先看歌手和专辑，确定版本后再读原文、翻译或罗马音。音乐留在播放器里。',
          ],
      links: [
        [en ? 'Source' : '源代码', GITHUB + '/netease-music-mcp'],
        [en ? 'Tool reference' : '工具说明', GITHUB + '/netease-music-mcp/blob/main/docs/tools.md'],
      ],
    },
  ];
}
