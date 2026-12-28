#!/usr/bin/env python3
"""Spanish edition builder for Soccer's Journey.

Run after `node build.js`:   python3 i18n/build_es.py
Reads each English page listed in i18n/pages.json plus its translation file in i18n/es/,
and writes the Spanish copy under es/. The English source is the single source of markup and
script; only words change. It stops with a list if any visible English is left untranslated.
Also adds the language switch and hreflang tags to the English pages (safe to run twice).
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from seg import TOKEN, ATTRS, META, norm, has_words
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://soccersjourney.com'
PAGES = json.load(open(os.path.join(ROOT, 'i18n/pages.json')))   # [{src, url, tr:[files]}]
COMMON = json.load(open(os.path.join(ROOT, 'i18n/es/common.json')))
ES_URLS = {p['url']: '/es' + ('' if p['url'] == '/' else p['url']) for p in PAGES}
ES_URLS['/'] = '/es/'
KEEP = set(COMMON.get('keep', []))           # names and terms that stay as they are
ONLY = sys.argv[1:]                            # optional: build only these src paths

def es_url(u):
    return ES_URLS.get(u)

def absolutize(url, src):
    if not url or re.match(r'^(?:[a-z]+:|//|/|#|\?|data:)', url, re.I): return url
    base = os.path.dirname(src)
    p = os.path.normpath(os.path.join('/', base, url))
    if url.endswith('/') and not p.endswith('/'): p += '/'
    return p

def clean(u):
    """/about.html -> /about, /films/index.html -> /films/ (the site's clean addresses)."""
    path, sep, rest = re.match(r'^([^?#]*)([?#]?)(.*)$', u).groups()
    path = re.sub(r'/index\.html$', '/', path); path = re.sub(r'\.html$', '', path)
    return path, sep + rest

def tr(text, d, miss, kind):
    k = norm(text)
    if k in d: return d[k]
    if k in KEEP or not has_words(k): return None
    miss.append((kind, k)); return None

def swap(tok, new):
    lead = re.match(r'^\s*', tok).group(0); trail = re.search(r'\s*$', tok).group(0)
    return lead + new + trail

def fix_urls(tag, src):
    def one(m):
        name, val = m.group(1), m.group(2)
        if name.lower() in ('href', 'src', 'poster', 'action'):
            val = absolutize(val, src)
            if name.lower() == 'href' and val.startswith('/') and not re.search(r'\.(css|js|svg|png|jpg|webp|woff2|ico|mp4|vtt|json|xml|txt)(\?|$)', val):
                path, rest = clean(val)
                if es_url(path): val = es_url(path) + rest
        elif name.lower() == 'srcset':
            val = ', '.join(' '.join([absolutize(part.split()[0], src)] + part.split()[1:]) for part in val.split(',') if part.strip())
        return '%s="%s"' % (name, val)
    return re.sub(r'\b([a-zA-Z-]+)="([^"]*)"', one, tag)

def do_attrs(tag, d, miss):
    def one(m):
        if m.group(1) in ATTRS and has_words(m.group(2)):
            t = tr(m.group(2), d, miss, 'attr')
            if t is not None: return '%s="%s"' % (m.group(1), t.replace('"', '&quot;'))
        return m.group(0)
    return re.sub(r'\b([a-zA-Z-]+)="([^"]*)"', one, tag)

def do_jsonld(body, d):
    try: data = json.loads(body)
    except Exception: return body
    def walk(o):
        if isinstance(o, dict):
            for k, v in list(o.items()):
                if isinstance(v, str):
                    if k in ('name', 'headline', 'description', 'alternativeHeadline', 'caption', 'text', 'transcript', 'about', 'keywords') and norm(v) in d: o[k] = d[norm(v)]
                    elif k in ('url', '@id', 'mainEntityOfPage', 'item') and v.startswith(SITE):
                        path, rest = clean(v[len(SITE):] or '/')
                        if es_url(path): o[k] = SITE + es_url(path) + rest
                    elif k == 'inLanguage': o[k] = 'es'
                else: walk(v)
        elif isinstance(o, list):
            for x in o: walk(x)
    walk(data)
    return json.dumps(data, ensure_ascii=False)

def do_script(tok, page, d, jsrep, src, miss):
    head, body, tail = re.match(r'^(<script\b[^>]*>)(.*)(</script>)$', tok, re.S | re.I).groups()
    head = fix_urls(head, src)
    m = re.search(r'\bsrc="([^"]*)"', head)
    if m:
        es_js = COMMON.get('scripts', {}).get(m.group(1))
        if es_js: head = head.replace(m.group(1), es_js)
        return head + body + tail
    if 'application/ld+json' in head: return head + do_jsonld(body, d) + tail
    for en, es in jsrep:
        if en in body: body = body.replace(en, es); page['_hit'].add(en)
    return head + own(body, page['url']) + tail

def own(text, url):
    """This page's own full address, plain or URL-encoded, becomes its Spanish address."""
    if url == '/': return text
    from urllib.parse import quote
    en, es = SITE + url, SITE + ES_URLS[url]
    text = re.sub(re.escape(en) + r'(?![\w-])', es, text)
    return text.replace(quote(en, safe=''), quote(es, safe=''))

def switch_link(url, to_es):
    if to_es: return '<a class="lang" href="%s" lang="es" hreflang="es">Español</a>' % ES_URLS[url]
    return '<a class="lang" href="%s" lang="en" hreflang="en">English</a>' % url

def hreflang(url):
    return ''.join('<link rel="alternate" hreflang="%s" href="%s%s">\n' % (l, SITE, u) for l, u in (('en', url), ('es', ES_URLS[url]), ('x-default', url)))

def add_chrome(html, url, to_es):
    """Language switch at the end of the main menu, hreflang in the head. Idempotent."""
    if 'class="lang"' not in html:
        html, n = re.subn(r'(<nav\b[^>]*aria-label="(?:Main|Principal)"[^>]*>.*?)(</nav>)', lambda m: m.group(1) + switch_link(url, to_es) + m.group(2), html, count=1, flags=re.S)
        if not n: print('  ! no main menu found for the language switch:', url)
    if 'hreflang="x-default"' not in html:
        html = html.replace('</head>', hreflang(url) + '</head>', 1)
    return html

def build(page):
    src, url = page['src'], page['url']
    html = open(os.path.join(ROOT, src), encoding='utf8').read()
    d = dict(COMMON['text']); jsrep = list(COMMON.get('js', []))
    for f in page.get('tr', []):
        t = json.load(open(os.path.join(ROOT, 'i18n/es', f), encoding='utf8'))
        d.update(t.get('text', {})); jsrep += t.get('js', [])
    jsrep.sort(key=lambda p: -len(p[0])); page['_hit'] = set(); miss = []
    # English page first: add the switch and hreflang, write back only if changed
    en2 = add_chrome(re.sub(r'<a class="lang"[^>]*>[^<]*</a>', '', html) if False else html, url, True)
    if en2 != html: open(os.path.join(ROOT, src), 'w', encoding='utf8').write(en2)
    html = re.sub(r'<a class="lang"[^>]*>[^<]*</a>', '', en2)
    html = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?', '', html)
    out = []
    for tok in TOKEN.split(html):
        if not tok: continue
        if not tok.startswith('<'):
            if has_words(tok):
                t = tr(tok, d, miss, 'text')
                if t is not None: tok = swap(tok, t)
            out.append(tok); continue
        low = tok[:8].lower()
        if low.startswith('<!--'): out.append(tok); continue
        if low.startswith('<style'): out.append(tok); continue
        if low.startswith('<script'): out.append(do_script(tok, page, d, jsrep, src, miss)); continue
        if low.startswith('<svg'):
            def svgtext(m):
                t = tr(m.group(3), d, miss, 'svg') if has_words(m.group(3)) else None
                return m.group(1) + (swap(m.group(3), t) if t is not None else m.group(3)) + m.group(4)
            tok = re.sub(r'(<(title|text|desc)\b[^>]*>)([^<]+)(</\2>)', svgtext, tok)
            first, rest = tok.split('>', 1)
            out.append(do_attrs(first + '>', d, miss) + rest if False else do_attrs(first, d, miss) + '>' + re.sub(r'<(?:use|image|a)\b[^>]*>', lambda m: fix_urls(m.group(0), src) if 'href="#' not in m.group(0) else m.group(0), rest)); continue
        if META.match(tok):
            c = re.search(r'\bcontent="([^"]*)"', tok)
            if c and has_words(c.group(1)):
                t = tr(c.group(1), d, miss, 'meta')
                if t is not None: tok = tok.replace(c.group(0), 'content="%s"' % t.replace('"', '&quot;'))
            out.append(tok); continue
        if re.match(r'<html\b', tok, re.I): tok = re.sub(r'lang="[^"]*"', 'lang="es"', tok)
        elif re.match(r'<link\b[^>]*rel="canonical"', tok, re.I): tok = '<link rel="canonical" href="%s%s">' % (SITE, ES_URLS[url])
        elif re.match(r'<meta\b[^>]*property="og:url"', tok, re.I): tok = '<meta property="og:url" content="%s%s">' % (SITE, ES_URLS[url])
        elif re.match(r'<meta\b[^>]*property="og:locale"', tok, re.I): tok = '<meta property="og:locale" content="es_US">'
        else: tok = own(do_attrs(fix_urls(tok, src), d, miss), url)
        out.append(tok)
    html = add_chrome(''.join(out), url, False)
    unused = [en for en, es in jsrep if en not in page['_hit'] and [en, es] not in COMMON.get('js', [])]
    dest = os.path.join(ROOT, 'es', 'index.html' if url == '/' else (url.strip('/') + '/index.html' if url.endswith('/') else url.strip('/') + '.html'))
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, 'w', encoding='utf8').write(html)
    return miss, unused, dest

def main():
    bad = 0
    for page in PAGES:
        if ONLY and page['src'] not in ONLY: continue
        miss, unused, dest = build(page)
        seen = list(dict.fromkeys(miss))
        print('%-52s -> %-40s %s' % (page['src'], os.path.relpath(dest, ROOT), 'ok' if not seen and not unused else '%d untranslated, %d unused script lines' % (len(seen), len(unused))))
        for k, t in seen: print('    [%s] %s' % (k, t))
        for u in unused: print('    [script line not found] %s' % u[:90])
        bad += len(seen) + len(unused)
    # scripts that carry words: Spanish copies
    for en_js, es_js in COMMON.get('scripts', {}).items():
        s = open(os.path.join(ROOT, en_js.lstrip('/')), encoding='utf8').read()
        for en, es in COMMON.get('script_text', {}).get(en_js, []):
            if en not in s: print('    [script line not found in %s] %s' % (en_js, en[:80])); bad += 1
            s = s.replace(en, es)
        open(os.path.join(ROOT, es_js.lstrip('/')), 'w', encoding='utf8').write(s)
    # sitemap: one entry per Spanish page
    sm = os.path.join(ROOT, 'sitemap.xml'); x = open(sm, encoding='utf8').read()
    x = re.sub(r'\s*<url><loc>%s/es/[^<]*</loc>.*?</url>' % re.escape(SITE), '', x, flags=re.S)
    add = ''.join('\n  <url><loc>%s%s</loc></url>' % (SITE, ES_URLS[p['url']]) for p in PAGES)
    x = x.replace('\n</urlset>', add + '\n</urlset>') if '\n</urlset>' in x else x.replace('</urlset>', add + '\n</urlset>')
    open(sm, 'w', encoding='utf8').write(x)
    print('untranslated or unmatched:', bad)
    sys.exit(1 if bad else 0)
main()
