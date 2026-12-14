from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json, subprocess, tempfile
ROOT = Path(__file__).resolve().parents[1]
errors = []
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.icons=[]; self.ids=set(); self.refs=[]; self.scripts=[]; self.mode=None; self.buf=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='link' and a.get('rel')=='icon': self.icons.append(a)
        if a.get('id'):
            if a['id'] in self.ids: errors.append(f"{self.path}: duplicate id {a['id']}")
            self.ids.add(a['id'])
        for key in ('href','src','srcset'):
            if a.get(key):
                vals=[x.strip().split()[0] for x in a[key].split(',') if x.strip()] if key=='srcset' else [a[key]]
                self.refs.extend(vals)
        if tag=='script' and not a.get('src'):
            self.mode=a.get('type','text/javascript'); self.buf=[]
    def handle_data(self,data):
        if self.mode: self.buf.append(data)
    def handle_endtag(self,tag):
        if tag=='script' and self.mode:
            self.scripts.append((self.mode,''.join(self.buf))); self.mode=None
pages={}
def resolve_local(page_path, url_path):
    decoded = unquote(url_path)
    if decoded.startswith('/'):
        return (ROOT / decoded.lstrip('/')).resolve()
    return (page_path.parent / decoded).resolve() if decoded else page_path
def check_js(source,label):
    with tempfile.NamedTemporaryFile(suffix='.js',mode='w',encoding='utf-8') as f:
        f.write(source); f.flush()
        result=subprocess.run(['node','--check',f.name],capture_output=True,text=True)
        if result.returncode: errors.append(f'{label}: JavaScript syntax error: {result.stderr}')
for path in ROOT.rglob('*.html'):
    if 'node_modules' in path.parts: continue
    page=Page(); page.path=path.relative_to(ROOT); page.feed(path.read_text(encoding='utf-8')); pages[path]=page
    for mode,source in page.scripts:
        if mode=='application/ld+json':
            try: json.loads(source)
            except ValueError as e: errors.append(f'{page.path}: JSON-LD {e}')
        elif mode in ('text/javascript','application/javascript','module'): check_js(source,page.path)
for path,page in pages.items():
    for mime, size, filename in [('image/svg+xml','any','img/axoryn/isotipo.svg'),('image/png','64x64','img/favicon.png')]:
        if path.name != 'google4e8f528af5946ebe.html' and not any(a.get('type')==mime and a.get('sizes')==size and resolve_local(path, urlsplit(a.get('href','')).path)==ROOT/filename for a in page.icons):
            errors.append(f'{page.path}: missing favicon {filename}')
    for ref in page.refs:
        u=urlsplit(ref)
        if u.scheme or u.netloc: continue
        target=resolve_local(path, u.path)
        if target.is_dir(): target=target/'index.html'
        if not target.is_file(): errors.append(f'{page.path}: missing {ref}')
        elif u.fragment and target in pages and unquote(u.fragment) not in pages[target].ids: errors.append(f'{page.path}: missing anchor {ref}')
for path in (ROOT/'js').glob('*.js'): check_js(path.read_text(encoding='utf-8'),path.name)
print('\n'.join(errors) if errors else f'OK: {len(pages)} HTML pages, internal links, JSON-LD and JavaScript syntax')
raise SystemExit(bool(errors))
