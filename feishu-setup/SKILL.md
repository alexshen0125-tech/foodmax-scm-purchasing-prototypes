---
name: feishu-setup
description: 一键把飞书接进本机 AI 助手（Codex / Claude Code）：安装飞书官方 CLI（lark-cli）和 lark-* 技能包、绑定用户自己的飞书机器人应用（App ID/Secret 或现场新建）、扫码授权、发测试消息验证。用户说「配置飞书」「装飞书」「连飞书机器人」「飞书一键安装」「lark-cli 登录/授权过期」「飞书连不上」时使用。
---

# 飞书一键接入

目标：跑完后，用户可以直接对你说「给 XX 发飞书消息」「读这篇飞书文档」「往多维表格加一行」，你通过 `lark-cli` + `lark-*` 技能完成。

整体 5 步，**能自动的全自动，只有两处需要用户动手**：提供应用凭证（或在浏览器里点一下新建应用）、飞书扫码授权。

脚本目录：本 SKILL.md 所在目录下的 `scripts/`（下文记作 `$SKILL_DIR/scripts`）。

## 第 0 步：先体检

```bash
bash "$SKILL_DIR/scripts/setup.sh" check
```

输出每项 `OK / MISSING`。已全部 OK 且 `auth status` 为 valid → 直接跳到第 5 步验证，不要重复装。

## 第 1 步：装 CLI 与技能包

```bash
bash "$SKILL_DIR/scripts/setup.sh" install
```

脚本做的事：检查 Node ≥ 18 → `npm i -g @larksuite/cli` → `npx skills add larksuite/cli -g -y` 装 `lark-*` 技能 → 把技能软链到 `~/.codex/skills/`（Codex）和 `~/.claude/skills/`（Claude Code，若存在）。

- 没有 Node：macOS 让用户执行 `brew install node`（无 brew 则去 https://nodejs.org 下 LTS 安装包），Windows 去官网下安装包。装好后重跑本步。
- `npm i -g` 报 EACCES：让用户执行 `npm config set prefix ~/.npm-global`，并把 `~/.npm-global/bin` 加入 PATH 后重跑。**不要用 sudo。**

## 第 2 步：绑定机器人应用（问用户选一种）

用一句话问用户：**「你已经有飞书自建应用（机器人）的 App ID 和 App Secret 吗？」**

### A. 已有应用 → 用户提供 App ID / Secret

- App ID 形如 `cli_xxxxxxxxxxxxxxxx`，在 飞书开放平台 → 应用 → 凭证与基础信息。
- **Secret 只能经 stdin 传入，不要写进命令行参数、文件、日志，也不要复述给用户。**

```bash
printf '%s' '<APP_SECRET>' | bash "$SKILL_DIR/scripts/setup.sh" bind <APP_ID>
```

### B. 没有应用 → 先试一键新建

```bash
bash "$SKILL_DIR/scripts/setup.sh" new-app
```

命令在后台运行，脚本会从输出里**直读**真实链接、生成二维码 `feishu_qr.png` 并自动用浏览器打开。把链接和二维码路径一起告诉用户：「浏览器里点确认创建，完成后告诉我」。用户确认后执行 `setup.sh wait-new-app` 收尾。

### C. 一键新建走不通 / 用户想自己建 → 手把手带建

读 `references/create-app.md`，**一步一步**带用户在开发者后台建应用：建应用 → 加「机器人」能力 → 批量导入权限（`references/scopes.json`）→ 发布版本（审核通过）→ 复制 App ID / Secret，然后回到 A 绑定。

一键新建走不通的典型信号：浏览器提示无权限创建应用、`new-app` 超时没拿到链接、企业要求应用审核。

### 应用侧前提（A 方案必须核对）

照 `references/create-app.md` 第 3～5 步核对：开了「机器人」能力、开了权限、**版本已发布且审核通过**。有未发布/审核中的版本时授权会被拦。

## 第 3 步：扫码授权（用户身份）

```bash
bash "$SKILL_DIR/scripts/setup.sh" login            # 默认推荐权限
bash "$SKILL_DIR/scripts/setup.sh" login all        # 需要全部业务域时
```

脚本后台阻塞跑 `lark-cli auth login`，从输出文件里直读真实链接 → 生成 `feishu_qr.png` → 自动打开浏览器。

告诉用户：「用飞书 App 扫码 / 在浏览器里点授权，完成后告诉我」。用户确认后：

```bash
bash "$SKILL_DIR/scripts/setup.sh" wait-login
```

**坑：不要自己从屏幕上抄链接再拼接。** 链接在你的视图里可能被打码，手抄必失败（浏览器报 `20001 请求不合法`）。永远用脚本落盘的文件 / 二维码。

## 第 4 步：写入助手的长期记忆（可选，问一句）

问用户是否让以后每次会话都知道飞书已接好。同意则：

```bash
bash "$SKILL_DIR/scripts/setup.sh" agents-note
```

会在 `~/.codex/AGENTS.md` 末尾追加一小段（若已存在同标记段则跳过）：用 lark-cli 操作飞书、命令前带 `LARK_CLI_NO_PROXY=1`、授权过期时重新调用本技能。

## 第 5 步：验证

```bash
bash "$SKILL_DIR/scripts/setup.sh" verify
```

打印当前身份、token 状态，并以**机器人身份给用户本人发一条**「✅ 飞书已接入」测试消息。让用户在飞书里确认收到。

收到即完成，给用户一句话总结 + 三个可以马上试的例子：
- 「把今天日程列给我」
- 「读一下这篇飞书文档：<链接>」
- 「给 XXX 发飞书消息：……」

## 排障速查

| 现象 | 处理 |
|---|---|
| `app is pending approval` / `permissions are already under review` | 应用有未发布或审核中的版本。让用户在开放平台 → 版本管理 发布并找管理员审核通过，再重跑第 3 步 |
| 发测试消息报缺 `im:message` 类权限 / 返回 `console_url` | bot 缺权限，**不要再 auth login**；把 `console_url` 原样给用户去开通 → 发布版本 |
| 发消息报 bot 不可用 / 无可用范围 | 应用未开启「机器人」能力，或可用范围没包含该用户 |
| 请求超时、TLS 错误、偶发失败 | 本机有代理：所有命令前加 `LARK_CLI_NO_PROXY=1`（脚本已默认加） |
| `command not found: lark-cli` | npm 全局 bin 不在 PATH：`export PATH="$PATH:$(npm config get prefix)/bin"`，并写入 `~/.zshrc` |
| 用户 token 过期（约 2h，刷新 7 天） | 7 天内自动续；超过就重跑第 3 步 |
| 想换应用 | `lark-cli config remove` 后从第 2 步重来（会清掉本机 token，先确认） |

## 规矩

- 凭证（App Secret、token）不进命令行参数、不落文件、不出现在回复里。
- 发消息、改文档等写操作前先跟用户确认对象和内容；`high-risk-write` 命令只在用户确认后加 `--yes`。
- 具体业务操作（发消息、文档、多维表格、日历…）交给对应的 `lark-*` 技能，本技能只负责接通。
