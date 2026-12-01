#!/bin/bash

# Runs `send` with a fake omarchy-notification-send that records how it was
# called, and looks at the picture it drew: test/send_test.sh

here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
send="$here/../mods/omarchy-notifications/send"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
mkdir "$root/bin"
failed=0

cat >"$root/bin/omarchy-notification-send" <<EOF
#!/bin/bash
{ printf '[%s]' "\$@"; echo; } >$root/log
exit \${FAKE_EXIT:-0}
EOF
chmod +x "$root/bin/omarchy-notification-send"
export PATH="$root/bin:$PATH"

is() {
  if [[ $2 == "$3" ]]; then echo "ok   $1"; else
    echo "FAIL $1"; echo "  want: $3"; echo "  got:  $2"; failed=1
  fi
}
has() {
  if [[ $2 == *"$3"* ]]; then echo "ok   $1"; else
    echo "FAIL $1"; echo "  want: ...$3..."; echo "  got:  $2"; failed=1
  fi
}

# drawn <icon's svg> <tint>: the picture for it
drawn() {
  printf '%s' "$1" >"$root/icon.svg"
  bash "$send" "$root/data/agent-done.svg" "$root/icon.svg" "#1c1d21" "#ffffff" "$2" "#6ba4ff" -- -u low Title
  cat "$root/data/agent-done.svg"
}

out=$(drawn '<svg fill="currentColor" viewBox="0 0 24 24"><title>Cursor</title><path d="M0 0z"></path></svg>' true)
is "the notification carries the picture" "$(cat "$root/log")" "[--image][$root/data/agent-done.svg][-u][low][Title]"
has "a one-color glyph takes the program's color" "$out" 'fill="#ffffff"><path d="M0 0z"></path></g>'
has "the glyph is centered" "$out" 'translate(18.000 18.000) scale(2.5000)'
has "the dot has the status color" "$out" 'r="12" fill="#6ba4ff"'
is "no title is left to show" "${out//*<title*/title}" "$out"

out=$(drawn '<svg width="24" height="24" viewBox="0 0 24 24"
  fill="none" stroke="currentColor" stroke-width="2"><path d="M1 1"/></svg>' true)
has "an outline stays an outline" "$out" 'fill="none" stroke="#ffffff" stroke-width="2"'

out=$(drawn '<svg viewBox="0 0 24 24"><path fill="#D97757" d="M0 0z"/></svg>' false)
has "a colored icon keeps its colors" "$out" 'fill="#D97757"'

out=$(drawn '<svg viewBox="-10 0 100 50"><path/></svg>' true)
has "any viewBox is centered" "$out" 'translate(24.000 33.000) scale(0.6000)'

out=$(drawn '<svg width="24" height="24"><path/></svg>' true)
has "a size will do for a viewBox" "$out" 'scale(2.5000)'

rm -rf "$root/data"
printf 'not an svg' >"$root/icon.svg"
bash "$send" "$root/data/agent-done.svg" "$root/icon.svg" "" "" true "" -- Title
is "an unreadable icon still sends" "$(cat "$root/log")" "[Title]"
is "and leaves no files" "$(ls "$root/data")" ""

bash "$send" "" "" "" "" "" "" -- Title "a 'body' \$x"
is "no icon, no picture" "$(cat "$root/log")" "[Title][a 'body' \$x]"

printf 'png' >"$root/icon.png"
bash "$send" "" "$root/icon.png" "" "" "" "" -- Title
is "another picture goes as it is" "$(cat "$root/log")" "[--image][$root/icon.png][Title]"

FAKE_EXIT=3 bash "$send" "" "" "" "" "" "" -- Title
is "a failure is passed on" "$?" 3

exit $failed
