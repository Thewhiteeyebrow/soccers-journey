"""Shared tokenizer: splits HTML into tags, raw blocks and text without changing a byte."""
import re
TOKEN = re.compile(r'(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<[^>]+>)', re.S | re.I)
ATTRS = ('alt', 'aria-label', 'title', 'placeholder', 'data-label', 'data-title', 'data-topic', 'data-desc', 'data-len')
META = re.compile(r'<meta\b[^>]*\b(?:name|property)="(description|og:title|og:description|og:site_name|twitter:title|twitter:description|og:image:alt|twitter:image:alt)"[^>]*>', re.I)
def norm(s): return re.sub(r'\s+', ' ', s).strip()
def has_words(s): return bool(re.search(r'[A-Za-z]{2,}', s))
def attr_iter(tag):
    for m in re.finditer(r'\b([a-zA-Z-]+)="([^"]*)"', tag):
        yield m
def segments(html):
    """Yield (kind, text) in document order for everything a visitor or a crawler can read."""
    out = []
    for tok in TOKEN.split(html):
        if not tok: continue
        if tok.startswith('<'):
            low = tok[:8].lower()
            if low.startswith('<!--') or low.startswith('<style'): continue
            if low.startswith('<script'):
                continue
            if low.startswith('<svg'):
                for m in re.finditer(r'<(title|text|desc)\b[^>]*>([^<]+)</\1>', tok):
                    if has_words(m.group(2)): out.append(('svg', norm(m.group(2))))
                for m in attr_iter(tok.split('>',1)[0] + '>'):
                    if m.group(1) in ATTRS and has_words(m.group(2)): out.append(('attr', norm(m.group(2))))
                continue
            if META.match(tok):
                c = re.search(r'\bcontent="([^"]*)"', tok)
                if c and has_words(c.group(1)): out.append(('meta', norm(c.group(1))))
                continue
            for m in attr_iter(tok):
                if m.group(1) in ATTRS and has_words(m.group(2)): out.append(('attr', norm(m.group(2))))
        else:
            if has_words(tok): out.append(('text', norm(tok)))
    return out
