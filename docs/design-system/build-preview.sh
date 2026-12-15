#!/bin/sh
# Wraps reference.html (artifact-format: no <html>/<head>/<body>) into a
# standalone document that opens directly in a browser.
# Re-run after editing reference.html.
set -e
cd "$(dirname "$0")"
{
  cat <<'HEAD'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  html{color-scheme:light dark}
  body{margin:0}
  img{max-width:100%}
  [hidden]{display:none!important}
</style>
HEAD
  # <title> and <style> from the source belong in <head>; the rest in <body>
  awk '/^<div class="shell">/{print "</head>\n<body>"} {print}' reference.html
  printf '</body>\n</html>\n'
} > preview.html
echo "preview.html rebuilt ($(wc -c < preview.html) bytes)"
