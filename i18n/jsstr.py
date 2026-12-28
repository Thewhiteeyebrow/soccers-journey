import re,sys
for f in sys.argv[1:]:
    s=open(f).read(); print('=====',f)
    seen=set()
    for body in re.findall(r'<script\b(?![^>]*src=)(?![^>]*ld\+json)[^>]*>(.*?)</script>',s,re.S):
        for m in re.finditer(r'"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\'|`((?:[^`\\]|\\.)*)`',body):
            t=next(g for g in m.groups() if g is not None)
            if re.search(r'[A-Za-z]{3,}',t) and (' ' in t.strip() or re.match(r'^[A-Z][a-z]+[.!?]?$',t)) and not re.match(r'^[\w\-./:#\[\]=,> ()*]+$',t) or (re.match(r'^[A-Z][a-z]+( [a-z]+)*[.!?]?$',t)):
                if t not in seen: seen.add(t); print(m.group(0)[:400])
