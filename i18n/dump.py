import sys,json,os; sys.path.insert(0,'i18n')
from seg import segments
common=json.load(open('i18n/es/common.json')) if os.path.exists('i18n/es/common.json') else {'text':{},'keep':[]}
for f in sys.argv[1:]:
    seen=set()
    print('=====',f)
    for k,t in segments(open(f).read()):
        if t in seen or t in common['text'] or t in common.get('keep',[]): continue
        seen.add(t); print(json.dumps(t,ensure_ascii=False))
