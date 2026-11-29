# SIGIL 品牌对齐 · 设计 token 逆向提取

> 逆向源文件（2026-11-29 用户提供）：
> - `/Users/cg/Documents/SIGIL 设计LOGO源码.svg`
> - `/Users/cg/Documents/SIGIL设计网页:宣传册展示源码.html`
> 适用：MIG SIGIL（sigil-portal）+ SIGIL Verify 两项目全栈前端 + 后端 + 运维管理

---

## 一、逆向提取的品牌设计 token（Cyber Emerald Edition）

### 核心品牌色（青绿安全色 — 主色）

| Token | 色值 | 用途 |
|:---|:---|:---|
| emerald-glow | `#10F5A1` | 电光青绿（主色，校验对勾 + 高光 + 发光）|
| emerald-mid | `#00C9A7` | 青绿（副标题 + 按钮边框 + 信任徽章）|
| emerald-deep | `#008E89` | 深青绿（渐变末端 + 链接）|

### 深色系（深空夜幕背景）

| Token | 色值 | 用途 |
|:---|:---|:---|
| night-deep | `#0A1624` | 主深蓝（顶部导航 + 按钮底）|
| night-mid | `#142636` | 次级深蓝（渐变中段）|
| night-black | `#050A10` | 最深（渐变末端）|
| inner-navy | `#12202E` | 盾牌内腔 |

### 钛金蓝（金属结构）

| Token | 色值 | 用途 |
|:---|:---|:---|
| titanium-light | `#729BBF` | S 金属面中间调 |
| titanium-deep | `#2D4D68` | 盾牌外框中调 |
| steel-blue | `#5B87A8` | 盾牌外框亮部 |
| metal-face | `#C5DEEE` | S 金属面高光 |

### 图形结构

1. **盾牌**（shield）— 外框钛金蓝渐变 + 青绿导风槽包边
2. **立体 S**（金属几何）— 侧面暗部 + 正面亮部
3. **校验对勾**（✓）— 电光青绿 `#10F5A1` 发光（核心「可信」标识）

### 字体

| 用途 | 字体 | 字重 | 字距 |
|:---|:---|:---|:---|
| 品牌字标 SIGIL | Montserrat / Futura / Segoe UI / Arial Black | 800 | 14px |
| 副标题 | Inter / Segoe UI / Roboto | 700 | 5.5px |

---

## 二、Amazon → SIGIL Cyber Emerald 配色映射表

| 旧（Amazon B2B） | 新（SIGIL Cyber Emerald） |
|:---|:---|
| `#131921` navy | `#0A1624` night-deep |
| `#232F3E` secondary | `#142636` night-mid |
| `#FF9900` accent 橙 | `#10F5A1` emerald-glow |
| `#FFD814` 加购黄 | `#00C9A7` emerald-mid |
| `#FFA41C` 立即购买橙 | `#008E89` emerald-deep |
| `#B12704` 价格红 | `#B12704`（保留，错误/告警红）|
| `#146EB4` 链接蓝 | `#008E89` emerald-deep |
| `#0070A0` badge 蓝 | `#00C9A7` emerald-mid（信任徽章青绿）|
| `#0F1111` ink | `#0F1111`（保留，正文）|
| `#EAEDED` surface | `#EAEDED`（保留，页面背景）|

---

## 三、落地清单

| 项目 | 前端前台 | 后端 | 运维管理 |
|:---|:---|:---|:---|
| SIGIL Verify | globals.css token + 5 页面配色 + icon.svg | 无后端 UI（API 层）| favicon/icon.svg |
| MIG SIGIL（sigil-portal）| globals.css token + page.tsx + icon.svg | 后台配色 | favicon.ico + icon.svg |

---

*逆向完成：新 SIGIL = Cyber Emerald（青绿安全 #10F5A1 + 深蓝夜幕 #0A1624 + 钛金蓝 #729BBF + 盾牌 S 对勾）。*
