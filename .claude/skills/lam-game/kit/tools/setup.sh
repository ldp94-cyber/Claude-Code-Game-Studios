#!/usr/bin/env bash
# setup.sh <folder> : make a Python with Blender (bpy), numpy and pillow in <folder>/ven, outside
# the project. Only new models, plants and skies need it; the kit's own store does not.
# Prints: python <path>. About 400 MB. Needs uv, or python3 with venv.
set -eu
[ $# -eq 1 ] || { echo "usage: setup.sh <folder outside the project>" >&2; exit 2; }
mkdir -p "$1"; D="$(cd "$1" && pwd)/ven"
if [ ! -x "$D/bin/python" ]; then
  if command -v uv >/dev/null 2>&1; then uv venv -q --python 3.13 "$D"; else python3 -m venv "$D"; fi
fi
if ! "$D/bin/python" -c 'import bpy, PIL, numpy, scipy' >/dev/null 2>&1; then
  if command -v uv >/dev/null 2>&1; then uv pip install -q --python "$D/bin/python" bpy==5.3.1 numpy pillow scipy; else "$D/bin/python" -m pip install -q bpy==5.3.1 numpy pillow scipy; fi
fi
"$D/bin/python" -c 'import bpy, PIL, numpy, scipy'
printf 'python\t%s\n' "$D/bin/python"
