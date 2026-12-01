// Hands Herdr's notifications to Omarchy: named as the layout's "toast", this
// mod gets every one of them, closes its own toast before it shows and sends
// it as a desktop notification.
//
// When Omarchy can't take it (not installed, no shell running), it posts the
// same notification again with `inWindow`, and draws that one itself.

import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, appHome, checking, closeOverlay, exec, notify, props, run, spaces, theme } from "herdr";
import { notification } from "./notification.js";

const MOD = "omarchy-notifications";
const DOT = { error: "blocked", warning: "working", info: "done", success: "done" };

const mod = () => `${appHome()}/mods/${MOD}`;
const path = (file) => (!file || file.startsWith("/") ? file ?? "" : `${appHome()}/${file}`);

// What `send` draws the picture from: an agent's icon on its tile with a dot
// in its status color, else the notification's own icon as it is.
function picture(n, program) {
  const state = DOT[n.level] ?? "done";
  if (!program) return ["", path(n.icon), "", "", "", ""];
  const file = `${appHome()}/data/${MOD}/${program.key.replace(/[^\w.-]/g, "_")}-${state}.svg`;
  return [file, path(program.icon), program.tile ?? "", program.color ?? "", String(program.tint), theme()[state] ?? ""];
}

function send(n) {
  const terminal = n.action?.name === "agent.focus" ? n.action.args?.terminal : null;
  const found = terminal ? agents().find((a) => a.address === terminal) : null;
  const agent = found ? { ...found, tabs: spaces().find((s) => s.id === found.space)?.tabs.length } : null;
  return exec("bash", [`${mod()}/send`, ...picture(n, found?.program), "--", ...notification(n, { mod: mod(), agent })]);
}

export default class OmarchyNotification extends View {
  init() {
    const n = props() ?? {};
    if (checking() || n.inWindow || !n.overlay) return;
    this.hand = n;
    closeOverlay(n.overlay);
  }

  // Closing a copy ends what it's waiting for, so it's sent from here: this is
  // waited for a moment, and a program that has started runs on regardless.
  async close() {
    const n = this.hand;
    if (!n) return;
    this.hand = null;
    const failed = await send(n).then((sent) => sent.code !== 0 && sent.stderr.trim(), String);
    if (failed === false) return;
    console.log(`${MOD}: ${failed}`);
    const { overlay, ...again } = n;
    notify({ ...again, inWindow: true });
  }

  render() {
    const n = props() ?? {};
    if (!n.inWindow) return div();
    const t = theme();
    return h_flex()
      .id("notification")
      .size_full()
      .px(16)
      .gap(12)
      .items_center()
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (n.action?.name) run(n.action.name, n.action.args ?? {});
        closeOverlay(n.overlay);
      })
      .child(n.icon ? image(n.icon).w(18).h(18).flex_none() : div().size(8).rounded(4).flex_none().bg(t[DOT[n.level] ?? "accent"]))
      .child(
        v_flex()
          .flex_1()
          .overflow_hidden()
          .child(div().truncate().text_size(13).text_color(t.foreground).child(n.title ?? ""))
          .when(Boolean(n.body), (el) => el.child(div().truncate().text_size(12).text_color(t.muted).child(n.body))),
      );
  }
}
