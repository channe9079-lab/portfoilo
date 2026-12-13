# Portfolio — 오병찬 OH BYUNG CHAN

기획자 오병찬의 포트폴리오를 세로 스크롤 한 페이지로 옮긴 정적 사이트입니다.
Figma 원본 PDF(22장, 1920×1080)를 2400×1350 WebP로 내보내 그대로 보여 줍니다.

- 사이트: https://chan9079.kro.kr/ (커스텀 도메인)
- 구성: `index.html` (한 페이지), `deck.html` (기획서 뷰어), `style.css`, `app.js`, `hero.js`, `deck.js`, `guard.js`, `slides/01.webp` ~ `slides/22.webp`, `decks/{slug}/01.webp` ~ (기획서 7종)

## 화면 구조

1. `#intro` — 완전 블랙 인트로 히어로. `OH BYUNG CHAN` 워드마크, `Contact` / `Portfolio` / `Proposals` 버튼 세 개, 스크롤 인디케이터.
   - `Contact` → 다크 모달(`#contact`)에 이름·이메일·전화번호와 원클릭 복사 버튼.
   - `Portfolio` → `#portfolio` 22장 슬라이드로 부드럽게 스크롤.
   - `Proposals` → 다크 모달(`#proposals`)에 공모전·프로젝트 기획서 7종 목록. 각 항목 `열기` → `deck.html?id={slug}`.
2. `#portfolio` — 기존 22장 슬라이드. 이 영역이 화면에 들어오면 상단 미니바(`.bar`)가 나타납니다. 바에도 작은 `Proposals` 버튼이 있습니다.
3. `deck.html?id={slug}` — 기획서 웹 뷰어. `decks/manifest.json`을 읽어 페이지를 만듭니다. 상단 바에 `← Portfolio`, 제목, `1 / N` 카운터, `맨 위로`.
4. `guard.js` — 우클릭·드래그·선택·저장/인쇄/개발자도구 단축키 차단, 창 전환 시 슬라이드·기획서 블러, 인쇄 차단.

## 기획서 목록 (`decks/manifest.json`)

| slug | 제목 | 문서 | 페이지 |
| --- | --- | --- | --- |
| `hosik` | 호식이두마리치킨 | 호식탐탐 IMC 기획서 | 28 |
| `monami` | 모나미 | MONA美感 PAC 기획서 | 30 |
| `delibetter` | 한국광고PR실학회 | DeliBETTER KOSAC 기획서 | 30 |
| `blueclub-plan` | 경기도시장상권진흥원 · 블루클럽 | 기획서 | 25 |
| `blueclub-ppm` | 경기도시장상권진흥원 · 블루클럽 | PPM | 24 |
| `blueclub-conti` | 경기도시장상권진흥원 · 블루클럽 | 콘티 | 10 |
| `seoulpass` | 서울청년문화패스 | 서청패 콘티 및 PPM | 42 |

## 수정 방법

1. Figma에서 PDF로 다시 내보낸 뒤 페이지를 WebP로 바꿉니다.
   ```bash
   python3 - <<'PY'
   import pymupdf
   from PIL import Image
   d = pymupdf.open("Portfolio.pdf")
   for i, p in enumerate(d, 1):
       pix = p.get_pixmap(matrix=pymupdf.Matrix(1.25, 1.25), alpha=False)
       im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
       im.save(f"slides/{i:02d}.webp", "WEBP", quality=88, method=6)
   PY
   ```
2. 페이지가 늘거나 줄면 `index.html`의 `.slide` 블록과 `#jump` 목록도 함께 맞춥니다.
3. 기획서를 바꾸려면 PDF를 1600px 폭 WebP로 내보내 `decks/{slug}/01.webp` … 로 넣고, `decks/manifest.json`의 `pages`를 고칩니다.
   ```bash
   python3 - <<'PY'
   import pymupdf
   from PIL import Image
   d = pymupdf.open("기획서.pdf")
   for i, p in enumerate(d, 1):
       s = 1600 / p.rect.width
       pix = p.get_pixmap(matrix=pymupdf.Matrix(s, s), alpha=False)
       im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
       im.save(f"decks/slug/{i:02d}.webp", "WEBP", quality=80, method=6)
   PY
   ```
4. `style.css` / `*.js`를 고쳤다면 `index.html`·`deck.html` 끝의 `?v=` 숫자를 하나 올립니다(브라우저 캐시 방지).
5. `git add -A && git commit -m "update slides" && git push` — GitHub Pages가 자동으로 다시 배포합니다.

## 배포

`main` 브랜치 루트(`/`)를 GitHub Pages 소스로 사용합니다. `.nojekyll`이 있어 Jekyll 처리를 거치지 않습니다.
모든 경로는 상대경로라 `channe9079-lab.github.io/portfolio/`와 커스텀 도메인 모두에서 동작합니다.
