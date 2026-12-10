"""대회용(MICE) 사이트 빌드: src/base.html(기존 사이트)의 그림·장소·식당 데이터와 스타일을 가져오고,
src/app.js·src/extra.css를 붙여 index.html을 만든다.  실행: python3 build.py"""
import re, json, pathlib
root = pathlib.Path(__file__).parent
s = (root/'src/base.html').read_text(encoding='utf-8')
def block(i):
    return re.search(r'<script type="application/json" id="%s">(.*?)</script>' % i, s, re.S).group(1)
head = s[:s.index('<main class="game"')]
# 기존 사이트의 GA(GTM) 연결은 빼서 기록이 섞이지 않게 함
head = re.sub(r'<!-- Google tag -->.*?<!-- End Google tag -->\n', '', head, flags=re.S)
head = head.replace('<html lang="en">', '<html lang="ko">')
title = "What's Your Pohang Vibe? · 행사 참가자용 포항 코스"
desc = 'For event guests in Pohang: your event schedule fills in automatically. Find your vibe and get a course for tonight or the day after, with stamps and local perks.'
head = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', head)
head = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m.group(1)+desc, head)
head = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1)+title, head)
head = head.replace('https://pohangvibe.github.io/"', 'https://pohangvibe.github.io/mice/"').replace('https://pohangvibe.github.io/preview.png', 'https://pohangvibe.github.io/mice/preview.png')
extra = (root/'src/extra.css').read_text(encoding='utf-8') + '\n' + (root/'src/clean.css').read_text(encoding='utf-8')
i = head.rindex('</style>'); head = head[:i] + extra + head[i:]
courses = json.loads(block('d-courses'))
food = courses['food']
out = head + '<main class="game" id="app" aria-live="polite"></main>\n'
out += '<script type="application/json" id="d-assets">' + block('d-assets') + '</script>\n'
out += '<script type="application/json" id="d-places">' + block('d-places') + '</script>\n'
out += '<script type="application/json" id="d-types">' + block('d-types') + '</script>\n'
out += '<script type="application/json" id="d-q1">' + json.dumps(courses['q1'], separators=(',', ':')) + '</script>\n'
out += '<script type="application/json" id="d-pairs">' + (root/'src/pairs.json').read_text(encoding='utf-8').replace('</', '<\\/') + '</script>\n'
out += '<script type="application/json" id="d-food">' + json.dumps(food, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>\n'
out += '<script>\n' + (root/'src/app.js').read_text(encoding='utf-8') + '\n</script>\n</body>\n</html>\n'
(root/'index.html').write_text(out, encoding='utf-8')
print('index.html', len(out))
