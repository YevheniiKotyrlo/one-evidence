"""Puts the two hosts link-hosts.ts made in the place of the release's, in the One home of one side.

Usage: python3 put-hosts.py <One home> <output of link-hosts.ts>
"""
import hashlib
import json
import shutil
import sys
from pathlib import Path

home, hosts = map(Path, sys.argv[1:])
[runtime] = home.glob("native/installed/*/node_modules/@one/runtime-android-arm64/runtime.json")
manifest = json.loads(runtime.read_bytes())
for name in ("plain", "drawing"):
    entry = manifest["files"][manifest["hosts"][name]["file"]]
    placed, built = runtime.parent / entry["name"], hosts / name / "lib/arm64-v8a/libpeach.so"
    # a new file, since the installed one may be a hard link into a package cache
    placed.unlink()
    shutil.copyfile(built, placed)
    entry["sha256"] = hashlib.sha256(built.read_bytes()).hexdigest()
    print(name, entry["sha256"])
runtime.unlink()
runtime.write_bytes(json.dumps(manifest).encode())
