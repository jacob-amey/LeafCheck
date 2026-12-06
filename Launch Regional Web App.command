#!/bin/zsh
set -eu
APP_DIR="${0:A:h}"

for interpreter in "${LEAFCHECK_PYTHON:-}" "$APP_DIR/.venv/bin/python"; do
  if [[ -x "$interpreter" ]] && "$interpreter" -c 'import importlib.util, sys; sys.exit(0 if all(importlib.util.find_spec(m) for m in ("torch", "PIL")) else 1)' >/dev/null 2>&1; then
    browser_args=()
    if [[ "${LEAFCHECK_OPEN_BROWSER:-1}" != 0 ]]; then browser_args=(--open-browser); fi
    exec "$interpreter" -B "$APP_DIR/server.py" "${browser_args[@]}" "$@"
  fi
done

print "LeafCheck needs its own Python environment. Follow Mac first-time setup in README.md:"
print "  cd ${(q)APP_DIR}"
print '  python3.14 -m venv .venv'
print '  .venv/bin/python -m pip install -r requirements-lock.txt'
print 'Then open this launcher again.'
if [[ -t 0 ]]; then read -r 'reply?Press Return to close. '; fi
exit 1
