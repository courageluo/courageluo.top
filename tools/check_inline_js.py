import pathlib
import re
import subprocess
import tempfile

root = pathlib.Path(__file__).resolve().parent.parent
errors = []
count = 0
for p in sorted(root.rglob("*.html")):
    rel = p.relative_to(root).as_posix()
    if rel.startswith((".git/", "libs/", "tools/")):
        continue
    text = p.read_text(encoding="utf-8", errors="replace")
    for i, m in enumerate(re.finditer(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", text, re.S)):
        code = m.group(1).strip()
        if not code:
            continue
        count += 1
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
            f.write(code)
            tmp = f.name
        r = subprocess.run(["node", "--check", tmp], capture_output=True, text=True)
        if r.returncode != 0:
            errors.append((rel, i, r.stderr.strip().splitlines()[:3]))
        pathlib.Path(tmp).unlink()
if errors:
    for e in errors:
        print("ERROR", e)
    raise SystemExit(1)
print(f"Inline JS syntax OK: {count} script blocks checked.")
