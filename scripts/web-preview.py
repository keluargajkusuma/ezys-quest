# Packs the web export into one self-contained HTML file (demo mode) for the in-project preview.
import base64, re, sys, pathlib
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
html = (src / 'index.html').read_text()
js_path = next((src / '_expo/static/js/web').glob('entry-*.js'))
js = js_path.read_text()
used = ['ChakraPetch_600SemiBold', 'ChakraPetch_700Bold', 'Inter_400Regular', 'Inter_600SemiBold', 'Inter_700Bold']
def to_data(m):
    url = m.group(1)
    f = src / url.lstrip('/')
    if url.endswith('.ttf') and not any(f'/{u}.' in url for u in used):
        return m.group(0)
    if not f.exists():
        return m.group(0)
    mime = 'font/ttf' if url.endswith('.ttf') else 'image/webp' if url.endswith('.webp') else 'image/png'
    return '"data:%s;base64,%s"' % (mime, base64.b64encode(f.read_bytes()).decode())
js = re.sub(r'"(/assets/[^"]+\.(?:ttf|png|webp))"', to_data, js)
js = js.replace('</script', '<\\/script')
html = re.sub(r'<script src="[^"]+" defer></script>', '', html)
html = html.replace('<link rel="icon" href="/favicon.ico"/>', '')
head_extra = ('<meta name="claude:search" content="Playable web preview of Ezy\'s Quest, an RPG-style learning app for a Grade 8 student. '
  'Try quizzes, fitness challenges, a reward shop and a parent approval mode in demo mode. Dark, angular game look with neon cyan and amber.">'
  '<script>try{if(location.pathname!=="/")history.replaceState(null,"","/"+location.hash)}catch(e){}</script>')
head_extra += '<style>html,body{background:#0A0C10}#root{max-width:480px;width:100%;margin:0 auto}</style>'
html = html.replace('</title>', '</title>' + head_extra, 1)
html = html.replace('<html lang="en">', '<html lang="id">')
html = html.replace('</body>', '<script>' + js + '</script>\n</body>')
out.write_text(html)
print(out, len(html))
