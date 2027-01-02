#!/usr/bin/env bash
# the browser for the share cards and the page checks. site-data.yml and site-check.yml both run this.
#
# 2027-01-02: one run sat here for over five minutes. nothing had failed, ubuntu's azure mirror was sending the font
# packages at a crawl, so the old "try three times if it fails" never started. now every try has a time limit, and the
# second try of the packages asks ubuntu's own server instead. a plain retry would ask the same slow one again.
# the third try goes back to the first list with the longest limit, in case the other server is the bad one.
# packages already downloaded are kept between tries. a normal run takes about 25 seconds.
#
# the version goes together with the ubuntu version in the two workflows: 1.56.1 has no browser build for 26.04.
set -uo pipefail
VERSION=1.56.1
NPM_LIMITS=${NPM_LIMITS:-60 60 60}              # seconds for each try
DEPS_LIMITS=${DEPS_LIMITS:-90 240 300}
BROWSER_LIMITS=${BROWSER_LIMITS:-120 120 120}
PAUSE=${PAUSE:-10}
MIRRORS=${APT_MIRRORS:-/etc/apt/apt-mirrors.txt}
PW=node_modules/.bin/playwright
SAVED=$(mktemp)

get_npm() { timeout -k 10 "$1" npm install --no-save "playwright@$VERSION"; }
# the limit sits inside sudo: only root can stop apt, and an apt left running would hold the lock the next try needs
get_deps() { sudo env "PATH=$PATH" timeout -k 10 "$1" "$PW" install-deps chromium </dev/null; }
get_browser() { timeout -k 10 "$1" "$PW" install chromium; }

before_deps() {      # $1 is the number of the try about to start
  [ "$1" -gt 1 ] || return 0
  sudo dpkg --configure -a || true               # a package cut off halfway is finished first
  [ -f "$MIRRORS" ] || return 0
  if [ "$1" -eq 2 ]; then
    cp "$MIRRORS" "$SAVED"
    # github lists its cloud's mirror first (azure, or amazon on some machines), then ubuntu's own servers
    if grep -vE 'priority:1$' "$SAVED" > "$SAVED.other" && [ -s "$SAVED.other" ]; then
      echo "asking ubuntu's own server instead of the cloud mirror"
      sudo cp "$SAVED.other" "$MIRRORS"
    fi
  elif [ -s "$SAVED" ]; then
    sudo cp "$SAVED" "$MIRRORS"
  fi
}

tries() {      # tries WHAT "limit limit limit" COMMAND [BEFORE]
  local n=0 rc secs
  for secs in $2; do
    n=$((n + 1))
    [ -z "${4:-}" ] || "$4" "$n"
    rc=0; "$3" "$secs" || rc=$?
    [ "$rc" -eq 0 ] && return 0
    if [ "$rc" -eq 124 ] || [ "$rc" -eq 137 ]; then echo "::warning::$1, try $n: stopped after $secs s, too slow"
    else echo "::warning::$1, try $n: failed with code $rc"; fi
    sleep "$PAUSE"
  done
  echo "::error::$1: no try worked"
  return 1
}

tries "playwright from npm" "$NPM_LIMITS" get_npm &&
tries "the system packages" "$DEPS_LIMITS" get_deps before_deps &&
tries "the browser" "$BROWSER_LIMITS" get_browser
