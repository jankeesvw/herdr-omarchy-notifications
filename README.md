# Herdr Omarchy Notifications

![Omarchy Notifications, a mod for Herdr](social.png)

The notifications of the [Herdr](https://herdr.dev) desktop app as [Omarchy](https://omarchy.org) notifications. When an agent finishes or needs you, you see it wherever you are, and one click takes you to it.

![Three agents' notifications](preview.png)

- **The session is the title.** What the agent is working on comes first. Under it: whether it finished or needs you, and its space and tab.
- **You see which agent.** The picture is the agent's own icon on its tile, with a dot in its status color from your Herdr theme.
- **Click to go there.** Herdr comes to the front from any workspace, on the right agent. If you closed Herdr, it starts first.
- **Omarchy's rules.** Do Not Disturb, fullscreen quiet time, your theme and the notification history work as for any other app.
- **Everything, not only agents.** Herdr's own notices and what other mods post with `notify()` come along. A machine that needs a login puts the command on your clipboard when you click it.
- **Nothing gets lost.** If Omarchy can't take a notification, it shows inside Herdr's window as before.

Herdr still plays its own sounds.

## Install

You need Omarchy 4 and Herdr 0.1.15 or newer (layouts choose their notification mod since then).

```sh
git clone https://github.com/jankeesvw/herdr-omarchy-notifications.git
cp -R herdr-omarchy-notifications/mods/omarchy-notifications ~/.config/herdr-app/mods/
```

Herdr's own layouts are read-only, so clone `main` and name the mod on its root:

```sh
herdr-app do layout.clone '{"name":"main","as":"main-omarchy"}'
sed -i '0,/"id": "root",/s//"id": "root",\n  "toast": "omarchy-notifications",/' ~/.config/herdr-app/layouts/main-omarchy.json
herdr-app do layout.switch '{"name":"main-omarchy"}'
```

In a layout of your own, add this line to the root:

```json
"toast": "omarchy-notifications",
```

Take the line out again to get Herdr's toasts back.

## How it works

Herdr opens the layout's toast mod for every notification. This one closes its toast straight away and starts `send`, which draws the picture and calls `omarchy-notification-send`. A click runs `open`, which runs the notification's command in Herdr (`herdr-app do agent.focus ...`) and brings its window to the front with `omarchy-launch-or-focus`.

One thing it can't hide: Herdr draws a toast's frame before the mod can close it, so with Herdr in view an empty one can show for a single frame in the corner.

## Test

```sh
node --test test/*.mjs
test/send_test.sh
test/open_test.sh
herdr-app check mods/omarchy-notifications
```

## License

MIT (`LICENSE`). The toast it falls back to inside Herdr's window follows the one that ships with [Herdr](https://herdr.dev), and the agents' icons come from your own Herdr; both keep Herdr's Apache License 2.0 (`LICENSE-APACHE`).
