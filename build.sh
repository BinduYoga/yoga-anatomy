#!/bin/sh
# 1) Claude Artifact 版：單一檔案 index.html（字型、Claude 檢視器自帶的 CSP 與隔離）
# 2) 本機預覽：preview.html
# 3) GitHub Pages 版：docs/（外部 app.js、CSP、Referrer、本地 supabase-js＋SRI、機密掃描）
set -e
cd "$(dirname "$0")"
if command -v python >/dev/null 2>&1; then PY=python; else PY=python3; fi
# 0) 把正式網址的 QR code 和 VERSION 版本資訊寫進 src/shell.html（本機計算，不連網）
"$PY" tools/stamp.py
{ cat src/shell.html; echo '<script>'; cat src/figure.js src/data.js src/seq.js src/breath.js src/modules.js src/config.js src/sync.js src/app.js; echo '</script>'; } > index.html
{ printf '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%%}[hidden]{display:none!important}</style></head><body>'; cat index.html; echo '</body></html>'; } > preview.html
"$PY" tools/build_pages.py
