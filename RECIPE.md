# Herdr Omarchy Notifications

Herdr's notifications handed to Omarchy: the session as the title, what happened and where under it, the agent's icon with a status dot, and a click that goes to the agent.

![Herdr Omarchy Notifications](preview.png)

## What you see

- **An agent's notification**: title, the terminal's title without its status glyph ("Fix rounding in the cart"); below it "Needs you" or "Finished", a middle dot, and the space with its tab ("Webshop / Checkout"). An unnamed tab is "tab 2", and only when the space has more than one. A terminal with a name of its own keeps it ("reviewer finished · Webshop").
- **Without a telling title** (the agent's name, a path, `user@host`): Herdr's own words ("Claude Code needs you"), and the place below.
- **The picture**, 96px: the program's `tile` as a rounded square with a faint light edge, its icon 60px in the middle (in `color` when `tint`), a 12px dot bottom right in the theme's `blocked` (needs you) or `done` (finished).
- **Anything else**: its own title and body with Herdr's icon, or the icon it was posted with.

## How it behaves

- Finished is urgency low, errors and needs you are normal. A `timeout` posted with the notification is passed on.
- A click runs the notification's action with `herdr-app do` and focuses Herdr's window on its workspace. With no window open it starts Herdr and asks until the new window knows the terminal (10 seconds at most).
- "`<machine>` needs login" copies `hc machine login <machine>` instead.
- When the sender fails, the same notification is posted again with `inWindow: true` and drawn as a toast in Herdr.

## Built from

- **Mod** `mods/omarchy-notifications/`: `main.js` (the toast that closes itself, and the one it falls back to), `notification.js` (a notification as the sender's arguments), `send` (draws the picture, calls `omarchy-notification-send`), `open` (the click).
- **Layout**: `"toast": "omarchy-notifications"` on the root.
- **herdr**: `props`, `closeOverlay`, `notify`, `exec`, `agents`, `spaces`, `theme`, `run`, `appHome`, `checking`.
- **Omarchy**: `omarchy-notification-send` (only what it took in 4.0: `--app-name`, `-i`, `--image`, `-u`, `-t`, `--exec`), `omarchy-launch-or-focus`, `uwsm-app`, `wl-copy`.
- **Data**: `data/omarchy-notifications/<program>-<status>.svg`, drawn again for each notification, so it follows the theme.

## Watch out

- A closed copy's unfinished promises never settle. Sending starts in `close()`, in one program: that has 250 ms to report back, and runs on if it takes longer. Reading the icon with `readTextFile` first loses notifications.
- Herdr may draw one frame of the empty toast before the close arrives. The frame is Herdr's, a mod can't hide it.
- Qt draws the picture: no nested `<svg>`, no `currentColor`, no CSS.
- `omarchy-launch-or-focus` takes the command as one string; `-- command` is newer.
- The sender reads a leading dash as an option; titles and bodies get a space in front.

## Done when

- `node --test test/*.mjs`, `test/send_test.sh` and `test/open_test.sh` pass, and so does `herdr-app check`.
- A program that reports `blocked` in a tab you're not looking at gives an Omarchy notification with its icon and a dot, and no toast in Herdr.
- Clicking it from another workspace, or with Herdr closed, ends on that agent.
- With the notification service stopped, the toast shows in Herdr.
