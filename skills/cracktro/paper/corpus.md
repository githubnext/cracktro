# Paper discovery and ten benchmark cases

## Journey comparison

Open [journey.html](fixture/journey.html) locally with `?condition=A`, `B`,
`C` or `D`. Cases 1 and 2 below form a six-scene deck with two complete bands:
weighted influence and target alignment. All show the same synthetic inputs,
comparisons and limits. A uses static assertion and evidence, B animates the
paired encodings, C requires a reveal on every scene to inspect both states,
D alternates explanation, reversible investigation and reflection. These
experimental controls are not examples of release certification.

Run `node --test skills/cracktro/paper/fixture/journey.browser.test.mjs` from
the root. See [results and human protocol](https://github.com/githubnext/cracktro/blob/main/docs/adventure/report.md).

## Discovery protocol

Run from the repository root. Link discovery alone needs no install, browser
or deck. For PDF research add [**`--dump <new-directory>`**](dump.md) to the
discovery command; it also saves the original, page text, renders and visuals.

```sh
node skills/cracktro/paper/discover.mjs 1706.03762
node skills/cracktro/paper/discover.mjs arXiv:1706.03762v7
node skills/cracktro/paper/discover.mjs https://arxiv.org/pdf/1706.03762v7 --no-resolve
node skills/cracktro/paper/discover.mjs ./paper.pdf --resolve
node --test skills/cracktro/paper/discover.test.mjs
```

One input: arXiv ID or abs/pdf/html URL, public HTTPS paper URL, or local PDF
or UTF-8 text (including HTML, Markdown and TeX). Prefix local ID-like filenames
with `./`. For unversioned arXiv inputs, discovery reads submission history,
then requests the versioned abstract and PDF. Other URLs scan **that document
only**; supply a direct PDF URL to scan the full paper. Public URLs follow
[bibliography](../bibliography.md) network restrictions (no credentials,
query, fragment, private hosts or nonstandard ports). Limit: 32 MiB per paper
document. No downloaded code is run.

Save stdout JSON privately: `input`, `source`, optional bibliography `record`,
`documents` (location, detected format and SHA-256 of original bytes),
`candidates` (host, repo, link, foundIn, optional revision, pinned source
and record), `warnings`. A local path or mutable URL is **not** a pin: keep
the reviewed bytes and compare hashes before reuse. Fatal input or fetch
errors exit nonzero; partial discovery, including abstract-only results,
returns warnings. Check them before authoring.

Public inputs resolve up to five GitHub candidates via the bibliography
resolver. Local files stay offline unless `--resolve` explicitly permits
sending extracted GitHub repository identifiers to GitHub. `--no-resolve`
skips those lookups. A full commit link keeps its revision; otherwise the
snapshot is HEAD **at discovery**, not evidence of the original training
code. Retain the returned pin rather than silently refreshing. Up to 32
repository links are reported; manually review GitLab, Codeberg, Bitbucket
and legacy Google Code links, subgroups, truncated or wrapped URLs and
project pages. PDF scanning checks literal URLs and compressed object streams,
not OCR or arbitrary text encodings. No match does not establish absence.

## Reproducible observations

The first five cases were scanned as real PDFs from a fixed third-party
mirror, not as simulated HTTP responses. To repeat, change `id` to the
version in each heading:

```sh
id=1706.03762v7
node skills/cracktro/paper/discover.mjs "https://media.githubusercontent.com/media/tanioklyce-dev/robot_research/a284c494182e108ced9af468f06ae688731b3ca6/raw/$id.pdf"
```

Compare the PDF digest below, **not** the current default branch. Use the
canonical paper links for attribution; the mirror is a transport, not a
companion. Direct arXiv access was unavailable in the benchmark environment.
Cases 6–10 are paper-only controls, not claimed live discovery results.
The proposed interactions are small illustrative calculations, not reported
benchmark scores or reproductions. For each, ask for a prediction, change one
input, inspect the named observable, then reset and check the boundary.

### 1. [Attention Is All You Need — 1706.03762v7](https://arxiv.org/abs/1706.03762v7)

SHA-256 `bdfaa68d8984f0dc02beaca527b76f207d99b666d31d1da728ee0728182df697`.
One direct link: [Tensor2Tensor](https://github.com/tensorflow/tensor2tensor/tree/bafdc1b67730430d38d6ab802cbd51f9d053ba2e).
Its README cites the paper; compare [query scaling](https://github.com/tensorflow/tensor2tensor/blob/bafdc1b67730430d38d6ab802cbd51f9d053ba2e/tensor2tensor/layers/common_attention.py#L4702)
and [softmax](https://github.com/tensorflow/tensor2tensor/blob/bafdc1b67730430d38d6ab802cbd51f9d053ba2e/tensor2tensor/layers/common_attention.py#L1654)
to §3.2.1, Eq. 1.

**Mechanism reveal.** Start with an almost ignored value; work backwards
through weights to scores, then reveal the denominator. Hold logits `[6,2]`
and values `[2,10]` fixed. Divide scores by √16: first weight falls from
0.9820 to 0.7311; output rises from 2.144 to 4.152. Equal logits are a
negative control. Do not infer a BLEU gain from this head.

### 2. [Learning Transferable Visual Models From Natural Language Supervision — 2103.00020v1](https://arxiv.org/abs/2103.00020v1)

SHA-256 `6478b6e571a7d6fcd846d8ef77bfd60c285f1986abb8f475eedc43de403074f5`.
Select [CLIP](https://github.com/openai/CLIP/tree/d05afc436d78f1c48dc0dbf8e5980a9d471f35f6)
(`README.md` cites this ID; `clip/model.py`, `CLIP.forward`), not the second
hit, Detectron2.

**Matching puzzle.** Let readers pair two images with two captions, uncover
the similarity matrix, then score rows and columns separately (§2.3, Fig. 3).
For logits `[[2,1],[0,3]]`, swap caption columns while keeping diagonal
targets fixed: row top-1 matches drop from two to zero. Swap targets too
and the matches recover. This tests alignment, not learned image quality.

### 3. [Bootstrap Your Own Latent — 2006.07733v3](https://arxiv.org/abs/2006.07733v3)

SHA-256 `873e7b74d58e1e17806cf7a3cf6b80ead914559f36ed19313c749672eed0aa94`.
The [BYOL subdirectory](https://github.com/deepmind/deepmind-research/tree/f5de0ede8430809180254ee957abf36ed62579ef/byol)
names this paper in its README and points to `byol_experiment.py`.
The other result, `Philip-Bachman/amdim-public`, is not BYOL.

**Two clocks.** Animate the online branch jumping ahead, freeze it, and
challenge the reader to catch up with the target (§3, moving-average update).
Starting at zero with the online parameter fixed at 10, compare two ticks:
decay 0.9 gives 1 then 1.9; decay 0 copies 10 immediately. Parameter lag
alone cannot explain why representations avoid collapse.

### 4. [Decision Transformer — 2106.01345v2](https://arxiv.org/abs/2106.01345v2)

SHA-256 `6ff675a7b8286ca7bf8e01e4b90a41bf5c90f4c3c007e17fdb4d24e26fd05e28`.
The only direct GitHub hit, `karpathy/minGPT`, is infrastructure. Manual
follow-up: [authors' repository](https://github.com/kzl/decision-transformer/tree/e2d82e68f330c00f763507b3b01d774740bee53f)
links the paper in its README. Compare `gym/decision_transformer/evaluation/evaluate_episodes.py:125`
in normal mode, not delayed mode.

**Branching trajectory.** Begin at the desired ending and reconstruct the
conditioning tokens (§3, return-to-go). With target 8 and reward scale 1,
choose a first reward of 3 versus −2: next target becomes 5 versus 10.
Rewind before each choice. A conditioning token is not a guaranteed return.

### 5. [Efficient Estimation of Word Representations in Vector Space — 1301.3781v3](https://arxiv.org/abs/1301.3781v3)

SHA-256 `a44d7e22d2005752271c9cc1929c6462d4c8270916b063977992a883e3a54362`.
Historical `code.google.com/p/word2vec` link only. Use paper evidence;
do not substitute a modern port without reviewing its lineage.

**Reverse the arrows.** Place a missing word between two neighbors; reveal
CBOW, then flip prediction direction to skip-gram (§3, Fig. 1). For a fixed
interior token without subsampling, enlarge a symmetric radius from one to
two: skip-gram emits two then four center/context pairs, CBOW still has one
center target. At a sentence edge only one side remains.

### 6. [Observation of Gravitational Waves from a Binary Black Hole Merger — 1602.03837v1](https://arxiv.org/abs/1602.03837v1)

**Observation audit; no companion assumed.** Start from separated detector
traces, align them, then ask what a coincidence cannot prove. Figure 1
describes the Hanford trace shifted and inverted for comparison with
Livingston. Give two synthetic opposite-polarity pulses a 7 ms separation;
slide the later pulse earlier and invert it. The peak residual disappears
at 7 ms, not 0. Restore the delay and add noise: alignment is not a
false-alarm estimate or a reanalysis of detector data.

## Cross-domain controls

Use the publication editions below without executable companions. These
are proposed band boundaries (arrows), not a required structure. Compare
against the mechanism reveal of case 1 (machine learning) and the two-site
observation audit of case 6 (empirical). All numbers below are synthetic.

| Case and source | Candidate bands | Experiment and stopping check |
|---|---|---|
| 7. Algorithmic: Dijkstra, [A note on two problems in connexion with graphs](https://doi.org/10.1007/BF01386390), 1959, problem 2 | A tempting direct edge → frontier trace → why settling works | Trace A–C=5, A–B=2, B–C=1. C's tentative distance drops to 3 via B. Raise B–C to 4: direct wins. Keep lengths positive. |
| 8. Systems: Dean & Ghemawat, [MapReduce](https://www.usenix.org/publications/library/proceedings/osdi04/tech/full_papers/dean/dean.pdf), OSDI 2004, §§2.1, 4.3 | Where does traffic accumulate? → local combining vs global correctness | Map “a a b” and “a b” on separate workers. With one local sum per key per worker, shuffle records drop from 5 to 4; totals stay 3 and 2. Not a throughput estimate. |
| 9. Statistical: Efron, [Bootstrap Methods](https://doi.org/10.1214/aos/1176344552), 1979, one-sample bootstrap | One sample → many possible samples → simulation vs enumeration → limits | Resample two observations from {0,2} with replacement. Enumerate means 0,1,1,2; compare seeded Monte Carlo frequencies to 1/4,1/2,1/4. Without replacement the mean never varies. Don't infer population coverage. |
| 10. Theoretical: Shannon, [A Mathematical Theory of Communication](https://doi.org/10.1002/j.1538-7305.1948.tb01338.x), July 1948, theorem 2 | Which source surprises you? → axioms and boundary cases | Vary binary probability from 0 through 1/2 to 1. With base 2, entropy is 0,1,0 bits respectively (use the continuous limit at zero). Symmetry illustrates, but does not prove, uniqueness. |
