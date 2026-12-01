// What Omarchy is asked to show: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { notification, place, topic } from "../mods/omarchy-notifications/notification.js";

const mod = "/mods/omarchy-notifications";
const args = (n, more) => notification(n, { mod, ...more });

// The words the real omarchy-notification-send puts on the bus, with busctl
// replaced by one that records them. Skipped where it isn't installed.
const hasSender = (() => { try { execFileSync("which", ["omarchy-notification-send"]); return true; } catch { return false; } })();
function sent(n) {
  const dir = mkdtempSync(join(tmpdir(), "herdr-omarchy-"));
  try {
    const out = join(dir, "argv");
    writeFileSync(join(dir, "busctl"), `#!/bin/bash\nprintf '%s\\0' "$@" > '${out}'\n`);
    chmodSync(join(dir, "busctl"), 0o755);
    execFileSync("omarchy-notification-send", args(n), { env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } });
    const words = execFileSync("cat", [out]).toString().split("\0").slice(0, -1);
    const at = words.indexOf("susssasa{sv}i") + 1;
    const [app, , icon, summary, body, , count, ...rest] = words.slice(at);
    const hints = {};
    for (let i = 0; i < Number(count); i++) hints[rest[i * 3]] = rest[i * 3 + 2];
    return { app, icon, summary, body, hints, timeout: rest[Number(count) * 3] };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const blocked = { title: "Claude Code needs you", body: "Webshop / 1", level: "error", action: { name: "agent.focus", args: { terminal: "t7" } }, overlay: "o1" };

test("an agent that needs you goes to that agent when clicked", () => {
  assert.deepEqual(args(blocked), [
    "--app-name", "Herdr", "-i", "herdr-app", "-u", "normal",
    "Claude Code needs you", "Webshop / 1",
    "--exec", "bash", `${mod}/open`, "agent.focus", '{"terminal":"t7"}',
  ]);
});

test("a finished agent is quiet", () => {
  assert.equal(args({ title: "Codex finished", level: "info" })[5], "low");
});

test("without an action a click shows the window", () => {
  assert.deepEqual(args({ title: "Saved" }).slice(-3), ["--exec", "bash", `${mod}/open`]);
});

const agent = { address: "t7", app: "claude-code", title: "✳ Fix the cart", space_name: "Webshop", tab_name: "1", program: { key: "claude", name: "Claude Code" } };

test("the session is the title, what happened and where the line under it", () => {
  const words = args(blocked, { agent });
  assert.deepEqual(words.slice(0, 8), [
    "--app-name", "Herdr", "-i", "herdr-app", "-u", "normal",
    "Fix the cart", "Needs you · Webshop",
  ]);
});

test("a terminal's own name stays", () => {
  assert.ok(args({ ...blocked, title: "reviewer finished" }, { agent }).includes("reviewer finished · Webshop"));
});

test("without a session title Herdr's words are the title", () => {
  const words = args(blocked, { agent: { ...agent, title: "✳ Claude Code" } });
  assert.deepEqual(words.slice(6, 8), ["Claude Code needs you", "Webshop"]);
});

test("the tab is said when it has a name or isn't alone", () => {
  assert.equal(place(agent), "Webshop");
  assert.equal(place({ ...agent, tabs: 3 }), "Webshop / tab 1");
  assert.equal(place({ ...agent, tab_name: "Review" }), "Webshop / Review");
});

test("a title that says nothing is left out", () => {
  for (const title of ["✳ Claude Code", "claude", "~/code/app", "/home/me", "me@box: ~", "", "t7"]) {
    assert.equal(topic({ ...agent, title }), null, title);
  }
  assert.equal(topic({ ...agent, title: "⠋ [web] login" }), "[web] login");
});

test("a timeout is passed on", () => {
  assert.ok(args({ title: "x", timeout: 12000 }).join(" ").includes("-t 12000"));
  assert.ok(!args({ title: "x" }).includes("-t"));
  assert.ok(!args({ title: "x", timeout: null }).includes("-t"));
});

test("a body without a title is the headline", () => {
  const words = args({ body: "only this" });
  assert.equal(words[6], "only this");
  assert.equal(words[7], "--exec");
});

test("a login is copied, not run", () => {
  assert.deepEqual(args({ title: "Machine", body: "vps needs login; run hc machine login vps" }).slice(6), [
    "vps needs a login", "Click to copy: hc machine login vps",
    "--exec", "wl-copy", "hc machine login vps",
  ]);
});

test("the sender takes it", { skip: !hasSender }, () => {
  const got = sent(blocked);
  assert.equal(got.app, "Herdr");
  assert.equal(got.icon, "herdr-app");
  assert.equal(got.summary, "Claude Code needs you");
  assert.equal(got.body, "Webshop / 1");
  assert.deepEqual(JSON.parse(got.hints["omarchy-exec-argv"]), ["bash", `${mod}/open`, "agent.focus", '{"terminal":"t7"}']);
});

test("text that looks like an option stays text", { skip: !hasSender }, () => {
  const got = sent({ title: "-p", body: "--exec", level: "info" });
  assert.equal(got.summary.trim(), "-p");
  assert.equal(got.body.trim(), "--exec");
  assert.deepEqual(JSON.parse(got.hints["omarchy-exec-argv"]), ["bash", `${mod}/open`]);
});

test("quotes, dollars and newlines arrive as they are", { skip: !hasSender }, () => {
  const got = sent({ title: "It's $HOME \"here\"", body: "one\ntwo `id`", action: { name: "x", args: { a: "'; $(id)\n" } } });
  assert.equal(got.summary, "It's $HOME \"here\"");
  assert.equal(got.body, "one\ntwo `id`");
  assert.deepEqual(JSON.parse(JSON.parse(got.hints["omarchy-exec-argv"])[3]), { a: "'; $(id)\n" });
});
