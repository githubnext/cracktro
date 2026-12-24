"""Run with Python and llguidance==1.3.0. No model or network required."""
import re
from llguidance import LLMatcher, LLTokenizer, TokenizerWrapper


class ByteVocabulary:
    tokens = [bytes([i]) for i in range(256)] + [b",4", b"3,4]", b",]", b"]0", b"<eos>"]
    eos_token_id = 260
    bos_token_id = None
    special_token_ids = [260]

    def __call__(self, data):
        return list(data)


grammar = 'start: "[" N ("," N)* "]"\nN: /[0-9]+/'
vocab = ByteVocabulary()
ids = [vocab.tokens.index(t) for t in [b"3", b",4", b"]", b"3,4]", b",]", b"]0"]]
viable = re.compile(rb"\[(?:[0-9]+,)*(?:[0-9]+\]?)?")
for slices in ([], None):
    tokenizer = LLTokenizer(TokenizerWrapper(vocab), slices=slices)
    for prefix, expected in [(b"[12", "111100"), (b"[12,", "100100"), (b"[12]", "000000")]:
        matcher = LLMatcher(tokenizer, grammar)
        matcher.consume_tokens(list(prefix))
        bits = int.from_bytes(matcher.compute_bitmask(), "little")
        assert not matcher.is_error(), matcher.get_error()
        result = "".join(str(bits >> i & 1) for i in ids)
        print("off" if slices == [] else "default", prefix, result, bin(bits).count("1"), matcher.is_accepting())
        assert result == expected
        assert matcher.is_accepting() == prefix.endswith(b"]")
        for i, token in enumerate(vocab.tokens):
            allowed = prefix.endswith(b"]") if i == vocab.eos_token_id else bool(viable.fullmatch(prefix + token))
            assert (bits >> i & 1) == allowed, (prefix, token)


class NestedVocabulary(ByteVocabulary):
    tokens = ByteVocabulary.tokens + [b"]]"]


nested = LLTokenizer(TokenizerWrapper(NestedVocabulary()))
recursive = 'start: s\ns: "[" s "]" | "x"'
for depth in (1, 2, 3, 16):
    matcher = LLMatcher(nested, '%llguidance {"no_forcing":true}\n' + recursive)
    matcher.consume_tokens(list(b"[" * depth + b"x"))
    bits = int.from_bytes(matcher.compute_bitmask(), "little")
    assert not matcher.is_error(), matcher.get_error()
    assert (bits >> 93 & 1) == 1
    assert (bits >> 261 & 1) == (depth >= 2)
    print("no_forcing depth", depth, "token ]]", bits >> 261 & 1)

for option, expected in [("", [93]), ('%llguidance {"no_forcing":true}\n', [93, 261])]:
    matcher = LLMatcher(nested, option + recursive)
    matcher.consume_tokens(list(b"[[x"))
    assert matcher.validate_tokens([261]) == 1
    if not option:
        assert matcher.compute_ff_tokens() == [93, 93]
    bits = int.from_bytes(matcher.compute_bitmask(), "little")
    allowed_ids = [i for i in range(nested.vocab_size) if bits >> i & 1]
    assert not matcher.is_error(), matcher.get_error()
    assert allowed_ids == expected
    print(option.strip() or "default", "after [[x", allowed_ids)


def byte_mask(terminal, prefix=b"", slices=None):
    env = LLTokenizer(TokenizerWrapper(vocab), slices=slices)
    spec = '%llguidance {"no_forcing":true}\nstart: X\nX: ' + terminal
    matcher = LLMatcher(env, spec)
    matcher.consume_tokens(list(prefix))
    bits = int.from_bytes(matcher.compute_bitmask(), "little")
    assert not matcher.is_error(), matcher.get_error()
    return {i for i in range(env.vocab_size) if bits >> i & 1}


words = [chr(cp).encode("utf-8") for cp in range(ord("α"), ord("ω") + 1)]
prefixes = {w[:n] for w in words for n in range(len(w) + 1)}
for prefix in sorted(prefixes):
    expected = {i for i, token in enumerate(vocab.tokens) if prefix + token in prefixes}
    if prefix in words:
        expected.add(vocab.eos_token_id)
    for slices in (None, []):
        assert byte_mask("/[α-ω]/", prefix, slices) == expected, prefix
    if len(prefix) < 2:
        print("Greek prefix", prefix.hex() or "empty", "next bytes", [f"{i:02X}" for i in sorted(expected)])

raw = "~ /(?s:.*)a(?s:.*)/"
restricted = "/(?s:.*)/ & " + raw
for terminal, expected in [(raw, "111"), (restricted, "001")]:
    mask = byte_mask(terminal)
    projection = "".join(str(int(i in mask)) for i in [0x61, 0x80, 0xCE])
    assert projection == expected
    print(terminal, "61 / 80 / CE:", projection)
assert 0x80 in byte_mask(raw, b"a")
assert vocab.eos_token_id in byte_mask(raw, b"a\x80")
assert vocab.eos_token_id not in byte_mask(restricted, b"\xce")
assert vocab.eos_token_id in byte_mask(restricted, b"\xce\xb1")
