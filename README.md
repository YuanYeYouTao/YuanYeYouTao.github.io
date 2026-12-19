# 远野 · YuanYeYouTao

[首页](https://yuanyeyoutao.github.io/) · [日志](https://yuanyeyoutao.github.io/blog/) · [RSS](https://yuanyeyoutao.github.io/rss.xml)

Astro 静态网站。使用 Node.js 22，推送至 `main` 后由 GitHub Actions 构建并部署到 GitHub Pages。网站不依赖线上字体服务或后端。

## 本地预览

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## 中英文与写作

中文网址保持不变，英文放在 [/en/](https://yuanyeyoutao.github.io/en/)。页面共用 `src/pages/[...locale]/`。两份 RSS 分别位于 [中文](https://yuanyeyoutao.github.io/rss.xml) 和 [英文](https://yuanyeyoutao.github.io/en/rss.xml)，各自只收录本语言的文章。

文章以同名的两份 Markdown 配对，中文在 `src/content/blog/`，英文在 `src/content/blog/en/`。翻译时保留标题、段落、清单、图表和代码区块的顺序。读者从目录切换语言时，浏览器会取译文对应区块的永久链接。各语言分别保留阅读进度。标签若使用不同名称，请在 `src/i18n.ts` 登记两种写法。

文件名会成为网址的一部分。可用 `author` 指定文章署名，首页、文章页与 RSS 会一并显示。文章可使用 KaTeX。封面放在 `public/art/`，在 frontmatter 加入 `cover` 即可。不指定封面时，阅读页会使用当季风景。

```yaml
---
title: 文章标题
description: 一句话摘要
pubDate: 2026-12-18
tags: [开发笔记]
draft: true
---
```

把 `draft` 改为 `false` 即可发布。首页会显示最近两篇，日志、标签与 RSS 同步生成。原本的开站短文与 Yuki 初版介绍可在 Git 历史中查阅。

### 阅读与书签

- 中文内文使用 Noto Serif SC，英文及夹在中文里的拉丁字母使用 Crimson Pro。标题与内文分档，英文长文中的箭头和下标不会要求下载中文字体。选单和日期沿用像素字，公式和代码有各自的排版。
- 按阅读工具列的「Aa」可调整字级，设置由两个语言共用。阅读到一半会自动保存进度。首页的「继续阅读」回到上次的位置，读到文末会清除这篇的进度。
- 轻点段落再按书签或链接图示，即可记下或复制该段位置。滚动之后，目标会跟随阅读线。手动书签和进度分开保存在此浏览器，书签不会因为读完而消失。从日志列表的书签数量可以直接打开摘录。
- 文章的段落锚点依内容产生，插入前文不影响原有链接。改写该段可能使旧链接失效，找不到的书签会在下次增删时清理。

## 湖畔的四季

依访客设备的当地月份选图。三至五月为春天，六至八月为夏天，九至十一月为秋天，其余为冬天。按箭头或在风景上左右滑动可以换季，点季节名称可选「跟随日期」。手动选择在站内切页时保留，重新加载回到自动。点提灯或「看风景」暂时隐藏界面，按左右键仍可换季，轻点画面或按 Esc 返回。

光线每分钟依本地时间更新，不取用定位。清晨和傍晚的色温、深夜的窗灯和倒影由 src/scripts/almanac.ts 与 src/styles/lake.css 控制。四季共用一套湖岸座标。人物是静态插画。流星、飘雪、花瓣等画在独立的低分辨率画布上。轻触天空可让一颗星落入湖中，点水面会激起涟漪。离开首屏、打开相机或切到背景时暂停，开启减少动态效果后，特殊天象保留静止画面。

- 7 月 23 日，Yuki 第一次提交代码的日子，天空会出现一组 Y 形的星。
- 8 月 12 日晚间七点到隔天清晨五点，流星会成群出现。
- 12 月 31 日晚间八点到元旦清晨五点，有跨年烟火。

点「留影」打开湖畔明信片，选择季节、时刻，写下一句话，再将 1600 × 1000 的 PNG 存到设备。日期取自访客的本地日历。取景不会切换首页的季节，文字与图片文件都在浏览器内处理。第一次选到某个季节时需要加载对应风景。

音乐默认关闭，第一次按下播放才加载。音乐盒在本机保留曲目与音量。

## 星海刻痕 · 北线夜车

[中文](https://yuanyeyoutao.github.io/play/) · [English](https://yuanyeyoutao.github.io/en/play/) · [游戏剧本，含剧透](docs/star-sea/星海刻痕-游戏剧本.md)

打烊时，隔壁停运七年的售票口吐出一张票。北线九号列车即将进站。Ice 接到一个电话，车上的妹妹问她怎么还在外面淋雨。

- 六章共 30 张地图。A、D 左右走到路尽头换图。首领守住出口，普通关卡可以赶路。想收集装备就试着点灯、追猎金印、护送小猫或限时冲过地火。超时还能继续。沿途 24 个宝箱各加 2 点生命上限，六处支路各有一个藏着 5 点生命上限的宝箱。每收集五份金色见闻再加 4 点。
- 每章第一张图的起点有路牌。按 E 或点提示进镇，休息、买药、替客人做饮料，或找镇民聊几句。战斗和倒计时会停在进镇前那一刻。小店的六份订单也能在菜单中查看。每章第一张图再往右走，有一处可以进入的建筑。
- 空格轻点小跳，长按高跳，空中再按一次二段跳。S 或 ↓ 下穿。按住 J 移动连斩，W 朝上，空中按 S 下劈，L 闪避。初始剑和十件武器各有轮廓和出招差异。1–4 或点击下方图标直接施法，Q 切换、K 施法，U 切换奥义，满 SP 时按 I 施放。H 喝红药，B 喝蓝药。P 暂停，R 重试。
- 手机上，左手滑动换向，右手按住斩击，跳跃键下滑穿过平台。暂停时可对调跳跃和闪避。点击药瓶用药，在装备页选法术。地上的饭团、蓝瓶、火羽、翡翠盾、风翼和猫铃在当前地图生效。
- 装备共五套，分武器、防具、护符三栏，凑齐同套两件或三件可获加成。打怪和初次达成关卡目标能拿金币，武器药铺可把穿戴中的单件装备强化至 +5。升级跟随物品。重复通关可继续攒钱，战败读档不会退还已经使用的药品。
- 主线首次抵达时触发，支线由玩家交谈触发。手记可重读对白。第五章起，打碎外壳后松开斩击键，带一盏灯上车。每张地图可接一座小镇，收剑时回复 25 SP。
- 中英文共用当前浏览器的 `yuki:star-sea:2`。战斗按地图、对话按页续读。同一来源的旧版 `:1` 装备、技能和收集品会在首次游玩时带入，剧情从头开始。原存档保留。网站和下载的 HTML 存档独立。部分浏览器限制本地文件存储。
- 中英文剧本在 `src/game/star-sea/`。两版的发言顺序和选择位置保持一致，方便在任意对白处切换语言。改剧本时同时更新前情、手记与阅读版。

### 素材与加载

游戏入口在 `src/pages/[...locale]/play.astro`，首页不预取游戏。首次进入只需主图像包、页面与程序。首次操作才读取 AAC 配乐，无法加载或解码时改用 Ogg。第一关首次击倒敌人后才预取其余场景与怪物，后续关卡的存档会一并加载两个图像包。初次进入时夜车封面与图像包并行加载，直接续玩时不预取封面。

`src/game/meadow.assets.json` 是构建用的原始素材，浏览器不会下载它。`npm run dev` 和 `npm run build` 会执行 `scripts/meadow/build.mjs`，构建配乐并核对主图像包。主图像来源或绘制程序有变动时，构建会用本机 Chrome 重画六层景物、Yuki 的 32 帧动作、状态栏与按键图示，加入同伴跑步、角色头像、场景道具、装备和技能等图集。状态栏与对话共用 `faces.webp` 的 Yuki 肖像。残影在游戏中按需生成。更新时请一起提交 `src/game/generated/meadow-visuals.pack`。

`src/game/generated/meadow-shores.pack` 内含本站四幅插画的场景取景、公版线稿、首关之后才用到的十四种怪物和八张首领素材。只有来源更新时才需执行 `node scripts/meadow/shores.mjs` 重建并提交。一般构建直接使用已打包的文件。地形与平台共用 `src/game/ledges.mjs` 的落点，`regions.mjs` 在进入关卡时绘制本关材质，战斗和动作以 1/120 秒步长更新。

执行 `npm run build` 后，可用 `npm run export:game` 在 `.astro/Yuki-Scars-of-the-Star-Sea.html` 产生单文件离线版。把文件储存到电脑，直接用浏览器开启，在暂停画面左上角切换语言。存档随浏览器与文件位置，和网站各自独立。导出会计入两种配乐与内嵌编码，验证总大小小于 10,000,000 字节。

### 浏览器验收

本机执行 `npm run preview` 后，在另一个终端执行以下测试。也可在指令末尾加上站点网址，例如 `npm run test:journey -- https://yuanyeyoutao.github.io`。

- `npm run test:meadow` 和 `npm run test:meadow -- --webkit` 验证配乐延迟与备用格式、暂停、恢复和重开。Chrome 另测双指攻击与滑动换向。产物在 `.astro/meadow-check/`。
- `npm run test:supplies` 在浏览器中从指定关卡的起点跑跳拾取六种道具，检查拾取后的闪避、攻击与计时效果结束后的画面更新。第一关和第五关都会拾取火羽。可加上 `-- --webkit` 或指定离线版的 `file://` 网址，产物在 `.astro/supplies/`。
- `npm run test:escape` 可加 `-- --webkit`，在五张限时地图上验证火柱伤害、满血超时、正常换图与准时抵达的装备奖励。纪录和截图在 `.astro/escape/`。
- `npm run test:hollows` 和 `npm run test:hollows -- --webkit` 从六个地区的入口出发，验证原路返回、纵向镜头跟随、支路宝箱、按键与触屏开箱、上层出口。产物在 `.astro/hollows/`。
- `npm run test:journey` 和 `npm run test:journey -- --mobile` 用 Chrome 操作中文版桌面和英文手机版。测试从头通关，不写入角色状态或存档。逐关数据、重载、点餐与结局截图在 `.astro/journey/`。
- `npm run test:orders` 覆盖旧存档迁移、三份不同早餐和结局回读。可在 `--` 后加 `--webkit` 或指定离线文件 URL。
- `test:town`、`test:market`、`test:cafe`、`test:armory`、`test:weapons`、`test:magic`、`test:rush`、`test:railway` 和 `test:harbour` 分别验证进镇、交易、小店、换装、刀法、施法、连续攻击、列车和接灯。各脚本使用浏览器操作并保存截图或运行数据。
- `npm run test:hans -- http://127.0.0.1:4321` 检查非游戏页面、字体、旧书签、语言切换和 RSS。历史章节链接通过 `src/published-anchors.json` 保留。新增段落继续根据内容生成链接。
- `npm run test:budget -- http://127.0.0.1:4321 after` 记录首屏资源、续玩和第 1、29、30 关的帧回调，结果在 `.astro/budget/after/`。原生帧间隔和手动步进分开记录。

## 作品与素材

作品文字、链接与展示顺序在 src/works.ts。首页的四张作品插画合在 public/art/portfolio.webp，依作品 ID 确定取景位置。首页的文章封面和作品插画靠近画面时才加载。展示图放在 public/works/，动图由访客点击后加载。下列图片直接取自各项目的公开展示目录，附带授权文件同放在 public/works/。

- [Yuki Desktop](https://github.com/Institute-of-Agent-Life/Yuki-Desktop/tree/main/img/showcase) 的对话和工作详情，以及 [meniscus-glass](https://github.com/YuanYeYouTao/meniscus-glass/tree/main/docs/media) 的元件、滑杆和融合示范，见 Yuki-Contributors-LICENSE.txt。
- [SeekTTY](https://github.com/Hilbert-beinghappy/seektty/tree/main/assets) 的代码、深色及浅色界面，见 seektty-LICENSE.txt。
- [网易云音乐 MCP](https://github.com/YuanYeYouTao/netease-music-mcp) 以本机范例说明工具的用途，不连线查询音乐帐户。[hello-2004](https://github.com/YuanYeYouTao/hello-2004) 的 47 格由原始提交日期重现。

液态玻璃的互动示范在 src/components/GlassDemo.astro，使用 meniscus-glass 的 Clear 折射曲线取样静态条纹。可以拖曳、触屏或用键盘操作。在同一个作品区切换到原始截图与录影。

### 更新本机字体

新增中文文章或修改界面后，在项目根目录执行 `uv run scripts/book-fonts.py`，将产出的 WOFF2 一起提交。第一次会从固定版本的 Google Fonts 取得 Noto Serif SC 源文件并缓存在 .astro。日常构建和部署直接使用仓库内的字体。若有新字尚未收录，会使用设备上的宋体或衬线体。

这条命令同时更新 Ark Pixel 简体界面子集。已发布的繁体路径和锚点仍然有效。

## 创作与授权

- 首领图像取自[無料モンスター素材屋 ～商用OKの敵キャラ立ち絵フリー素材～](https://xn--zckm7hwc3bw468bgeql23b.jp)，经裁切、分层、调色与压缩。原站说明部分使用生成式 AI，完整条件见 [BOSS-LICENSE.txt](scripts/meadow/BOSS-LICENSE.txt)，离线版的暂停画面也有完整条款和来源链接。
- 六座建筑、场景地标、夜车封面、角色头像、村民、同伴动作与道具图集使用生成式工具辅助制作。洞窟以既有场景图层及图集组成，与地上地形共用跳跃与落地判定。
- 〈星海刻痕〉使用 [HI-TIME / Tomo](https://raineru03.web.fc2.com/) 的怪物图像和 [ユーフルカ（YouFulca）作曲的〈Beast From Hell〉](https://youfulca.com/2022/08/14/boss_beast-from-hell/)。图像与配乐仅供游戏使用，请勿拆出转载。其他用途请查看[图像使用规定](https://raineru03.web.fc2.com/page002.html)与[音乐使用规定](https://youfulca.com/kiyaku_jp/)。
- 游戏中的帆船取材自 Pearson Scott Foresman 的公版线稿 [Square-rigged](https://commons.wikimedia.org/wiki/File:Square-rigged_%28PSF%29.svg)，灯塔取材自 [Lighthouse1](https://commons.wikimedia.org/wiki/File:Lighthouse1.png)。Ice、Diana 与结局合照依站主提供的三人图重新绘制，同伴、合照和补给图示使用 AI 辅助。
- 第二篇日志封面与四幅作品配图是为本站生成的像素插画。两篇日志的英文版含各自的图说。

- 四季湖畔与书房为 AI 辅助绘制的《神之天平》同人插画。角色参考 [KEIZO](https://www.keizo.games/astlibra-revision) 与 [ASTLIBRA Revision](https://en.astlibrarevision.com/) 的官方美术。花田图沿用[个人 GitHub 首页](https://github.com/YuanYeYouTao/YuanYeYouTao/blob/main/ART.md)。作品与角色的相关权利属于原作者，本站为个人网站。
- 〈追憶の海〉由 [Neosold.（神庭 Neon）](https://melodisk-her.amebaownd.com/) 作曲。本个人网站使用作者在 [SAMPLES](https://melodisk-her.amebaownd.com/pages/748841/samples) 提供的版本，依[使用规定](https://melodisk-her.amebaownd.com/pages/749026/readme)在本站托管作为背景音乐。请勿作为素材转载或直接链接音档。其他用途请至作者网站查阅条款。
- 〈The Long Way Home〉为本站原创 6/8 拍配乐，由 Web Audio 合成，随季节调整音高、速度与音色。
- 字体使用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)、[Ark Pixel](https://github.com/TakWolf/ark-pixel-font) 12px 简体、[Jersey 10](https://fontsource.org/fonts/jersey-10) 与 [Crimson Pro](https://fontsource.org/fonts/crimson-pro)。SIL Open Font License 随文件保存在 `public/fonts/`。
