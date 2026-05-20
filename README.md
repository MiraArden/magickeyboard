# Magic Keyboard ✦ 苜朝改版

**在线体验：[magickeyboard-olive.vercel.app](https://magickeyboard-olive.vercel.app)**

> 基于 [feross/magickeyboard.io](https://github.com/feross/magickeyboard.io) 二次创作。
> 每按一个键，字母就会从屏幕上弹落——这是原版的魔法。这个版本在此之上增加了声音、颜色、节奏与视觉彩蛋。

---

## 操作说明

| 按键 | 功能 | 提示音 |
| ------ | ------ | ------ |
| 任意字母 / 数字 | 弹出字母，触发当前音效 | — |
| `Enter` | 切换音效模式（循环） | 上扬 blip |
| `Space` | 切换颜色主题（循环） | 扫频 swoosh |
| `Tab` | 开启 / 关闭节奏游戏 | 上行 / 下行琶音 |
| `Esc` | 退出游戏 | — |

### 隐藏彩蛋（连续键入对应单词触发，再次键入关闭）

| 暗语 | 效果 | 说明 |
| ------ | ------ | ------ |
| `HEXBIN` | 六边形物理模式 | 字母变成彩色六边形砖块，本地生成无需联网 |
| `RAIN` | 雨落模式 | 字母从天降落，不受初速影响 |
| `FEROSS` | 旋转模式 | 每个字母高速自旋 |
| `SEMI` / `FLET` | 半脸模式 | 切换 DEFAULT 音效 + trololo 配乐 |
| `FIRE` | 烟花模式 | 每次按键爆发带尾迹的彩色烟花粒子 + 欢快背景音乐 |
| `MUZHAO` | 万花筒模式 | 8 扇形镜像万花筒 + 缓慢旋转 + glow 发光层，水晶琶音触发 |

> 各彩蛋模式互相隔离：激活新模式时，前一个音频模式自动停止并清场。

---

## 苜朝新增功能

### 1. Web Audio 合成钢琴

原版只有打字音效（`.mp3` 采样）。新版用 **Web Audio API** 实现了一个三谐波合成器：

- 基音：三角波（音色主体）
- 二次谐波：正弦波（增加泛音）
- 四次谐波：正弦波（高频细节）

每个音符有完整的 ADSR 包络，起音 6ms、衰减至自然消散约 1.4s，接近拨弦乐器的质感。音域覆盖 C3 — E6，共两个半八度。

### 2. 音效模式系统（Enter 切换）

| 模式 | 说明 |
| ------ | ------ |
| `DEFAULT` | 原版打字音效 |
| `NOTES` | 键盘钢琴——每个键固定对应一个音符，可以即兴演奏 |
| `TWINKLE` | 小星星，按任意键依次弹奏 |
| `BIRTHDAY` | 生日快乐歌 |
| `ODETOJOY` | 贝多芬《欢乐颂》 |
| `JASMINE` | 茉莉花 |

键盘映射（NOTES 模式）：

```text
Z X C V B N M        →  C3 D3 E3 F3 G3 A3 B3
A S D F G H J K L   →  C4 D4 E4 F4 G4 A4 B4 C5 D5
Q W E R T Y U I     →  E5 F5 G5 A5 B5 C6 D6 E6
1 2 3 4 5 6 7 8 9 0 →  C4 D4 E4 F4 G4 A4 B4 C5 D5 E5
```

### 3. 颜色主题系统（Space 切换）

9 种内置主题，通过 Canvas `hue-rotate` 对字母贴图进行实时着色，无需额外图片资源：

`DEFAULT` · `RAINBOW` · `RED` · `ORANGE` · `YELLOW` · `GREEN` · `CYAN` · `BLUE` · `PURPLE`

彩虹模式会根据按键在键盘上的位置自动分配不同色相，整个键盘形成渐变彩虹。

### 4. 节奏游戏模式（Tab）

按 `Tab` 进入游戏：字母气泡从屏幕顶端匀速落下，在落底前按下对应键即可得分。

- **评分**：命中 +10 分，连击数乘以加成
- **连击**：连续命中累计 Combo，错按归零
- **音符同步**：气泡按当前乐曲的音符顺序生成，命中时同步播放对应音符
- **Miss 反馈**：错误按键触发红色屏幕闪烁

### 5. 烟花模式（FIRE）

键入 `FIRE` 激活：每次按键从该键位置爆发彩色烟花，粒子带尾迹、受重力影响自然消散，同时播放欢快背景音乐。再次键入 `FIRE` 关闭。

### 6. 万花筒模式（MUZHAO）

键入 `MUZHAO` 激活：将物理引擎画面实时切割为 8 个扇形楔区，奇数扇区镜像翻转，叠加 screen 混合发光层、暗角渐变与中心光晕，整体以恒定角速度缓慢旋转，形成动态曼陀罗效果。再次键入 `MUZHAO` 关闭。

与烟花模式同时开启时，烟花粒子叠加在万花筒之上，效果更炸。

### 7. UI 音效系统

所有模式切换均配有 Web Audio 合成提示音，无需任何额外音频文件：

| 操作 | 音效设计 |
| ------ | ------ |
| `Enter` 切换音效模式 | 正弦波 700→1200Hz 上扬 blip |
| `Space` 切换颜色 | 噪声带通扫频 3500→180Hz swoosh |
| `Tab` 开始游戏 | C-E-G-C 上行 8bit 方波琶音 |
| `Tab` / `Esc` 结束游戏 | B-G-E-C-G 下行方波琶音 |
| `MUZHAO` 万花筒 | C5-E5-G5-C6-E6 五音水晶上行琶音 |

### 8. 本地六边形贴图

原版 HEXBIN 模式依赖外部域名 `hexb.in`（现已失效）。改版改为在运行时用 Canvas 本地生成 12 种径向渐变彩色六边形贴图，完全离线可用。

### 9. 界面调整

- 右上角**简洁状态栏**：实时显示当前音效模式与颜色主题，游戏时自动隐藏
- 左上角署名：保留原作者 Feross 链接，下方标注 `+苜朝` 表示二创
- 操作提示常驻底部，首次按键后自动隐藏

---

## 本地运行

```bash
npm install
npm run build   # browserify 打包
npm run serve   # 在 localhost:4000 提供服务
```

> 推荐用 `npx http-server static -p 4000 -c-1` 替代内置 `serve` 命令，
> 可避免 ecstatic 4.x 在根路径上的 302 重定向 bug。

---

## 致谢

本项目基于 **Feross Aboukhadijeh** 的开源作品 [magickeyboard.io](https://github.com/feross/magickeyboard.io)。

Feross 用 matter-js 把一个键盘变成了物理游乐场——字母弹跳、六边形碎裂、雨滴落下，这些都是他的创造。没有这个原版，这里什么都不会存在。

原项目灵感来自 Philippe Dubost 的一个 GIF，Feross 看到后把它变成了真正可以玩的东西，他的故事在[这里](https://cargocollective.com/philippedubost/MAGIC-KEYBOARD-1)。

原项目遵循 **MIT License**，本改版同样以 MIT 协议发布，欢迎继续二创。

---

Magic Keyboard · 苜朝改版 · MIT License
