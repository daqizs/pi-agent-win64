# Pi Agent Win64 增强套件（pi-agent-win64）

一套面向 Windows x64 的 [`@earendil-works/pi-coding-agent`](https://github.com/mariozechner/pi-coding-agent) 实战增强扩展包：在保留官方 Pi 轻量底座的基础上，补齐**单行精炼执行看板、收尾验收闸口、词控智能派单、按需纠偏安全员、AST 放样预览重构、后台子智能体控制台、按需红队审阅、原子化提交、上下文回卷、交互式系统还原快照、主动递小抄的持久化记忆，以及开工体检仪与零开销黑匣子诊断**。

> **隐私安全说明**：本仓库与 Release 发行包已完整脱敏，不包含任何 API Key、`auth.json`、个人会话记录、个人记忆数据库或本机用户名路径。

---

## v1.1.0 升级亮点（借鉴 `pi-rust` 工程实践）

不拆换顺手的 TypeScript 扩展生态，直接把隔壁 Rust 工程队最省心的**「开工前自检、卡顿时录像、收工时清场」**三套管理制度搬进 Win64 套件：

* **开工前「水电与工具体检仪」**（`lib/pi-doctor.mjs` + `--doctor`）：进门前 1 秒扫完 `models.json`（含 `compat` 冲突/未知字段与占位符检测）、`settings.json` 与扩展 JS 语法预检；支持 `--check-auth <provider>` 限时直测网关连通性（错误体自动截断至 16 KiB 防刷屏）。
* **平时关机的「黑匣子记录仪」**（`elapsed-status.ts` + `--diag`）：修好 `/stats` 效率提示重复刷屏的复读机问题；新增 `PI_AGENT_DIAGNOSTICS=1` 按需开关——平时关闭零 I/O 零开销，卡顿时打开即可按毫秒分清是模型思考慢（`modelMs`）还是工具执行慢（`toolMs`）。
* **临时工「严查岗 + 下班一键清场」**（`agent-hub.ts`）：`/hub` 新增超 deadline 与 10 分钟无活动失活判定、一键批量终止运行中子智能体、一键批量清理失活记录；主会话退出时自动清点提醒，配 `PI_SUBAGENT_KILL_ON_EXIT=1` 自动拉闸回收进程树。
* **电动大门旁「两个快捷按钮」**（`win64/start-pi.ps1`）：`.\win64\start-pi.bat --doctor` 门口体检完就走；`--diag` 自动开黑匣子录像进场，平时双击体验零变化。

---

## 用「装修施工队」看懂这套增强套件的 10 大优点

如果把默认 AI 编程助手比作一支刚组建的施工队，这套套件相当于给它配齐了**电动大门、电子看板、质检监理、智能派单、激光放样、老管家档案本、水电体检仪和行车记录仪**：

| 能力模块 | 解决的痛点 | 生活化类比（带来的好处） |
| :--- | :--- | :--- |
| **1. PowerShell 7 管理员启动器** (`win64/start-pi.bat`) | Windows 双击 `.bat` 默认进老旧 CMD，权限受限、中文编码易乱；自检与诊断得敲长串命令 | 换成**带总钥匙和快捷按钮的电动大门**：管理员权限直进 Windows Terminal PowerShell 7 + UTF-8；门旁配 `--doctor`（门口体检）与 `--diag`（开机录像）两颗快捷键 |
| **2. 单行精炼执行看板** (`tool-hud.ts`) | 每次调工具都把大段 JSON 和日志铺满屏幕，刷屏难看且重绘卡顿 | 换成**带便签缓存的高清电子看板**：成功调用压缩成清爽一行（附增删行数或中文一句话注解），出错立刻弹出原因+推断卡片；按对象引用缓存，重绘丝滑省内存 |
| **3. 统一标准质检监理** (`enforce-verify-gate.ts`) | 模型改完代码容易口头喊「已完成」却没实测，或者验收后再改却忘了重验 | 配备**认全 PowerShell/POSIX/AST 写入的质检监理**：只读查询绝不瞎催；只要真动了文件就必须交出带实测证据的 `hud_verify` 验收卡，没附证据一律标「仅声称」不给过 |
| **4. 词控智能派单** (`smart-router.ts`) | 平时用快模型省额度，遇难题想请强模型得手动切来切去 | 派单时顺嘴带个暗号：**`chillax`**（小事快答）、**`ultrathink`**（深度琢磨）、**`@opus` / `@pro` / `@flash`**（本单临时换师傅），干完这一单**自动切回原模型** |
| **5. 按需随身安全员 / 轻量 TTSR** (`ttsr-guard.ts`) | 把几十条规范全塞系统提示词既烧 token 又容易被快模型忘掉 | 规章平时**收在口袋里零 token 占用**；一旦模型刚伸手拿违规工具（`sed -i`、`echo >>` 改代码、缺 `-f` 的 `curl`、乱杀 Chrome、缺 BOM 的中文 `.ps1`），当场按住手并递上正确工具 |
| **6. 激光定位与放样预览** (`ast-tools.ts`) | 跨文件批量改代码用正则容易误伤注释与字符串 | 基于 `ast-grep` 按语法树精准定位（`ast_grep`）；重写（`ast_edit`）默认先打虚线放样预览（`dryRun: true`），确认不伤注释后再原子落盘 |
| **7. 监控大屏 + 严查岗清场 + 外聘验房师** (`agent-hub.ts` / `advisor-review.ts`) | 后台子智能体卡死或超时看不清，收工容易留僵尸进程；改完大活心里没底又不想全程烧贵模型 | **`/hub`** 打开工地监控大屏：超 deadline 或 10 分钟无动静直接标“疑似失活”，支持**一键批量终止/批量清场**，收工自动清点提醒（`PI_SUBAGENT_KILL_ON_EXIT=1` 自动拉闸）；**`/advisor`** 封墙前按次请强模型只读红队挑刺（P0–P2），验完即走 |
| **8. 分箱归档 + 桌面整理术** (`atomic-commit.ts` / `context-rewind.ts`) | 完工提交把锁文件和备份全塞一团；长排障试错把对话桌堆满草稿 | **`/commit`** 自动筛掉 lockfile 和 `.bak`，按「源码 > 测试 > 文档 > 配置」分箱预览再提交；**`/checkpoint` + `/rewind`** 排障前插小旗、查完一键把试错草稿叠成 3 行便利贴 |
| **9. 相机存档 + 会递小抄的档案本** (`system-restore.ts` / `symbolic-memory.ts`) | 改崩配置不好回退；记了近百条环境忌讳却每次开工都想不起来看 | **`/snapshot` & `/snapshots`** 自动去重并附变更摘要，弹窗支持对比 diff / sha256 校验 / 保留新增文件还原；**`symbolic-memory`** 开工前自动按当前问题递上最相关+最新的核心规则小抄，随时 `/memory` 可搜可改可删 |
| **10. 开工体检仪 + 平时关机的黑匣子** (`lib/pi-doctor.mjs` / `elapsed-status.ts`) | 进场后才发现坏扩展崩启动或 API Key 漏配；干活变慢却分不清是模型慢还是工具慢 | **`--doctor`** 像水电体检仪，开工前 1 秒查完配置图纸、电钻语法和网关水电（`--check-auth`）；**`--diag`** 像带开关的黑匣子，平时关着零耗电，卡顿时打开把每回合模型与工具耗时精确记进 JSONL，`/stats` 随时看明细 |

---

## Windows x64 下载与一键安装

### 方式一：直接下载 Release 压缩包（推荐）

1. 前往本仓库右侧 **[Releases](../../releases)** 页面，下载最新版 `pi-agent-win64-v1.1.0.zip`（附 `SHA256SUMS.txt` 校验文件）。
2. 解压到任意目录后，在 PowerShell 7 中执行一键安装：
   ```powershell
   .\win64\install-win64.ps1
   ```
3. 先跑一次开工体检确认配置与网关无误，再双击 `win64\start-pi.bat` 启动：
   ```powershell
   .\win64\start-pi.bat --doctor
   .\win64\start-pi.bat --doctor --check-auth wbk
   ```

### 方式二：前置依赖建议（Windows x64）

- **Node.js**（推荐 v22+ / v26+，支持原生 `node:sqlite`）
- **PowerShell 7**（`winget install Microsoft.PowerShell`）
- **ast-grep**（供 `ast_grep` / `ast_edit` 使用：`winget install ast-grep.ast-grep`）
- **Pi 本体**：按官方文档安装 `@earendil-works/pi-coding-agent`

---

## 常用启动开关与斜杠命令速查

| 命令 / 开关 | 说明 |
| :--- | :--- |
| `start-pi.bat --doctor [--check-auth <provider>]` | 免启 Pi TUI，1 秒完成配置体检、扩展语法预检与指定网关连通性探针 |
| `start-pi.bat --diag` | 开启零侵入诊断黑匣子（`PI_AGENT_DIAGNOSTICS=1`），逐回合记录模型/工具耗时到 `logs\pi-diagnostics.jsonl` |
| `/stats [--json]`（别名 `/elapsed`） | 查看本次会话的时间拆分、工具成功率、Token 成本与效率提示 |
| `/hud [wb\|compact\|detail\|hidden\|off\|verify on\|off]` | 切换单行执行看板模式与验收提醒开关 |
| `/route [on\|off\|reload]` | 查看或开关 `ultrathink` / `chillax` / `@opus` / `@pro` 词控路由 |
| `/ttsr [on\|off\|reload]` | 查看按需纠偏规则命中统计或热重载 `ttsr-rules.json` |
| `/hub` | 打开轻量 Agent Hub：查看、批量清理失活记录或一键终止后台子智能体（支持 `PI_SUBAGENT_KILL_ON_EXIT=1`） |
| `/advisor [opus\|pro] [关注点]` | 临时切强模型对当前 `git diff` 做只读红队审阅 |
| `/commit [dry]` | 预览或执行按源码/测试/文档分组的原子提交 |
| `/checkpoint [名称]` & `/rewind` | 标记探索起点，排障结束后一键折叠试错上下文 |
| `/snapshot [备注]` & `/snapshots` & `/restore` | 创建、对比、校验、删除或一键还原 Pi 配置快照 |
| `/memory [search 词\|delete id\|on\|off]` | 查看、搜索、删除持久化记忆事实 |

## License

MIT
