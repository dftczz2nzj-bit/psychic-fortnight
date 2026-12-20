"""Convertit tools/src/atelier_src.html (UTF-8) en tools/perchance_atelier.html (ASCII pur)."""
import re, sys, os
here = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(here, 'src/atelier_src.html'), encoding='utf-8').read()
def js(m):
    t = m.group(0)
    out = []
    for ch in t:
        if ord(ch) < 128: out.append(ch)
        else:
            b = ch.encode('utf-16-be')
            for i in range(0, len(b), 2): out.append('\\u%02x%02x' % (b[i], b[i+1]))
    return ''.join(out)
def html(t):
    return ''.join(ch if ord(ch) < 128 else '&#%d;' % ord(ch) for ch in t)
parts = re.split(r'(<script>.*?</script>)', s, flags=re.S)
res = ''.join(js(re.match('.*', p, re.S)) if p.startswith('<script>') else html(p) for p in parts)
# dans le HTML, les caracteres speciaux des attributs/ innerHTML sont deja entites ; dans le JS, \u dans les chaines
open(os.path.join(here, 'perchance_atelier.html'), 'w').write(res)
print(res.isascii(), len(res), [(i+1, len(l)) for i, l in enumerate(res.split('\n')) if len(l) > 121])
