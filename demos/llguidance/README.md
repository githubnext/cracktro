# LLGuidance: One bit per token

This 40-slide talk follows a single token from regex derivatives through Earley recognition to a sampling mask. [Open the talk](https://githubnext.github.io/cracktro/demos/llguidance/).

From the repository root, run `node skills/cracktro/workspace.mjs preview demos/llguidance --port 0` and open the printed URL. Grid is the default. Press **I** to switch layouts, or open the [spatial spread for the lexer](https://githubnext.github.io/cracktro/demos/llguidance/?layout=spatial#nullable-number).

In spatial layout, use **Left/Right** to zoom out and browse slides, **Enter** to open the selected panel, and **Esc** to return to the spread. Inside a panel, **Space** advances and **Backspace** rewinds the original builds and slides. The spread shows a close crop of the existing diagrams; opening a panel restores the full diagram and its controls. Select Show evidence on measured slides to inspect the observations. The `slides/` directory contains the narration in `slides.md` order.

## Presenter route

Press N for notes. The following links also work as URL fragments in a running preview:

- [Derivative lab](index.html#derivative-lab): compare the two tags after i, if, and ifx before trying punctuation.
- [Mask replay](index.html#measured-replay): the initial detail shows the completed prefix and EOS; select each prefix to compare the six projected bits with the complete set of enabled IDs.
- [UTF-8 split](index.html#utf8-split): predict the continuation ranges before revealing them. Ask which alphabet the complement uses.
- [Nested recognition](index.html#same-lexer-different-mask): test two closes, add an opening bracket, and test again. Compare testing with consuming.
- [Slice proof](index.html#prefix-containment): distinguish failure to certify an entire slice from rejection of an individual token.
- [Cost distribution](index.html#mask-tail): compare frequency with time share, not a ratio of unrelated benchmark means.

## Reproduce the six-bit projection

In a fresh Python environment, install `llguidance==1.3.0` and run `python replay.py`. The script tests all 261 IDs at three prefixes with default slices and with slicing disabled. It compares each bit to an independent regular expression for the prefix closure of the list language, treating EOS separately. This is a correctness example, not a speed benchmark.

The second experiment adds ID 261 for two closing brackets. The encoder still emits one ID per byte. Compare default forcing and no_forcing after two opens and x. Validation accepts the combined token even when the default sampling mask selects the canonical single byte.

For the Unicode experiment, enumerate U+03B1 through U+03C9 and derive the prefix set of their UTF-8 encodings independently of LLGuidance. Compare all 261 mask bits at each of the 28 prefixes, with and without slices. Finally compare raw complement and complement restricted to valid UTF-8 on the three bytes 61, 80 and CE (hex).

## Technical sources

The upstream performance figures describe the authors' MaskBench workload, not this replay. Source snapshot:

- [README.md](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/README.md)
- [docs/optimizations.md](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/docs/optimizations.md)
- [parser/src/earley/regexvec.rs](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/parser/src/earley/regexvec.rs)
- [parser/src/earley/lexer.rs](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/parser/src/earley/lexer.rs)
- [parser/src/earley/parser.rs](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/parser/src/earley/parser.rs)
- [python/llguidance/_lib.pyi](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/python/llguidance/_lib.pyi)
- [docs/syntax.md](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/docs/syntax.md)
- [parser/src/tokenparser.rs](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/parser/src/tokenparser.rs)
- [docs/toktrie.md](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/docs/toktrie.md)
- [parser/src/earley/slicer.rs](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/parser/src/earley/slicer.rs)
- [docs/fast_forward.md](https://github.com/guidance-ai/llguidance/blob/59008fe59404acbe2f36a5bb95b491d0f623f31f/docs/fast_forward.md)

Cracktro runtime: GitHub Next, [MIT](../../LICENSE).
