#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ -e content/generated/pdf-manifest.json || -e .next || -e .next-pdf ]]; then
  echo "Run validation in a disposable checkout without existing PDF or build output." >&2
  exit 1
fi
for env_file in .env .env.*; do
  if [[ "$env_file" != .env.example && -f "$env_file" ]]; then
    echo "Validation requires a checkout without environment files." >&2
    exit 1
  fi
done

test "$(node --version)" = "v$(cat .nvmrc)"
test "npm@$(npm --version)" = "$(node -p 'require("./package.json").packageManager')"
test "$(uv --version | awk '{print $2}')" = "0.12.3"

export CI=true NEXT_TELEMETRY_DISABLED=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1
export M1_12_GEMINI_COUNT_AUTHORIZATION=offline M1_12_UPSTASH_AUTHORIZATION=offline
unset PYTHONPATH

npm ci --ignore-scripts --engine-strict --no-audit --no-fund
npm audit
python_version="$(cat services/knowledge/.python-version)"
uv python install "$python_version" --no-bin
UV_PYTHON_DOWNLOADS=never uv sync --locked --project services/knowledge
services/knowledge/.venv/bin/python -m knowledge.provision_tokenizer
npm run validate:cv
npm run validate:courses
npm run typecheck
npm run lint
npm test
uv run --locked --offline --project services/knowledge \
  python -m pytest -c services/knowledge/pyproject.toml -q

# These are disposable build inputs. Remove the final receipt on every exit
# so the supported start and release verification cannot consume this output.
trap 'rm -f -- .next/pdf-delivery.json' EXIT
# Print inputs and their presentation dependencies still exercise generation.
# Unknown comparison bases also exercise it. Other changes can reuse the
# supplied bytes, subject to current-input and delivery validation.
disposition=render
if [[ "${PDF_COMPARISON_BASE:-}" =~ ^[0-9a-f]{40}$ ]] &&
   git cat-file -e "$PDF_COMPARISON_BASE^{commit}" &&
   git diff --quiet "$PDF_COMPARISON_BASE" HEAD -- \
     app/fonts app/globals.css ':(literal)app/[locale]/layout.tsx' ':(literal)app/[locale]/cv' \
     ':(glob)components/*.tsx' ':(glob)components/*.css' components/cv \
     lib/content lib/cv lib/courses lib/projects/parse.ts lib/projects/schema.ts lib/projects/media.ts \
     lib/rag/manifest.ts lib/theme i18n messages styles \
     package.json package-lock.json .nvmrc next.config.ts postcss.config.mjs proxy.ts tsconfig.json \
     scripts/build-site.ts scripts/generate-pdfs.ts scripts/inspect-pdf.py scripts/lib \
     services/knowledge/.python-version services/knowledge/pyproject.toml services/knowledge/uv.lock; then
  disposition="$(node --experimental-strip-types scripts/release-pdfs.ts)"
fi
case "$disposition" in
  reuse) npm run pdf:verify ;;
  render)
    PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright" \
      ./node_modules/.bin/playwright-core install chromium --no-shell --no-progress
    npm run pdf:generate
    ;;
  *) exit 1 ;;
esac
npm run build
printf '%s\n' 'CI validation only' > .next/validation-only
