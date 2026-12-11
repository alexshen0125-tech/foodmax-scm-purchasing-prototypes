#!/usr/bin/env bash
# 一键安装 feishu-setup 技能到 Codex（也装到 Claude Code，若存在）
set -euo pipefail
BASE="https://raw.githubusercontent.com/alexshen0125-tech/foodmax-scm-purchasing-prototypes/main/feishu-setup"
FILES="SKILL.md README.md scripts/setup.sh references/create-app.md references/scopes.json"

install_to() {
  local dir="$1/feishu-setup"
  mkdir -p "$dir/scripts" "$dir/references"
  for f in $FILES; do curl -fsSL "$BASE/$f" -o "$dir/$f"; done
  chmod +x "$dir/scripts/setup.sh"
  echo "已安装到 $dir"
}

install_to "$HOME/.codex/skills"
[ -d "$HOME/.claude" ] && install_to "$HOME/.claude/skills"
echo "完成。接下来读 ~/.codex/skills/feishu-setup/SKILL.md 按步骤配置飞书。"
