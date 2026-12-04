#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec python3 - "$@" <<'PY'
import json
import re
import sys
from pathlib import Path

module = Path("module.prop")
lines = module.read_text().splitlines()
props = dict(line.split("=", 1) for line in lines if "=" in line)
args = sys.argv[1:]
if len(args) > 2:
    sys.exit("Usage: sync_fork_meta.sh [VERSION] [VERSION_CODE]")
version = args[0] if args else props.get("version", "")
code = args[1] if len(args) == 2 else props.get("versionCode", "")
if not re.fullmatch(r"V[0-9]+\.[0-9]+\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?", version):
    sys.exit("Invalid version")
if not re.fullmatch(r"[1-9][0-9]*", code) or int(code) > 2147483647:
    sys.exit("Invalid versionCode")

repo = "SunW1011/Sound_And_Emoji_IOS"
raw = f"https://raw.githubusercontent.com/{repo}/main"
updates = {"version": version, "versionCode": code, "author": "SentinelData x SunW1011",
           "updateJson": f"{raw}/update.json"}
result = []
for line in lines:
    key = line.partition("=")[0]
    if key not in updates:
        result.append(line)
    elif key not in {item.partition("=")[0] for item in result}:
        result.append(f"{key}={updates[key]}")
for key, value in updates.items():
    if not any(line.startswith(f"{key}=") for line in result):
        result.append(f"{key}={value}")

ota = Path("update.json")
payload = {
    "version": version,
    "versionCode": int(code),
    "zipUrl": f"https://github.com/{repo}/releases/download/{version}/Sound_And_Emoji_IOS_{version}.zip",
    "changelog": f"{raw}/CHANGELOG.md",
}
module.write_text("\n".join(result) + "\n")
ota.write_text(json.dumps(payload, indent=2) + "\n")
assert json.loads(ota.read_text()) == payload
PY
