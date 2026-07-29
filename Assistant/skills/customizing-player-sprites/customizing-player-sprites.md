---
name: customizing-player-sprites
description: >-
  ALWAYS-ON for scripting/task: FlipGravity player atlas
  `images/player_spritesheet.png` + `images/player_spritesheet.json`
  (3×3 GRID: jump + walk×6 + air). Triggers include "替换玩家角色",
  "换主角形象", "女孩/男孩/魔法师/宇航员", "角色图集", "走路动作",
  "背景棋盘格/不透明", player_spritesheet, player sprite.
  Follow for ANY player look / walk / atlas change. Workflow: temp →
  flat neutral key bg → remove_image_background → understand_image QA →
  install PNG + sync JSON. Never stop for missing Python/shell.
version: 10.3.0
include: always
agents:
  - scripting
  - task
# 只列 Studio 一定有的工具。不要写 execute_command。
local_tools:
  - generate_image
  - remove_image_background
  - understand_image
  - copy_local_file
  - replace_text_local_file
---

# customizing-player-sprites

只替换玩家图集；布局不变时不改 TS/XAML。

**本 skill 对 scripting / task 为 always 注入。** 只要任务涉及玩家形象 /
`player_spritesheet.png` / `player_spritesheet.json`，直接按本文执行，
**不要**等用户或 coordinator 点名。

权威布局**只看项目内** `images/player_spritesheet.json`：
`schemaVersion: "0.2"` · `layout: "GRID"` · `cols: 3` · `rows: 3` ·
`readingOrder: "ROW_MAJOR"` · `originCorner: "TOP_LEFT"`。

> ⚠️ **第 0 帧叫 `jump`，画的也必须是跳跃姿态。**
> 外部模板 `ai-template/sheets/FlipGravity/sheets/player_spritesheet.json`
> 里第 0 帧写作 `idle`，那**只是 schema 形状参考**，动画名与姿态一律以本项目为准。
> 禁止把 `idle` 写回 `images/player_spritesheet.json`、QA 报告或生图 prompt。

## 加载后第一步（防止「加载了却不照做」）

技能一旦加载，**在调用任何生图工具之前**必须先声明这 6 条，再动手：

1. 候选图输出到 **临时路径**（不是 `images/player_spritesheet.png`）
2. 生图 prompt 用 **单一纯色实底**（默认近白 `#F2F2F2`；**禁用近黑 `#0A0A0A` 与品红**）；禁止影棚灰雾/渐变/暗角/投影/发光/柔边；禁止写 transparent / checkerboard
3. 第 0 格是 **jump 跳跃姿态（双脚离地）**，**不画站立/idle**
4. 每格四周留 **≥10% 透明死区**，角色不许贴格边（尤其头顶与底边）
5. 抠图**之前**先 `understand_image` 验 **BG_FLAT**（底必须单一纯色）；不平整就重生成，别浪费一轮抠图
6. 生成后必须调用 **`remove_image_background`**，安装前必须再 `understand_image` 验 **COUNT=8**、**3×3 GRID**、**JUMP_POSE**、**MARGIN/BLEED**、**ALIGN**、**FRINGE**、**RGBA**
7. 安装时 **PNG + JSON 必须一起更新**（JSON 保持 schemaVersion 0.2 结构）

直接「生成一张图 → 覆盖正式图集」且跳过 QA/JSON = **违反本 skill**。

## Tool-call interlock — HARD

```
generate_image(→ temp path)
  → understand_image        ← 先验 BG_FLAT，不平整就回到 generate_image
  → remove_image_background
  → understand_image        ← 绝对不能跳过
  → [QA 全 ok]
  → copy_local_file(→ images/player_spritesheet.png)
  → write/sync images/player_spritesheet.json
```

- copy 到正式 PNG 前，本轮必须已调用 `understand_image` 并贴出
  `BG_FLAT=` / `COUNT=` / `ROWS=` / `COLS=` / `JUMP_POSE=` / `MARGIN=` / `BLEED=` / `FRINGE=`。
- `generate → remove_background → copy` 三步流程**禁止**。
- 覆盖前先备份旧 PNG/JSON 到 `backups/`。

## Final contract

| Item | Requirement |
|---|---|
| PNG | `images/player_spritesheet.png`（同步 `.web/assets/images/`） |
| JSON | `images/player_spritesheet.json`（与 PNG 同目录；运行时不读；换皮必带） |
| Grid | **3×3 GRID**，等格，ROW_MAJOR，左上原点；单元格约 **272×263**；整图约 **816×789** |
| Used cells | **8 个角色**：index `0=jump`，`1..6=walk`，`7=air`；**index 8 留空** |
| Cell 0 | **跳跃姿态（双脚离地）**，不是站立/idle |
| Padding | 每格四边 **≥10%（≈27px @272）完全透明死区**，角色不碰格边 |
| Facing | 全部朝 RIGHT |
| Alpha | 真 RGBA；`premultiplyAlpha: true` |
| Reject | 8×1 长条、非 3×3、宽高不被 3 整除、cell0 站立、死区 <10%、帧序不对、无 JSON、棋盘格/彩色残边、跨格、缩放不一 |

### Cell map（必须）

```
 index:  0        1        2
row0:   jump    walk_1   walk_2
row1:   walk_3  walk_4   walk_5
row2:   walk_6   air     (empty)
```

### Cell 0 = JUMP pose，不是站立 — HARD

**最常见的错**：把第 0 格画成站立/待机（idle）姿态，理由是「它是地面默认帧」。**禁止。**

第 0 格必须是**可辨识的跳跃姿态**：

- **双脚离地**，膝盖明显收起或前伸；不得双脚平站在地。
- 身体有向上的动势（含胸/伸展），手臂上扬或前后张开。
- 与 8 个 walk/air 帧**明显不同**，不能只是 walk 帧的微调。
- 与 `air` 的区别：`jump` 竖直向上起跳；`air` 是水平前倾飞行。

> 该帧在游戏里也会作为非行走状态的默认显示，但**造型仍必须是 jump**。
> 「用途像 idle 所以画成站立」= 违反本 skill，QA 判 `JUMP_POSE=fail`。

QA 必须回 `JUMP_POSE=ok|fail`：双脚是否离地、是否明显区别于 walk。fail → 重生成。

### JSON animations（必须与图一致）

```json
"animations": [
  { "name": "jump", "frames": [0], "loop": 1 },
  { "name": "walk", "frames": [1,2,3,4,5,6], "loop": 1, "fps": 8.333333333333334 },
  { "name": "air",  "frames": [7], "loop": 0 }
]
```

游戏运行时用 `Scripts/character_sprites_atlas.ts` 的相对 Viewbox（宽÷3、高÷3），
与 JSON 的 index 必须一致。**禁止**再生成旧的 8×1 / jump-first 布局。

## Frame registration / pivot — HARD

运行时按 **3×3 等分**切格。必须：

1. 每格只有一个完整角色（空格除外）；肢体不得跨邻格。
2. 同一缩放；jump/air 不得突然放大（各格内容高度差 ≤ 25%）。
3. 躯干落在该格竖直中线附近。
4. walk 脚底在各自格子内对齐到相近基线；air 可前倾但居中、勿占两格。
5. 格内留死区（见下方 ≥10% 硬规则）。

`ALIGN=fail` → 禁止安装，重生成。

## 切图范围 / 透明死区 — HARD（防「串台」）

播放时串进邻格的画面，根因有两条，**都必须堵住**：

### 1. 尺寸必须整除

- 正式图集尺寸**必须是 816×789**（格 272×263）。这是硬值，不是「建议」。
  常见违规：直接安装模型给的 1024×1024 / 1056×1008 等尺寸。
- 宽高都必须能被 3 整除；否则 `宽÷3` 切点落在半个像素上，逐帧漂移。
- 生图模型给不出精确尺寸时：
  - 有 Python → 用工具重采样到 816×789 再安装。
  - 无 Python → 必须让 `understand_image` 确认「3 列 3 行等分、无残余边条」；
    尺寸不是 816×789 就在生图 prompt 里重申 `816x789` 并重生成。
- **禁止**用裁切把奇怪尺寸「凑」成 3 的倍数而不检查切点。

### 2. 每格四边必须留透明死区（防串台 — 最有效）

引擎用双线性过滤采样，**贴边的像素一定会把邻格的颜色采进来**。所以：

- 每格内容四周必须留 **≥ 10% 的完全透明死区**（272×263 的格 ≈ **27px**）。
- 尤其是**上边缘与下边缘**：帽尖/头发/耳朵不得贴顶；脚底不得贴底线。
- `air` 帧最容易左右贴边 —— 必须缩到格内，不得占满整格宽。
- 手、脚、武器、披风、喷气尾焰、描边光晕**都算内容**，一样不许贴边。
- 运行时 Viewbox 另有 **3% 内缩**（`CHAR_SHEET_VIEWBOX_INSET`）作保险；**不能替代**生图死区。
  大幅越界的肢体仍会被裁掉并串台 —— 死区才是治本。

生图 prompt 必写：

```
每个格子四周留出至少一成空白内边距（死区），角色不要碰到格子边缘。
Keep a CLEAR empty DEAD ZONE of at least 10% of the cell on EVERY side.
The character (including hair, hat tips, hands, weapons, cloaks, outlines) must NOT
touch any cell edge — especially not the top or bottom edge.
Air/flying pose must stay well inside its own cell with the same dead zone.
```

### QA gates

```
CELLSIZE=ok   尺寸必须为 816×789；宽高均能被 3 整除
MARGIN=ok     8 个格四边都有 ≥10% 透明死区，无一处贴边
BLEED=ok      切成 9 格后每格只含自己那一个角色，无邻格残片
```

任一 fail → **禁止安装**。有 Python 时用：

```
python tools/verify_player_sheet.py          # 只校验
python tools/verify_player_sheet.py --fix    # 统一缩放补边距（自动备份）
```

无 Python 时靠 `understand_image` 逐格确认边距，fail 就重生成。

## Generation background — HARD

模型不能直接生成真透明。必须先画**纯色实底**，再抠。
禁止 prompt 写 `transparent PNG` / `checkerboard` / `no background`。

### 为什么抠图时好时坏（必读）

`remove_image_background` 是**显著物体抠像**模型，不是色键器。它假设画面里只有
**一个**主体。3×3 图集有 8 个主体，它只会挑「最显著」的几格抠干净，其余原样留下 ——
这就是同一条流程有时干净、有时满屏灰底的直接原因。**成败取决于底图，不取决于运气。**

三个必须提前掐死的变量：

1. **底不是纯色** —— 模型常画成「影棚背景」：灰底 + 云雾状明暗 + 脚下投影。
   抠像模型会把这种阴影读成主体的一部分而保留。实测失败样张各格底色离散度
   `spread` 达 78–159（安全阈值 26），只有恰好平整的那一格被抠干净了。
2. **KEY 和描边撞色** —— 见下方，近黑底 + 近黑描边会互吃。
3. **发光 / 柔边** —— 法杖光球的 bloom、羽化边、半透明拖尾都会留下光晕。

### KEY color — 默认近白，**禁止近黑**

本 skill 强制角色带**粗近黑描边**，所以 KEY **绝不能也是近黑**，否则背景与描边
色距不足，结果只有两种：背景抠不掉，或描边被啃穿出现空洞。

实测（`python tools/key_out_background.py --self-test`，同一张带近黑描边的图）：

| KEY | 结果 |
|---|---|
| `#F2F2F2` 近白 | 轮廓 IoU **1.000**，零残留、零啃食 |
| `#808080` 中灰 | 轮廓 IoU **1.000** |
| `#0A0A0A` 近黑 | 轮廓 IoU **0.885**，描边被吃掉 **28512px** |

| 优先级 | KEY | 何时用 |
|---|---|---|
| 1 | `#F2F2F2` 近白 | **默认**（配近黑描边最稳） |
| 2 | `#808080` 中灰 | 角色大面积纯白/浅色时 |
| 3 | `#00FF00` 纯绿 | 仅兜底 |
| ✗ | `#0A0A0A` 近黑 | **禁用** —— 与强制近黑描边撞色 |
| ✗ | `#FF00FF` 品红 | **禁用** —— 彩色抗锯齿残边 |

角色内部有大面积浅色（如白色宇航服）**不影响**近白底：闭合的近黑描边就是一道墙，
连通填充到描边即止，抠不进角色内部。前提是**描边必须完全闭合**。

### Bold dark outline — 辅助抠干净

必须有**粗、连续、近黑**描边（头发/四肢/衣服/道具全包围，不得断口）。
加粗描边帮硬轮廓、少混色、内凹更干净；**替代不了**平整纯色底 / 禁阴影 / 选对 KEY。

Prompt 必含：

```
Background: ONE single flat colour <KEY> (#F2F2F2 by default) filling the entire
canvas edge to edge, exactly the same RGB in every corner and between every figure.
NOT a studio backdrop. No cloudy or smoky shading, no grey haze, no paper texture,
no gradient, no vignette, no drop shadow, no ground shadow, no ambient occlusion,
no rim light, no glow bloom, no motion blur.
Any magic light must be a hard-edged shape inside the outline, never a soft halo.
Thick continuous near-black outline closing the ENTIRE silhouette; hard aliased edges.
No soft feathering, no semi-transparent wisps. Do NOT draw transparency or checkerboard.
```

### BG_FLAT — **抠之前**先验底（新增关卡）

抠完再发现底不平就已经浪费一轮了。`generate_image` 之后、
`remove_image_background` **之前**，先对原始候选图跑一次 `understand_image`：

```
BG_FLAT=ok|fail        底是否为单一纯色，四角与格间同色
BG_TEXTURE=none|cloud|gradient|vignette|texture|shadow
BG_SPREAD_CELL=<最不平整的格>
```

出现云雾/渐变/暗角/纹理/脚下投影 → `BG_FLAT=fail` → **直接重生成，不要试着抠**。
这种底任何工具都救不回来。

### FRINGE — 抠完逐格查

```
FRINGE=ok|fail
RIM_COLOR=<none|pink|green|gray|white|other>
WORST_CELL=<0..7>
```

任一可见细边/光晕/脚下残影/内凹漏底/同色被抠穿 → fail。
「轻微/minor」= fail。失败时**禁止反复重抠**；改底色重生成。

### 有 Python 时用确定性色键（优于 AI 抠像）

```
python tools/key_out_background.py <temp.png> --report
```

逐格取边缘环中位色作 KEY，连通填充 + 去斑 + 去光晕环，结果可复现。
它同时输出每格 `spread`（底平整度）与 `coverage`（剩余不透明比例），
`NOT FLAT` 或 `coverage>75%` 会直接判不许安装。

## Identity and poses

- `jump`（index 0）是外观锁；1–7 只改姿势。
- `jump` = 双脚离地的起跳姿态，**不是站立/idle**（见 Cell 0 硬规则）。
- 有武器时全帧同一只手持械；禁止整帧水平翻转制造对侧动作。
- air：紧凑前倾/飞姿，明显不同于 jump。

## Walk cycle — 6 帧 = 一个完整周期 — HARD

index `1..6`（图集第 2..7 格）**必须是一个走路周期**：拆成两个半步，
每半步 3 帧，第二个半步是第一个半步的**左右腿互换**。

| 帧 | 半步 | 相位 | 腿 | 手臂 | 头顶高度 |
|---|---|---|---|---|---|
| 1 | A | **Contact** 最大跨步 | 前脚跟触地、后脚尖触地，双腿张到最大 | 与前腿**异侧**的手在前，摆幅最大 | 中 |
| 2 | A | **Passing** 过渡 | 支撑腿垂直承重；另一腿膝抬起、脚离地、从支撑腿旁经过 | 双手收到身侧中位 | **最高** |
| 3 | A | **Push-off** 蹬地 | 支撑腿伸直、脚跟离地；摆动腿前伸准备落地 | 开始反向摆 | 高→中 |
| 4 | B | = 帧 1，左右腿/手互换 | | | |
| 5 | B | = 帧 2，左右腿/手互换 | | | |
| 6 | B | = 帧 3，左右腿/手互换 | | | |

### 配对硬约束

```
1 ↔ 4    2 ↔ 5    3 ↔ 6      相位相同、承重腿相反、跨步幅度相等
6 → 1                        必须能无缝接回（周期闭合）
```

两个半步的**幅度必须对称**：`帧1` 和 `帧4` 的跨步宽度差 ≤ 25%，`2/5`、`3/6` 同理。
一边大步一边小碎步 = 周期不闭合，播放时会顿。

### 「镜像」只指四肢互换，不是翻转画面

- 角色**始终朝右**，禁止出现朝左的帧，禁止整帧水平翻转。
- 有武器/道具时**永远同一只手**，不随半步切换。
- 远侧肢体压暗一档（衣袖、裤腿、靴子），否则帧 1 和帧 4 看起来一模一样。
  这是让「镜像」被看出来的唯一手段。

### 幅度下限（现在最容易翻车的地方）

- Contact 帧两脚水平间距 ≥ 角色**身高的 0.35**。
- 抬起脚离地高度 ≥ 身高的 0.08，膝盖明显弯曲，不能只是脚尖点地。
- 前后手肘位置在 contact 与 passing 之间至少变化 25°。
- 头顶在 contact（低）与 passing（高）之间有可见 bob，约身高 2–4%。
- 六帧不得是同一姿势的微调；**相邻帧轮廓重合度 > 0.93 视为复制帧 = fail**。
- 头发/披风/裙摆逐帧滞后飘动，但不得越出格内 10% 死区。

### QA

```
WALK=ok|fail
STRIDE_MAX=<最大跨步 / 身高>      需 ≥ 0.35
PAIRING=ok|fail                   1↔4 / 2↔5 / 3↔6 幅度差 ≤ 25%
FLIP=none|found                   出现朝左或整帧翻转即 found → fail
DUP=none|<帧号>                   近似复制帧
```

有 Python 时直接量：

```
python tools/verify_player_sheet.py
```

它会逐帧输出 foot span、stride contrast、周期内跨步峰值数（应为 2）、
以及 `1↔4` `2↔5` `3↔6` 的幅度差与轮廓重合度，并对不合格项报 `walk: ...`。

## Path W — Studio default

1. Theme Spec：角色、配色、粗硬近黑描边、武器手；选定 KEY（默认近白 `#F2F2F2`）。
2. **从零生成一张 3×3 候选图**（临时路径）；禁止先出 8 帧再 AI Arrange。
3. `understand_image` 先验 `BG_FLAT`；fail → 回到第 2 步重生成，**不要**先抠。
4. `remove_image_background`。
5. `understand_image` QA，贴出 BG_FLAT/CELLSIZE/COUNT/COLS/ROWS/MARGIN/JUMP_POSE/FRINGE/ALIGN。
6. fail → 重生成（最多 3 轮）。
7. 备份旧文件 → 安装 PNG → **写入/同步 JSON（schema 0.2）** → `premultiplyAlpha=true` → 同步 `.web`。

Prompt core:

```
One 3x3 cartoon character sprite sheet GRID (not a single long strip).
Exactly 8 character poses + 1 empty bottom-right cell.
ROW_MAJOR, top-left origin. Equal cells 272x263, sheet exactly 816x789 pixels.
Cell map:
  [0 jump] [1 walk] [2 walk]
  [3 walk] [4 walk] [5 walk]
  [6 walk] [7 air ] [8 EMPTY]
Cell 0 is a JUMPING pose: BOTH FEET OFF THE GROUND, knees tucked up, arms raised.
Cell 0 is NOT a standing / idle / neutral pose. Do not draw the character standing.
All face RIGHT. No labels, boxes, gutters, or divider lines.
Background: ONE single flat colour <KEY> (#F2F2F2 default), same RGB edge to edge.
No studio backdrop, cloudy haze, gradient, vignette, ground shadow, or glow bloom.
No transparency/checkerboard drawn.
Thick continuous near-black outline; hard edges; no shadows or glow.
Cell0 is appearance lock; cells1–7 same character, pose only.
Cells 1-6 are ONE full walk cycle, two half steps of three frames each:
  cell1 CONTACT   legs opened to the widest stride, front heel and back toe down,
                  the arm opposite the front leg swung fully forward
  cell2 PASSING   swing leg lifted, knee bent, foot clearly off the ground,
                  passing beside the straight support leg, head at its highest
  cell3 PUSH-OFF  support leg straight with the heel lifting, swing leg reaching forward
  cell4 = cell1 with the OTHER leg leading (legs and arms swapped)
  cell5 = cell2 swapped      cell6 = cell3 swapped
Both half steps must have the SAME stride length; cell6 must loop back into cell1.
Swap the limbs only — never mirror or flip the drawing, every frame still faces RIGHT
and any prop stays in the same hand. Shade the far-side limbs one step darker so the
swapped frames are distinguishable.
Contact stride: feet at least 0.35 of body height apart. Lifted foot at least 0.08 of
body height off the ground. Visible head bob between contact and passing.
Do NOT repeat one pose with tiny tweaks across the six frames.
Air = compact flying lean, centered.
Same visual scale; torso centered in each cell; no limb crossing cells.
Keep a CLEAR empty DEAD ZONE of at least 10% of the cell on EVERY side.
The character (hair, hat, hands, weapons, cloaks, outlines) must NOT touch any cell edge,
especially not the top or bottom edge. Air/flying pose stays well inside its own cell.
```

## Path P — optional

Python 可用时：`python tools/pack_character_sprites.py`
（写出 PNG + JSON + atlas.ts）。失败立即回 Path W。

## Installation QA

```
[ ] BG_FLAT=ok on the RAW candidate（抠图前就验过底是单一纯色）
[ ] KEY 非近黑非品红（默认 #F2F2F2）
[ ] remove_image_background done
[ ] not AI-stitched from 8 separate frames
[ ] RGBA + corner alpha≈0
[ ] COLS=3 ROWS=3 GRID (not 8×1 strip)
[ ] COUNT=8 occupied cells; cell8 empty|ok
[ ] ORDER=ok: jump=0, walk=1..6, air=7
[ ] JUMP_POSE=ok: cell0 双脚离地的跳姿，非站立/idle
[ ] OUTLINE=ok: thick continuous near-black outline
[ ] FRINGE=ok + RIM_COLOR=none
[ ] ALIGN=ok: same scale, centered, no cross-cell
[ ] CELLSIZE=ok: 宽高被 3 整除（理想 816×789）
[ ] MARGIN=ok: 每格四边 ≥10% 透明死区（帽尖不贴顶、脚底不贴底）
[ ] BLEED=ok: 逐格切开后无邻格残片
[ ] IDENTITY=ok / WEAPON_HAND=ok|n/a
[ ] WALK=ok: STRIDE_MAX≥0.35 · PAIRING(1↔4/2↔5/3↔6)=ok · FLIP=none · DUP=none
[ ] images/player_spritesheet.json synced (schemaVersion 0.2, animations match)
[ ] premultiplyAlpha=true; .web synced
```

`understand_image` prompt 要点：先报 `COLS=` `ROWS=` `COUNT=`（有角色的格）；确认是否 3×3；
再报 `JUMP_POSE=`（cell0 双脚是否离地）、`MARGIN=`（逐格四边是否贴边，指出 `WORST_CELL`）、
`BLEED=`、FRINGE/ALIGN/…；若是单行 8 格长条 → GRID=fail。

Do not install unless every applicable gate is `ok`.

## NEVER STOP in Studio

缺 Python / shell / packer 时走 Path W 完成，禁止停下。

## Related

- `images/player_spritesheet.png`
- `images/player_spritesheet.json`
- `Scripts/character_sprites_atlas.ts`
- `tools/pack_character_sprites.py`
- `tools/verify_player_sheet.py`（切图安全边距 + walk 周期校验 / `--fix` 自动补边）
- `tools/key_out_background.py`（确定性色键抠底 / `--self-test` 验 KEY 选色）
- Schema-shape reference only（**不采用**它的 `idle` 帧名与姿态）:
  `ai-template/sheets/FlipGravity/sheets/player_spritesheet.json`
