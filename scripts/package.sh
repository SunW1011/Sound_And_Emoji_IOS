#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec python3 - <<'PY'
import re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(".")
props = dict(line.split("=", 1) for line in Path("module.prop").read_text().splitlines() if "=" in line)
version = props["version"]
if not re.fullmatch(r"V[0-9]+\.[0-9]+\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?", version):
    raise SystemExit("Invalid version")
output = Path(f"Sound_And_Emoji_IOS_{version}.zip")
entries = [Path("module.prop"), Path("LICENSE"), *root.glob("*.sh"),
           Path("sepolicy.rule"), Path("system.prop")]
for name in ("META-INF", "system", "bin", "lib", "webroot"):
    entries.extend(path for path in Path(name).rglob("*") if path.is_file())
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for path in sorted(entries):
        if not any(part.startswith(".") for part in path.parts) and path.suffix != ".log":
            if path.is_symlink():
                raise SystemExit(f"Unexpected package symlink: {path}")
            archive.write(path)
print(output.resolve())
PY
