// Release workflow: one dispatch, a read-only test gate, then the only job that can write ships a pinned, attested tag
window.CracktroDeck.slide({
  id: "release-workflow",
  css: `
    /* Release workflow: YAML excerpt on the left lights the lines each stage of the job graph on the right uses */
    .ct-rw { display: grid; grid-template-columns: 600px minmax(0, 1fr); gap: 0 56px; align-items: start; }
    .ct-rw [data-step] { --cr-tween: opacity .45s ease, transform .45s cubic-bezier(.2,.9,.2,1), visibility 0s linear 0s; }
    .ct-rw .cr-reveal-item.cr-reveal-future { opacity: 0; visibility: hidden; transform: translateY(12px); --cr-tween: opacity .3s ease, transform .3s ease, visibility 0s linear .3s; }
    .ct-rw-yml { padding: 20px 22px 22px; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117e8; display: grid; gap: 2px; }
    .ct-rw-name { display: flex; gap: 18px; align-items: baseline; margin: 0 0 10px 12px; }
    .ct-rw-name code { font: 500 22px/1.2 var(--mono); color: #f0f6fc; }
    .ct-rw-name span { font: 500 15px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-rw-ln { padding: 1px 12px; border-radius: 8px; font: 400 20px/1.5 var(--mono); color: #9198a1; white-space: pre; --cr-tween: background .4s, color .4s; }
    .ct-rw-ln b { font-weight: 600; color: #c9d1d9; --cr-tween: color .4s; }
    :is([data-step="1"] [data-k~="1"], [data-step="2"] [data-k~="2"], [data-step="3"] [data-k~="3"], [data-step="4"] [data-k~="4"]) {
      background: color-mix(in srgb, var(--ac) 20%, transparent); color: #f0f6fc; }
    :is([data-step="1"] [data-k~="1"], [data-step="2"] [data-k~="2"], [data-step="3"] [data-k~="3"], [data-step="4"] [data-k~="4"]) b { color: var(--ac); }
    .ct-rw-flow { display: grid; gap: 18px; }
    .ct-rw-stage { position: relative; display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 20px; align-items: center;
      padding: 16px 22px; border: 1px solid #3d444d; border-radius: 16px; background: #151b23e0; --cr-tween: border-color .4s, box-shadow .4s; }
    .ct-rw-stage + .ct-rw-stage::before { content: "↓"; position: absolute; left: 86px; top: -22px; font: 700 22px/1 var(--mono); color: #9198a1; }
    :is([data-step="1"] [data-s="1"], [data-step="2"] [data-s="2"], [data-step="3"] [data-s="3"], [data-step="4"] [data-s="4"]) {
      border-color: var(--ac); box-shadow: 0 0 0 2px var(--ac), 0 14px 40px #000a; }
    .ct-rw-tag { justify-self: start; padding: 4px 12px; border-radius: 999px; font: 600 16px/1.3 var(--mono); letter-spacing: .06em; text-transform: uppercase;
      color: #9198a1; border: 1px solid #3d444d; white-space: nowrap; }
    .ct-rw-tag.read { color: #7ee2a8; border-color: #2f6f4a; }
    .ct-rw-tag.write { color: var(--ac); border-color: var(--ac); }
    .ct-rw-stage h3 { margin: 0; font: 600 26px/1.25 var(--sans, inherit); color: #f0f6fc; }
    .ct-rw-stage h3 code { font: 500 24px/1.2 var(--mono); color: var(--ac); }
    .ct-rw-chips { display: flex; flex-wrap: wrap; gap: 8px 10px; margin-top: 8px; }
    .ct-rw-chips span { padding: 3px 10px; border-radius: 8px; background: #010409; border: 1px solid #30363d; font: 400 18px/1.4 var(--mono); color: #c9d1d9; }
    .ct-rw-stop { margin-top: 6px; font: 500 17px/1.3 var(--mono); color: #ff7b72; }
    .ct-rw-note { margin: 0 0 0 12px; font: 400 16px/1.4 var(--mono); letter-spacing: .04em; color: #9198a1; }
    .ct-rw-preview { position: absolute; left: 27%; top: 32%; width: 46%; height: 35%; opacity: 0; pointer-events: none; }
    .ct-rw-preview text { fill: #f0f6fc; font: 600 25px var(--mono); }
    @media (prefers-reduced-motion: reduce) {
      .ct-rw [data-step], .ct-rw .cr-reveal-item.cr-reveal-future, .ct-rw-ln, .ct-rw-stage { --cr-tween: none; transform: none; }
    }
  `,
  build: ({ h, s, head, em, at, steps, preview }) => {
    // data-k lists the steps at which a YAML line lights: 1 dispatch, 2 tests gate, 3 release job, 4 published release.
    const ln = (on, ...parts) => h("div", { class: "ct-rw-ln", "data-k": on }, ...parts);
    const chips = (...items) => h("div", { class: "ct-rw-chips" }, ...items.map(t => h("span", {}, t)));
    const stage = (n, tag, tagClass, title, ...rest) =>
      h("div", { class: "ct-rw-stage", "data-s": String(n) }, h("span", { class: `ct-rw-tag ${tagClass}` }, tag), h("div", {}, h("h3", {}, ...[].concat(title)), ...rest));
    const el = h(
      "section",
      { class: "slide ct build" },
      head("Build · ship", ["Every release is ", em("tested"), " before it is tagged"], "This repository's release workflow: one button, a read-only gate, then the only job that may write."),
      h(
        "div",
        { class: "ct-rw" },
        h(
          "div",
          { class: "ct-rw-yml" },
          h("div", { class: "ct-rw-name" }, h("code", {}, ".github/workflows/release.yml"), h("span", {}, "excerpt")),
          ln("1", h("b", {}, "on:"), " workflow_dispatch"),
          ln("1", "  bump: ", h("b", {}, "patch | minor | major")),
          ln("1", h("b", {}, "concurrency:"), " release"),
          ln("2", h("b", {}, "permissions:"), " contents: read"),
          ln("", h("b", {}, "jobs:")),
          ln("2", "  ", h("b", {}, "tests:"), " test.sh fast"),
          ln("3", "  ", h("b", {}, "release:")),
          ln("3", "    ", h("b", {}, "needs:"), " tests"),
          ln("3", "    ", h("b", {}, "permissions:"), " contents: write"),
          ln("3", "      id-token · attestations: write"),
          ln("3", "    bump-version → runtime-bundle"),
          ln("3", "    ", h("b", {}, "actions/attest")),
          ln("4", "    ", h("b", {}, "gh release create"), " --generate-notes"),
          h("p", { class: "ct-rw-note" }, "every uses: pinned to a commit SHA")
        ),
        h(
          "div",
          { class: "ct-rw-flow" },
          at(1, stage(1, "dispatch", "", "A maintainer picks the bump", chips("patch", "minor", "major"))),
          at(2, stage(2, "read-only", "read", ["Job ", h("code", {}, "tests")], chips("fast suite", "no browser tests"), h("div", { class: "ct-rw-stop" }, "✗ red here: nothing is tagged"))),
          at(3, stage(3, "may write", "write", ["Job ", h("code", {}, "release")], chips("next vX.Y.Z", "reproducible .tar.gz", "provenance attested"))),
          at(4, stage(4, "product", "", "A GitHub release to pin", chips("tag", "cracktro-runtime-<tag>.tar.gz", "SHA256SUMS", "notes")))
        )
      )
    );
    el.append(preview(s("svg", {
      class: "ct-rw-preview", viewBox: "0 0 640 280",
      role: "img", "aria-label": "A manual dispatch passes a test gate before a release can be tagged.",
    },
      s("g", { fill: "none", stroke: "#9198a1", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("path", { d: "M175 110 H239 M225 96 L239 110 L225 124 M401 110 H465 M451 96 L465 110 L451 124" }),
        s("rect", { x: 32, y: 58, width: 143, height: 104, rx: 18 }),
        s("rect", { x: 239, y: 58, width: 162, height: 104, rx: 18 }),
        s("path", { d: "M482 58 H576 L611 93 V136 L576 162 H482 Z" })
      ),
      s("g", { fill: "none", stroke: "#7ee2a8", "stroke-width": 8, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("path", { d: "M76 110 H131 M117 96 L131 110 L117 124 M286 108 L310 130 L354 86" })
      ),
      s("circle", { cx: 566, cy: 110, r: 8, fill: "var(--ac)" }),
      s("text", { x: 103, y: 207, "text-anchor": "middle" }, "Dispatch"),
      s("text", { x: 320, y: 207, "text-anchor": "middle" }, "Tests"),
      s("text", { x: 546, y: 207, "text-anchor": "middle" }, "Tag")
    ), "visual"));
    const st = steps(el, 4);
    return {
      id: "release-workflow",
      group: "build",
      notes:
        "What: .github/workflows/release.yml starts only from workflow_dispatch: a maintainer picks a bump (patch, minor or major). The tests job runs the fast suite without browser tests and uses a read-only token. Only when it passes does the release job (needs: tests) compute the next vMAJOR.MINOR.PATCH tag with bump-version.mjs, build the runtime bundle reproducibly (SOURCE_DATE_EPOCH from the last commit), attest its build provenance with actions/attest, and run gh release create with generated notes, uploading cracktro-runtime-<tag>.tar.gz and SHA256SUMS. The concurrency group release queues releases instead of cancelling them, and every action is pinned to a commit SHA.\nWhy: Write rights (contents, id-token, attestations, artifact-metadata) live only in the job that publishes, after the tests pass, so a red suite can never produce a tag, and anyone can verify the asset's checksum and provenance before installing.\nWhen: Cut a release from the Actions tab or gh workflow run release.yml -f bump=minor; consumers pin installs to the new tag and verify with sha256sum -c SHA256SUMS and gh attestation verify (setup.md, Runtime release bundle).",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
