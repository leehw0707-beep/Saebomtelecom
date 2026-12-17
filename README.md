# 새봄통신 공식 랜딩페이지

앤텔레콤 인증 온라인 판매점 **새봄통신**의 공식 랜딩페이지입니다.
정적 파일(HTML·CSS·JS·이미지)만으로 동작하므로 별도 서버나 빌드 과정 없이 바로 배포할 수 있습니다.

- 슬로건: 새로운 연결, 새로운 시작
- 톤: 공식 판매점 안내 톤 (친절하지만 간결하고 정확하게)

## 폴더 구성

```
saebom-telecom-site/
├── index.html          # 전체 페이지 (히어로·10초 자가진단·30초 점검·유심·요금제·3단계·거점 7곳·FAQ·CTA·푸터)
├── paju.html           # 거점 지역 랜딩 7장 — /paju 로 연결 (금촌·운정·일산·고양·김포·은평 동일 구조)
├── geumchon.html       # /geumchon  (금촌동·금촌역 생활권)
├── unjeong.html        # /unjeong   (운정신도시·운정역 GTX-A·야당역)
├── ilsan.html          # /ilsan     (정발산·마두·대화·탄현)
├── goyang.html         # /goyang    (화정·원당·삼송·행신)
├── gimpo.html          # /gimpo     (구래·장기·풍무·사우)
├── eunpyeong.html      # /eunpyeong (연신내·불광·응암·구산)
├── partner.html        # 파트너(대리점 창업) 안내 페이지 — Netlify에서 /partner 로 연결
├── blog.html           # 블로그 허브 — /blog 로 연결 (카테고리 필터 + 글 카드 6장)
├── blog/               # 글 상세 6편 — /blog/<슬러그> 로 연결
│   ├── notice-self-open.html          # 셀프개통 따라하기 (공지)
│   ├── post-06-msafer.html            # 엠세이퍼 가입제한 해제
│   ├── post-05-two-phone.html         # 투폰 개통·카톡
│   ├── post-04-cost.html              # 선불폰 첫 달 비용
│   ├── post-02-number-move.html       # 번호이동 사전동의
│   └── post-01-convenience-usim.html  # 편의점 유심 셀프개통
├── sitemap.xml         # 16개 URL (홈·파트너·거점 7·블로그 허브·글 6)
├── robots.txt          # 전체 허용 + sitemap 위치
├── _redirects          # 거점·파트너 + /blog·/blog/<슬러그> → 200 리라이트
├── styles.css          # 디자인 시스템 (진한 초록 #0B462B · 민트 #1B7F5C · 크림 #F4FAF7)
├── script.js           # 10초 개통 자가진단, 30초 준비물 점검, 탭, 아코디언, 스크롤 리빌
├── assets/
│   ├── hero-usim.webp/png       # 히어로 이미지 (원본: saebom/post-01-thumb.png)
│   ├── usim-compare.webp/png    # K망·L망 유심 비교 (원본: saebom/post-01-usim.png)
│   ├── checklist.webp/png       # 개통 전 체크리스트 (원본: saebom/post-01-checklist.png)
│   ├── cta-banner.webp/png      # 상담·개통 안내 배너 (원본: saebom/post-01-cta.png)
│   └── blog/                    # 블로그 이미지 (cover-·card-·본문) — webp 전용
└── README.md
```

## 상담 동선: 전화 대신 문자·카톡 (2026-12-17 결정)

사용자 결정에 따라 **전화(tel:) 버튼과 전화번호 노출을 모두 걷어내고** 세 가지로 통일했습니다.

| 버튼 | 동작 |
| --- | --- |
| 📱 문자 10초 예약 | `sms:01077034456?body=...` — 이름·지역·방식(셀프/방문)·통신망 네 칸이 미리 채워진 문자 앱이 열립니다. 거점 페이지는 지역명이 자동 입력됩니다. |
| 💬 카톡 상담 | https://pf.kakao.com/_DBGeX/chat (새봄모바일) |
| ⚡ 셀프개통 | https://www.n-telecom.co.kr/saebom |

- 파트너 페이지의 문자 템플릿만 `[새봄통신 파트너 문의]` + `운영 채널`로 다릅니다.
- 문자 문구를 바꾸려면 `script.js`의 `SMS_DEFAULT`와 각 HTML의 `href="sms:..."`를 함께 수정합니다(본문은 URL 인코딩).

## 10초 개통 자가진단 (`[data-diag]`)

3문항(간편인증서 유무 / 미납·가입제한 / 번호 유지 여부)을 누르면 즉시 판정 카드가 나옵니다.

- 판정 4종: **셀프개통 가능 · 조건부 가능 · 해제 먼저(엠세이퍼) · 확인 필요**
- 결과 카드에는 이유 3줄 + 원클릭 CTA(셀프개통·문자·카톡·엠세이퍼)가 붙습니다.
- 마크업은 `index.html`과 거점 7장에 동일하게 들어 있고, `script.js`가 `[data-diag]`를 찾아 동작합니다. 문구·분기는 `judge()` 함수 한 곳에서 관리합니다.
- 결과는 페이지에 저장하지 않습니다(새로고침하면 초기화).

## 거점 지역 페이지 (7장)

`paju.html`~`eunpyeong.html`은 같은 템플릿으로 생성했고, 페이지마다 다음이 다릅니다.

1. `<title>`·`<meta description>`·H1·hero 문구 (지역 검색어 포함)
2. `한눈에 보기` 표(지역·동네·접수 시간·먼저 볼 요금제·유심 구매처·상담)
3. 동네별 안내 4개(금촌역·운정역·탄현 등 실제 생활권 설명)
4. 먼저 보는 요금제 4개(지역 성격에 따라 선택)
5. FAQ 5문항(지역 질문 + 공통 질문)
6. 인근 지역 3~4곳 내부 링크
7. JSON-LD: `BreadcrumbList` + `WebPage` + `Service`(areaServed) + `FAQPage` + `HowTo`

> 원본 데이터와 생성기는 `saebom/region-data.py`, `saebom/build-region-pages.py`에 있습니다. 문구를 고칠 때는 HTML을 직접 고치기보다 데이터를 고치고 `python3 saebom/build-region-pages.py`를 다시 실행하세요(토큰이 남으면 생성이 중단됩니다).

## 파트너 페이지 (/partner)

`partner.html`은 대리점 창업 안내 전용 페이지입니다. 히어로 → 01 NUMBERS FIRST → 02 WHO IT FITS → 03 HOW IT RUNS → 04 THREE PILLARS(통신·쇼핑몰 아이몰세븐·화상교육 엠보임) → 05 WHAT WE SUPPORT → 06 COST & STRUCTURE(116만 원 = 66만 원 + 50만 원) → 07 FAQ → 마무리 CTA 구성입니다.

- 비용·지원 범위·수익 기준은 2026년 12월 기준이며, 수익 보장 없음이 명시돼 있습니다. 계약·제공 조건이 바뀌면 `partner.html`의 06 섹션과 FAQ, JSON-LD를 함께 갱신하세요.
- Netlify에서는 `_redirects`의 200 rewrite로 `/partner`, `/partner/` 주소가 `partner.html`을 엽니다.
- 카톡 '창업 문의'는 기존 새봄모바일 채널(`https://pf.kakao.com/_DBGeX/chat`)과 같은 번호(`010-7703-4456`)를 사용합니다.

## 블로그 (/blog)

`blog.html`은 검색 유입용 허브, `blog/*.html`은 글 상세입니다. 네이버 블로그(`blog.naver.com/saebomtelecom`)와 같은 주제를 다루되, **웹 전용 구조**로 다시 씁니다 — 소제목·3줄 요약·표·FAQ(`<details>`)·중간/하단 CTA·관련 지역 링크를 갖추고, 네이버 본문 HTML을 그대로 붙이지 않습니다(복붙 스팸 방지).

### 글 목록

| 슬러그 | 제목 | 분류 | 기준일 |
| --- | --- | --- | --- |
| `notice-self-open` | 온라인 셀프개통, 첫 화면에서 멈추지 않는 순서 | 셀프개통 (공지) | 2026-12-17 |
| `post-06-msafer` | 엠세이퍼 가입제한, 건 적 없는데 개통이 막혔다면 | 보안·투폰 | 2026-12-17 |
| `post-05-two-phone` | 투폰 개통, 공기계에 유심만 넣으면 될까? | 보안·투폰 | 2026-12-16 |
| `post-04-cost` | 선불폰 첫 달, 2만 원대와 4만 원대는 왜 갈릴까 | 알뜰요금 | 2026-12-16 |
| `post-02-number-move` | 번호이동 사전동의 문자 안 올 때, ARS로 끝내는 순서 | 셀프개통 | 2026-12-14 |
| `post-01-convenience-usim` | 편의점 유심으로 셀프개통, 유심부터 고르는 기준 | 셀프개통·미납·정지 | 2026-12-12 |

### 카테고리 필터

`blog.html`의 칩은 `data-filter` 값으로 카드를 거릅니다. 카드에는 `data-cats="self-open suspended"`처럼 **공백으로 구분한 슬러그**를 넣습니다. 스크립트는 `script.js`의 `BLOG — 카테고리 필터` 블록.

| 슬러그 | 화면 표시 |
| --- | --- |
| `all` | 전체 |
| `self-open` | 셀프개통 |
| `suspended` | 미납·정지 |
| `fee` | 알뜰요금 |
| `security` | 보안·투폰 |

### 글 하나 추가하는 순서

1. **이미지** — `saebom/`에 있는 원본 PNG를 `assets/blog/`에 webp로 넣습니다(`cover-<슬러그>.webp` 1200px, `card-<슬러그>.webp` 640px).
2. **글 페이지** — 기존 글 하나를 복사해 `<title>`·`description`·`canonical`·JSON-LD(Article·BreadcrumbList·FAQPage)·본문을 바꿔 `blog/<슬러그>.html`로 저장합니다. 본문은 인라인 스타일 대신 `post-body` 클래스 안에서 `h2`(id 필수)·`table`(`.table-wrap`)·`.post-summary`·`.post-callout`·`.post-cta`·`.post-faq`를 씁니다.
3. **목록 카드** — `blog.html`에서 `<!-- POST-CARD:START ... -->` ~ `<!-- POST-CARD:END ... -->` 블록을 복사해 맨 위(최신)에 붙이고 슬러그·분류·날짜·요약을 바꿉니다. 허브 상단의 `글 N편`과 `data-blog-count` 기본값도 함께 고칩니다.
4. **`sitemap.xml`** — 글 URL을 추가하고 `/blog`의 `lastmod`를 갱신합니다.
5. **`_redirects`** — `/blog/<슬러그>` 와 `/blog/<슬러그>/` 두 줄을 추가합니다.
6. 검증: 로컬에서 `python3 -m http.server`로 열어 1280px·390px에서 가로 넘침·콘솔 오류가 없는지, `tel:`이 0건인지 확인합니다.

> 글 본문의 1차 원고는 워크스페이스 `saebom/post-0N-publish-package.md`(네이버 발행 패키지)입니다. 사실관계는 그 문서의 "사실 근거표"를 그대로 따르고, 웹판에는 **기준일**을 눈에 띄게 적습니다.

### 블로그에서 지키는 것

- **`tel:` 0건** — 상담은 문자(`sms:01077034456?body=...`)·카톡·셀프개통 세 가지로만 연결합니다. 전화번호를 크게 노출한 홍보 이미지는 블로그에 쓰지 않습니다.
- **중간 CTA 1개 + 하단 CTA 1개** — 글마다 `post-cta` 블록 두 곳(본문 중간·FAQ 뒤)에 같은 세 버튼을 둡니다.
- **관련 지역 링크** — 글마다 거점 4곳을 골라 `/paju` 같은 지역 페이지로 내부 링크를 걸어 둡니다(`post-related` 블록).
- **기준일 표기** — 요금·시간·제도는 확인한 날짜를 글 상단과 하단에 적고, 바뀌면 그 날짜도 함께 고칩니다.

## 배포 방법 (0원)

이미지는 모두 `./assets/...` 상대 경로를 사용하므로 어느 정적 호스팅에서도 그대로 동작합니다.

1. **Netlify** — https://app.netlify.com/drop 에 폴더를 끌어다 놓으면 즉시 배포됩니다.
2. **Cloudflare Pages** — 프로젝트 생성 후 이 폴더를 업로드(또는 Git 연결, 빌드 명령 없음, 출력 디렉터리 `/`).
3. **GitHub Pages** — 저장소에 파일을 올리고 Settings → Pages에서 브랜치 루트를 지정합니다.

도메인을 연결할 때는 `새봄통신.com`을 이 페이지로, 개통 신청은 기존 `n-telecom.co.kr/saebom`으로 연결하는 구성을 권장합니다.

## 공식 링크 (수정 시 주의)

| 용도 | 주소 |
| --- | --- |
| 카카오톡 1:1 상담 (채널: 새봄모바일) | https://pf.kakao.com/_DBGeX/chat |
| 비대면 개통 페이지 | https://www.n-telecom.co.kr/saebom |
| 전체 요금제 | https://www.n-telecom.co.kr/saebom/view/plan/phone_plan.aspx |
| 블로그 | https://blog.naver.com/saebomtelecom |
| 블로그 허브 | https://saebomtelecom.netlify.app/blog |
| 사이트맵 / 로봇 | https://saebomtelecom.netlify.app/sitemap.xml · /robots.txt |

## 콘텐츠 기준 (2026-12-12 확인)

- 요금제: K망 11종 · L망 10종 가격·제공량은 앤텔레콤 인증 온라인 판매점 페이지에서 확인한 값입니다. 요금·프로모션은 변경될 수 있으므로 수정 시 공식 페이지에서 재확인하고, 페이지 하단의 확인 날짜 문구도 함께 갱신하세요.
- 유심: KT 바로유심 / LG 모두의 원칩 각 8,800원, 구매처·번호 입력 방식(19자리, 끝 F 제외 / 모델코드+일련번호 8자리).
- 개통 시간: 신규 매일 08:00~21:50, 번호이동 월~토 10:00~19:50.
- K망 이벤트(마트 상품권, 2026.06.01~12.31)는 K망 RS요금제 대상이며 표준·기본1·기본2·실속데이터1·패드 요금제는 제외입니다.

## 수정할 때

- 요금제 카드: `index.html`의 `#grid-k` / `#grid-l` 안 `<article class="plan-card">`를 복사해 값을 바꿉니다.
- 유심 가격·이벤트: `#usim` 섹션의 `.price-tag`, `.callout.event` 내용을 수정합니다.
- 상담 링크를 바꿀 때는 `index.html`의 모든 카카오 링크와 `script.js`의 `KAKAO` 상수를 함께 바꿔야 30초 점검 위젯의 버튼도 같이 바뀝니다.
- 이미지 교체 시 `assets/`에 같은 파일명(webp·png)으로 넣으면 마크업 수정이 필요 없습니다.
