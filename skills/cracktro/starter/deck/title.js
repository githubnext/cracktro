// Title: the deck introduces itself and its first keys
window.CracktroDeck.slide({
  id: "title",
  css: `
    .ct-title-commands { position: relative; display: grid; gap: 12px; width: min(1500px, 100%); padding: 28px 36px; border: 1px solid #3d444d; border-radius: 14px; background: #0d1117e8; text-align: left; }
    .ct-title-command { display: grid; grid-template-columns: minmax(0, 1fr) 180px; gap: 20px; align-items: center; }
    .ct-title-command code { color: #e6edf3; font: 500 48px/1.35 var(--mono); overflow-wrap: anywhere; }
    .ct-title-copy { min-height: 48px; padding: 10px 12px; border: 1px solid #6e7681; border-radius: 9px; background: #21262d; color: #f0f6fc; font: 600 22px/1 var(--mono); white-space: nowrap; cursor: pointer; opacity: 0; pointer-events: none; transform: translateX(-8px); transition: opacity .16s ease, transform .16s ease, background .16s ease, color .16s ease; }
    .ct-title-command:hover .ct-title-copy, .ct-title-command:focus-within .ct-title-copy { opacity: 1; pointer-events: auto; transform: none; }
    .ct-title-copy:focus-visible { outline: 3px solid #8cf2a6; outline-offset: 3px; }
    .ct-title-copy[data-state="copied"] { border-color: #5fed83; background: #5fed83; color: #0d1117; }
    .ct-title-copy[data-state="error"] { border-color: #f85149; color: #ffb4a7; }
    .ct-title-copy-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (hover: none) { .ct-title-copy { opacity: 1; pointer-events: auto; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .ct-title-copy { transition: none; } }
  `,
  build: ({ h, letters, resetIndex, TITLE }) => {
    resetIndex();
    const command = (text, label) => {
      let timer, attempt = 0;
      const name = label[0].toUpperCase() + label.slice(1);
      const status = h("span", { class: "ct-title-copy-status", role: "status" });
      const report = copied => {
        button.textContent = copied ? "Copied!" : "Copy failed";
        button.dataset.state = copied ? "copied" : "error";
        status.textContent = copied ? `${name} copied.` : `Could not copy ${label}. Select and copy the text instead.`;
        timer = setTimeout(() => {
          button.textContent = "Copy";
          delete button.dataset.state;
          status.textContent = "";
        }, 1800);
      };
      const button = h("button", {
        type: "button",
        class: "ct-title-copy",
        "aria-label": `Copy ${label}`,
        onclick: async () => {
          const current = ++attempt;
          clearTimeout(timer);
          if (!window.CracktroDeck.reducedMotion() && button.animate) {
            button.animate([
              { transform: "scale(1)", boxShadow: "0 0 0 0 #5fed83aa" },
              { transform: "scale(1.12)", boxShadow: "0 0 0 14px #5fed8355", offset: .45 },
              { transform: "scale(1)", boxShadow: "0 0 0 22px #5fed8300" },
            ], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
          }
          try {
            if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
            await navigator.clipboard.writeText(text);
          } catch {
            if (current === attempt) report(false);
            return;
          }
          if (current === attempt) report(true);
        },
      }, "Copy");
      return h("div", { class: "ct-title-command" }, h("code", {}, text), button, status);
    };
    return {
      id: "title",
      group: "intro",
      notes:
        "What: A starter deck that explains itself: every slide teaches one part of the cracktro runtime or the skill that edits it.\nWhy: The fastest way to learn the keys is to use them while reading about them.\nWhen: Press → to step through, or G for the map; replace this deck with your own talk once you know your way around.",
      el: h(
        "section",
        { class: "slide ct ct-title home" },
        h("div", { class: "kicker" }, "SELF-TEACHING TALK DECK"),
        h("h1", {}, letters(TITLE, "l-grad")),
        h(
          "div",
          { class: "ct-title-commands" },
          command("gh skill install githubnext/cracktro skills/cracktro --agent universal --force", "install command"),
          command("/cracktro create deck", "agent prompt")
        )
      ),
    };
  },
});
