// Static inventory only. Never expand shell input, read referenced scripts or
// expose arbitrary arguments, paths, inline programs or heredoc contents.
const commands = new Set(`awk basename bash base64 cat cd chmod cmp column command cp curl cut date df diff dirname du
  echo env exit export false fd file find git gh grep head hostname id jq kill ln ls mkdir mktemp mv node npm npx
  openssl perl playwright playwright-cli pnpm printf ps pwd python python3 read readlink realpath rg rm rmdir
  sed set sh sha256sum shasum sleep sort stat tail tar tee test timeout touch tr true uname uniq unset unzip wait wc wget which
  whoami xargs yarn zip`.split(/\s+/));
const subcommands = {
  git: "add apply archive branch cat-file checkout cherry-pick clone commit config describe diff fetch grep init log ls-files ls-remote ls-tree merge merge-base pull push rebase remote reset restore rev-list rev-parse show stash status switch tag worktree",
  gh: "api auth issue pr release repo run search workflow",
  npm: "ci exec install list ls prefix root run test view",
  npx: "playwright playwright-cli",
};
const scripts = new Set(`addons.mjs bibliography.mjs build/cli.mjs card/finish.mjs refresh/evidence.mjs
  scaffold.mjs serve.mjs split-deck.mjs split-slides.mjs story/check.mjs story/dossier.mjs story/handoff.mjs
  story/merge-slides.mjs story/rank.mjs story/receive.mjs verify/arrows.mjs verify/ci.mjs verify/diagnose.mjs
  verify/gallery.mjs verify/images.mjs verify/overflow.mjs verify/shoot.mjs verify/slide.mjs verify/smoke.mjs
  verify/social-card.mjs verify/social.mjs verify/walk.mjs tts/voice.mjs reflection/audit.js reflection/digest.mjs`.split(/\s+/));

function label(words) {
  let i = 0;
  while (/^(?:[a-zA-Z_]\w*=|(?:env|command|exec|time|if|then|else|elif|do|while|until|!)$)/.test(words[i])) i++;
  if (words[i] === "timeout" && /^\d+(\.\d+)?[smhd]?$/.test(words[i + 1])) i += 2;
  if (!words[i] || /^(?:fi|done|for|case|esac|[{}]|\$|[0-9]*[<>].*)$/.test(words[i])) return null;
  const name = words[i++].split("/").at(-1);
  if (name === "[" || name === "[[") return "test";
  if (name.startsWith("$")) return "dynamic";
  if (!commands.has(name)) return "other";
  if (name === "node") {
    if (["--test", "--check", "-c", "--version"].includes(words[i])) return `node ${words[i]}`;
    if (["--input-type=module", "--input-type=commonjs"].includes(words[i])) i++;
    if (["-e", "--eval", "-p", "--print", "-"].includes(words[i]) || !words[i]) return "node inline";
    const parts = words[i].split("/");
    const script = scripts.has(parts.at(-1)) ? parts.at(-1) : parts.slice(-2).join("/");
    if (!scripts.has(script)) return name;
    const action = words[i + 1];
    if (script === "story/rank.mjs" && /^(signals|liveness|score|total|rank|store|locate)$/.test(action)) return `node ${script} ${action}`;
    return `node ${script}`;
  }
  if (name === "git") {
    while (/^-/.test(words[i])) i += ["-C", "-c", "--git-dir", "--work-tree"].includes(words[i]) ? 2 : 1;
  }
  if (!subcommands[name]?.split(" ").includes(words[i])) return name;
  const verb = `${name} ${words[i]}`;
  if (name === "gh" && /^(pr|issue|run|repo)$/.test(words[i]) &&
      /^(view|list|create|edit|comment|diff|checks|watch)$/.test(words[i + 1])) return `${verb} ${words[i + 1]}`;
  return verb;
}

function bashCommands(command) {
  const counts = new Map();
  const words = [], heredocs = [];
  let word = "", quote = "", delimiter = false;
  function endWord() {
    if (word && delimiter) { heredocs.push(word); delimiter = false; }
    else if (word) words.push(word);
    word = "";
  }
  function endCommand() {
    endWord();
    const name = label(words);
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    words.length = 0;
  }
  for (const line of (typeof command === "string" ? command : "").split(/\r?\n/)) {
    if (heredocs.length) {
      if (line.replace(/^\t+/, "") === heredocs[0]) heredocs.shift();
      continue;
    }
    let continued = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === "\\" && quote !== "'") {
        if (++i === line.length) continued = true;
        else word += line[i];
      } else if (quote) {
        if (c === quote) quote = "";
        else word += c;
      } else if (`'"\``.includes(c)) quote = c;
      else if (c === "#" && !word) break;
      else if (/\s/.test(c)) endWord();
      else if (line.startsWith("<<<", i)) { endWord(); i += 2; }
      else if (line.startsWith("<<", i)) {
        endWord();
        delimiter = true;
        i += line[i + 2] === "-" ? 2 : 1;
      } else if (c === "&" && (line[i - 1] === ">" || line[i + 1] === ">")) word += c;
      else if (";|&()".includes(c)) endCommand();
      else word += c;
    }
    if (!quote && !continued) endCommand();
  }
  if (!counts.size) counts.set("other", 1);
  return counts;
}

module.exports = { bashCommands };
