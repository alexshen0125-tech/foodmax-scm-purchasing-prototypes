#!/usr/bin/env bash
# 飞书一键接入：lark-cli 安装 / 绑定应用 / 扫码授权 / 验证
# 用法：setup.sh check|install|bind <APP_ID>|new-app|wait-new-app|open-console|login [all]|wait-login|agents-note|verify
set -uo pipefail

export LARK_CLI_NO_PROXY=1
export LARKSUITE_CLI_NO_UPDATE_NOTIFIER=1
export LARKSUITE_CLI_NO_SKILLS_NOTIFIER=1

WORK="$HOME/.feishu-setup"          # 后台日志、二维码都放这里
mkdir -p "$WORK"

# npm 全局 bin 常不在 PATH，先补上
if command -v npm >/dev/null 2>&1; then
  export PATH="$PATH:$(npm config get prefix 2>/dev/null)/bin"
fi

ok()   { printf '  OK       %s\n' "$*"; }
miss() { printf '  MISSING  %s\n' "$*"; }
die()  { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

open_url() {
  if command -v open >/dev/null 2>&1; then open "$1" >/dev/null 2>&1
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$1" >/dev/null 2>&1
  elif command -v cmd.exe >/dev/null 2>&1; then cmd.exe /c start "" "$1" >/dev/null 2>&1
  fi
}

# 从后台日志里直读真实链接（不经过 AI 的视图，避免被打码后手抄出错）
extract_url() {
  local log="$1" url=""
  for _ in $(seq 1 30); do
    url=$(grep -oE 'https://[^[:space:]"'"'"']*(verify|device|oauth|app)[^[:space:]"'"'"']*' "$log" 2>/dev/null | head -1)
    [ -z "$url" ] && url=$(grep -oE 'https://[^[:space:]"'"'"']+' "$log" 2>/dev/null | head -1)
    [ -n "$url" ] && { printf '%s' "$url"; return 0; }
    sleep 1
  done
  return 1
}

show_link() {
  local url="$1"
  printf '%s' "$url" > "$WORK/link.txt"
  (cd "$WORK" && lark-cli auth qrcode "$url" --output feishu_qr.png >/dev/null 2>&1) || true
  open_url "$url"
  echo "已在浏览器打开授权页。"
  echo "链接：$url"
  [ -f "$WORK/feishu_qr.png" ] && echo "二维码：$WORK/feishu_qr.png （飞书 App 扫一扫）"
}

# 等后台进程结束，成功返回 0
wait_bg() {
  local name="$1" timeout="${2:-600}" pid
  pid=$(cat "$WORK/$name.pid" 2>/dev/null) || die "没有进行中的 $name，请先发起"
  for _ in $(seq 1 "$timeout"); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  if kill -0 "$pid" 2>/dev/null; then
    echo "还在等用户在浏览器里完成操作（已等 ${timeout}s）。完成后再执行一次本命令。"; return 1
  fi
  rm -f "$WORK/$name.pid"
  tail -n 20 "$WORK/$name.log"
}

auth_json() { lark-cli auth status --json --verify 2>/dev/null; }

json_get() {  # json_get '<js 表达式, 变量 j>'  从 stdin 读 JSON
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);const v=('"$1"');if(v!==undefined&&v!==null)process.stdout.write(String(v))}catch(e){}})'
}

cmd_check() {
  echo "飞书接入体检："
  if command -v node >/dev/null 2>&1; then
    local major; major=$(node -p 'process.versions.node.split(".")[0]')
    [ "$major" -ge 18 ] && ok "Node $(node -v)" || miss "Node ≥ 18（当前 $(node -v)）"
  else miss "Node（未安装）"; fi
  command -v lark-cli >/dev/null 2>&1 && ok "lark-cli $(lark-cli --version 2>/dev/null | awk '{print $NF}')" || miss "lark-cli"
  if [ -d "$HOME/.agents/skills/lark-shared" ] || [ -d "$HOME/.codex/skills/lark-shared" ]; then ok "lark-* 技能包"; else miss "lark-* 技能包"; fi
  if command -v lark-cli >/dev/null 2>&1; then
    local app; app=$(lark-cli config show 2>/dev/null | grep -oE 'cli_[a-z0-9]+' | head -1)
    [ -n "$app" ] && ok "已绑定应用 ${app}" || miss "绑定应用"
    local st user; st=$(auth_json)
    user=$(printf '%s' "$st" | json_get 'j.identities&&j.identities.user&&j.identities.user.userName')
    tok=$(printf '%s' "$st" | json_get 'j.identities&&j.identities.user&&j.identities.user.tokenStatus')
    [ -n "$user" ] && ok "用户授权：${user}（${tok}）" || miss "用户授权"
  fi
}

link_skills() {
  local src="$HOME/.agents/skills" n=0
  [ -d "$src" ] || return 0
  for target in "$HOME/.codex/skills" "$HOME/.claude/skills"; do
    [ -d "$(dirname "$target")" ] || continue      # 没装这个助手就跳过
    mkdir -p "$target"
    for d in "$src"/lark-*; do
      [ -d "$d" ] || continue
      [ -e "$target/$(basename "$d")" ] || { ln -s "$d" "$target/$(basename "$d")"; n=$((n+1)); }
    done
  done
  echo "技能软链新增 $n 个"
}

cmd_install() {
  command -v node >/dev/null 2>&1 || die "未安装 Node。macOS：brew install node；或去 https://nodejs.org 下载 LTS 安装包，装完重跑。"
  [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || die "Node 版本过低（$(node -v)），需 ≥ 18"
  if command -v lark-cli >/dev/null 2>&1; then
    echo "lark-cli 已安装，检查更新…"; npm i -g @larksuite/cli@latest >/dev/null 2>&1 || true
  else
    echo "安装 lark-cli…"
    npm i -g @larksuite/cli || die "npm 全局安装失败。若是 EACCES：npm config set prefix ~/.npm-global 并把 ~/.npm-global/bin 加进 PATH 后重试（不要 sudo）"
    export PATH="$PATH:$(npm config get prefix)/bin"
  fi
  command -v lark-cli >/dev/null 2>&1 || die "装完仍找不到 lark-cli，请把 $(npm config get prefix)/bin 加入 PATH"
  echo "安装 lark-* 技能包…"
  npx -y skills add larksuite/cli -g -y >/dev/null 2>&1 \
    || npx -y skills add https://open.feishu.cn -g -y >/dev/null 2>&1 \
    || echo "  技能包安装失败（不影响 CLI 使用），可稍后手动：npx skills add larksuite/cli -g -y"
  link_skills
  # 写入 shell 配置，保证新终端也能找到 lark-cli
  local rc="$HOME/.zshrc"; [ -n "${BASH_VERSION:-}" ] && [ ! -f "$rc" ] && rc="$HOME/.bashrc"
  local line='export PATH="$PATH:$(npm config get prefix)/bin"'
  grep -qF "$line" "$rc" 2>/dev/null || printf '\n# lark-cli\n%s\n' "$line" >> "$rc"
  cmd_check
}

cmd_bind() {
  local app_id="${1:-}"
  [[ "$app_id" =~ ^cli_[A-Za-z0-9]+$ ]] || die "App ID 格式应为 cli_xxxx"
  [ -t 0 ] && die "App Secret 须经 stdin 传入：printf '%s' '<SECRET>' | setup.sh bind $app_id"
  lark-cli config init --app-id "$app_id" --app-secret-stdin --brand feishu --lang zh \
    || die "绑定失败，检查 App ID / Secret 是否正确"
  echo "已绑定应用 $app_id"
}

cmd_new_app() {
  rm -f "$WORK/newapp.log"
  nohup lark-cli config init --new --brand feishu --lang zh > "$WORK/newapp.log" 2>&1 &
  echo $! > "$WORK/newapp.pid"
  local url; url=$(extract_url "$WORK/newapp.log") || { cat "$WORK/newapp.log"; die "没拿到创建链接"; }
  show_link "$url"
  echo "用户在浏览器里完成创建后，执行：setup.sh wait-new-app"
}

cmd_login() {
  local scope_args=(--recommend)
  [ "${1:-}" = "all" ] && scope_args=(--domain all)
  rm -f "$WORK/login.log"
  nohup lark-cli auth login "${scope_args[@]}" > "$WORK/login.log" 2>&1 &
  echo $! > "$WORK/login.pid"
  local url; url=$(extract_url "$WORK/login.log") || { cat "$WORK/login.log"; die "没拿到授权链接（应用有未发布/审核中版本时也会这样，见排障）"; }
  show_link "$url"
  echo "用户扫码/点授权后，执行：setup.sh wait-login"
}

cmd_agents_note() {
  local f="$HOME/.codex/AGENTS.md" mark="<!-- feishu-setup -->"
  mkdir -p "$(dirname "$f")"
  grep -qF "$mark" "$f" 2>/dev/null && { echo "AGENTS.md 已有飞书说明，跳过"; return 0; }
  cat >> "$f" <<'EOF'

<!-- feishu-setup -->
## 飞书
- 本机已装飞书官方 CLI `lark-cli` 并完成授权，操作飞书（消息、文档、表格、多维表格、日历、审批等）一律用它，配合 `lark-*` 技能。
- 每条 lark-cli 命令前带 `LARK_CLI_NO_PROXY=1`。
- 写操作（发消息、改文档等）先跟我确认对象和内容。
- 报授权过期 / 找不到 lark-cli 时，调用 `feishu-setup` 技能修复。
EOF
  echo "已写入 ${f}"
}

cmd_verify() {
  local st name oid
  st=$(auth_json)
  name=$(printf '%s' "$st" | json_get 'j.identities&&j.identities.user&&j.identities.user.userName')
  oid=$(printf '%s' "$st"  | json_get 'j.identities&&j.identities.user&&j.identities.user.openId')
  echo "当前身份：$(printf '%s' "$st" | json_get 'j.identity')  用户：${name:-未授权}  token：$(printf '%s' "$st" | json_get 'j.identities&&j.identities.user&&j.identities.user.tokenStatus')"
  [ -n "$oid" ] || die "用户未授权，先执行 setup.sh login"
  lark-cli im +messages-send --as bot --user-id "$oid" \
    --text "✅ 飞书已接入，可以让 AI 助手帮你发消息、读文档、操作表格了。" \
    && echo "测试消息已发给 ${name}，请在飞书确认收到。" \
    || echo "测试消息发送失败：按上面报错处理（多为机器人能力未开 / 缺 im:message 权限 / 版本未发布）"
}

case "${1:-}" in
  check)        cmd_check ;;
  install)      cmd_install ;;
  bind)         cmd_bind "${2:-}" ;;
  new-app)      cmd_new_app ;;
  wait-new-app) wait_bg newapp ;;
  login)        cmd_login "${2:-}" ;;
  wait-login)   wait_bg login && cmd_check ;;
  agents-note)  cmd_agents_note ;;
  open-console) open_url "https://open.feishu.cn/app"; echo "已打开飞书开发者后台：https://open.feishu.cn/app" ;;
  verify)       cmd_verify ;;
  *) echo "用法：$0 check|install|bind <APP_ID>|new-app|wait-new-app|open-console|login [all]|wait-login|agents-note|verify"; exit 1 ;;
esac
