from datetime import date
from pathlib import Path
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree
import re
import struct
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json, subprocess, tempfile
ROOT = Path(__file__).resolve().parents[1]
errors = []
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.icons=[]; self.ids=set(); self.refs=[]; self.scripts=[]; self.mode=None; self.buf=[]
        self.metadata={}; self.canonicals=[]; self.headings=0; self.titles=[]; self.in_title=False
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='link' and a.get('rel')=='icon': self.icons.append(a)
        if tag=='link' and a.get('rel')=='canonical': self.canonicals.append(a.get('href'))
        if tag=='meta':
            key=a.get('name') or a.get('property')
            if key:
                if key in self.metadata and (key in {'description', 'robots'} or key.startswith(('og:', 'twitter:'))):
                    errors.append(f"{self.path}: duplicate metadata {key}")
                self.metadata[key]=a.get('content', '')
        if tag=='h1': self.headings+=1
        if tag=='title':
            self.titles.append('')
            self.in_title=True
        if tag=='img' and 'alt' not in a:
            errors.append(f"{self.path}: image missing alt attribute")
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
        if self.in_title: self.titles[-1]+=data
    def handle_endtag(self,tag):
        if tag=='title': self.in_title=False
        if tag=='script' and self.mode:
            self.scripts.append((self.mode,''.join(self.buf))); self.mode=None
pages={}
def resolve_local(page_path, url_path):
    decoded = unquote(url_path)
    if decoded.startswith('/'):
        return (ROOT / decoded.lstrip('/')).resolve()
    return (page_path.parent / decoded).resolve() if decoded else page_path
def check_js(source,label):
    with tempfile.TemporaryDirectory() as tmp:
        js_file=Path(tmp)/'script.js'
        js_file.write_text(source, encoding='utf-8')
        result=subprocess.run(['node','--check',str(js_file)],capture_output=True,text=True)
        if result.returncode: errors.append(f'{label}: JavaScript syntax error: {result.stderr}')
for path in ROOT.rglob('*.html'):
    if any(part in ('node_modules', 'reports', '_site', 'bin', 'obj') for part in path.relative_to(ROOT).parts): continue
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
        if (u.scheme or u.netloc) and (u.scheme, u.netloc)!=('https', 'axoryn.es'): continue
        target=resolve_local(path, u.path)
        if target.is_dir(): target=target/'index.html'
        if not target.is_file(): errors.append(f'{page.path}: missing {ref}')
        elif u.fragment and target in pages and unquote(u.fragment) not in pages[target].ids: errors.append(f'{page.path}: missing anchor {ref}')
for path in (ROOT/'js').glob('*.js'): check_js(path.read_text(encoding='utf-8'),path.name)

DOMAIN = 'https://axoryn.es'
SITEMAP = DOMAIN + '/sitemap.xml'
SEARCH_BOTS = ('Googlebot', 'bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot')
TRAINING_BOTS = ('GPTBot', 'ClaudeBot', 'Google-Extended')

def check_indexing():
    expected = set()
    seen_titles = set()
    seen_descriptions = set()
    for path, page in pages.items():
        if path == ROOT/'google4e8f528af5946ebe.html':
            continue
        robots = set(re.split(r'[,\s]+', page.metadata.get('robots', '').lower()))
        if path == ROOT/'404.html':
            if 'noindex' not in robots or page.canonicals:
                errors.append('404.html: expected noindex and no canonical')
            continue
        url = DOMAIN+'/' + ('' if path == ROOT/'index.html' else page.path.as_posix())
        expected.add(url)
        title = page.titles[0].strip() if len(page.titles) == 1 else ''
        description = page.metadata.get('description', '').strip()
        if page.headings != 1 or page.canonicals != [url] or 'noindex' in robots:
            errors.append(f'{page.path}: expected one h1, a self-referencing canonical and indexability')
        for label, value, seen in (('title', title, seen_titles), ('description', description, seen_descriptions)):
            if not value or value in seen:
                errors.append(f'{page.path}: missing or duplicate {label}')
            seen.add(value)
        meta = page.metadata
        required = {
            'og:title': title, 'og:description': description, 'og:url': url,
            'og:site_name': 'Axoryn Digital Studio', 'og:locale': 'es_ES', 'og:type': 'website',
            'twitter:card': 'summary_large_image', 'twitter:title': title,
            'twitter:description': description, 'twitter:image': meta.get('og:image')
        }
        for key, value in required.items():
            if not value or meta.get(key) != value:
                errors.append(f'{page.path}: missing or inconsistent {key}')
        for key in ('og:image:alt', 'twitter:image:alt'):
            if not meta.get(key):
                errors.append(f'{page.path}: missing {key}')
        image = urlsplit(meta.get('og:image', ''))
        target = resolve_local(path, image.path)
        if (image.scheme, image.netloc) != ('https', 'axoryn.es') or not target.is_file():
            errors.append(f'{page.path}: social image must be an existing absolute HTTPS URL')
        else:
            with target.open('rb') as file:
                png = file.read(24)
            if png[:8] != b'\x89PNG\r\n\x1a\n' or len(png) != 24:
                errors.append(f'{page.path}: expected a PNG social image')
            elif tuple(meta.get('og:image:'+key) for key in ('width', 'height')) != tuple(map(str, struct.unpack('>II', png[16:24]))):
                errors.append(f'{page.path}: social image dimensions differ from metadata')

    try:
        namespace = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
        sitemap = ElementTree.parse(ROOT/'sitemap.xml').getroot()
        entries = sitemap.findall(namespace+'url')
        urls = [entry.findtext(namespace+'loc') for entry in entries]
        if sitemap.tag != namespace+'urlset' or set(urls) != expected or len(urls) != len(expected):
            errors.append('sitemap.xml: entries differ from the indexable canonical pages')
        for entry in entries:
            date.fromisoformat(entry.findtext(namespace+'lastmod', ''))
    except (ElementTree.ParseError, ValueError) as error:
        errors.append(f'sitemap.xml: {error}')

    robots = RobotFileParser()
    robots.parse((ROOT/'robots.txt').read_text(encoding='utf-8').splitlines())
    if robots.site_maps() != [SITEMAP]:
        errors.append('robots.txt: expected the production sitemap')
    for bot in SEARCH_BOTS:
        if not all(robots.can_fetch(bot, url) for url in expected):
            errors.append(f'robots.txt: {bot} must be able to retrieve every indexable page')
    for bot in TRAINING_BOTS:
        if any(robots.can_fetch(bot, url) for url in expected):
            errors.append(f'robots.txt: {bot} training restrictions are missing')

check_indexing()
print('\n'.join(errors) if errors else f'OK: {len(pages)} HTML pages, internal links, JSON-LD, JavaScript syntax, metadata, sitemap and robots.txt')
raise SystemExit(bool(errors))
