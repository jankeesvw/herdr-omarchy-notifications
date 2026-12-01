// A Herdr notification as arguments for omarchy-notification-send. Only what it
// takes since Omarchy 4.0.

const LOGIN = /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run hc machine login \1$/;

// The sender reads a leading dash as an option, so text never starts with one.
const text = (value) => String(value ?? "").replace(/^(?=-)/, " ");

// Omarchy has its own times on screen; a longer one asked for with
// notify({ timeout }) is passed on.
const duration = (timeout) => (Number.isFinite(timeout) && timeout > 0 ? ["-t", String(Math.round(timeout))] : []);

// Good news is quiet; what needs the person or went wrong is not. Critical is
// for what must not be missed: in Omarchy it stays until it's clicked.
const urgency = (level) => (level === "error" || level === "warning" ? "normal" : "low");

// What the agent is working on, from its terminal's title. Agents put a status
// glyph before it, and call it after themselves or the folder until they know.
export function topic(agent) {
  const title = (agent?.title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}~/]+/u, "").trim();
  const plain = [agent?.program?.name, agent?.program?.key, agent?.app, agent?.address];
  const telling = title && !/^[~/]/.test(title) && !/^\S+@\S+/.test(title) && !plain.includes(title) && !plain.includes(title.toLowerCase());
  return telling ? title : null;
}

// Where it is: "Space / Tab". An unnamed tab is a number, said only when the
// space has more than one.
export function place({ space_name: space, tab_name: tab, tabs = 1 }) {
  if (!tab || tab === space) return space ?? "";
  if (!/^\d+$/.test(tab)) return `${space} / ${tab}`;
  return tabs > 1 ? `${space} / tab ${tab}` : space;
}

// The session is the title; what happened and where is the line under it.
// Herdr says "Claude Code finished": the picture says which agent, so its name
// goes, unless the terminal has a name of its own ("reviewer finished").
function words(n, agent) {
  const session = topic(agent);
  if (!session) return [n.title || n.body || "Herdr", agent ? place(agent) : n.title ? n.body : ""];
  const name = `${agent.program?.name} `;
  const news = n.title?.startsWith(name) ? n.title.slice(name.length).replace(/^./u, (c) => c.toUpperCase()) : n.title;
  return [session, [news, place(agent)].filter(Boolean).join(" · ")];
}

export function notification(n, { mod, agent = null }) {
  const login = LOGIN.exec(n.body ?? "");
  const [title, body] = login ? [`${login[1]} needs a login`, `Click to copy: hc machine login ${login[1]}`] : words(n, agent);
  const click = login
    ? ["wl-copy", `hc machine login ${login[1]}`]
    : ["bash", `${mod}/open`, ...(n.action?.name ? [n.action.name, JSON.stringify(n.action.args ?? {})] : [])];
  return [
    "--app-name", "Herdr",
    "-i", "herdr-app",
    "-u", urgency(n.level),
    ...duration(n.timeout),
    text(title),
    ...(body ? [text(body)] : []),
    "--exec", ...click,
  ];
}
