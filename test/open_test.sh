#!/bin/bash

# Runs the click with a fake herdr-app and omarchy-launch-or-focus that record
# how they were called: test/open_test.sh

here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
open="$here/../mods/omarchy-notifications/open"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
mkdir "$root/bin"
failed=0

# herdr-app answers `status` only while $root/up exists; the launcher makes it.
cat >"$root/bin/herdr-app" <<EOF
#!/bin/bash
[[ \$1 == status ]] && { [[ -e $root/up ]]; exit; }
{ printf 'herdr-app'; printf ' [%s]' "\$@"; echo; } >>$root/log
EOF
cat >"$root/bin/omarchy-launch-or-focus" <<EOF
#!/bin/bash
{ printf 'focus'; printf ' [%s]' "\$@"; echo; } >>$root/log
touch $root/up
EOF
chmod +x "$root/bin"/*

check() {
  local name=$1 want=$2; shift 2
  : >"$root/log"
  PATH="$root/bin:$PATH" bash "$open" "$@"
  local got; got=$(cat "$root/log")
  if [[ $got == "$want" ]]; then echo "ok   $name"; else
    echo "FAIL $name"; echo "  want: $want"; echo "  got:  $got"; failed=1
  fi
}

focus="focus [^herdr-app\$] [uwsm-app -- '$root/bin/herdr-app']"

touch "$root/up"
check "only the window" "$focus"
check "the agent, then the window" "herdr-app [do] [agent.focus] [{\"terminal\":\"t7\"}]
$focus" agent.focus '{"terminal":"t7"}'
check "a command without arguments" "herdr-app [do] [app.settings] [{}]
$focus" app.settings

rm "$root/up"
check "starts Herdr when it isn't running" "$focus
herdr-app [do] [agent.focus] [{\"terminal\":\"t7\"}]
$focus" agent.focus '{"terminal":"t7"}'

exit $failed
