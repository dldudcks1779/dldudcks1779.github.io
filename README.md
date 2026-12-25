# 이영찬 이력서 및 포트폴리오

[이력서](https://dldudcks1779.github.io/) · [전체 이력](https://dldudcks1779.github.io/history.html) · [이력서 PDF](https://dldudcks1779.github.io/resume.pdf) · [GitHub 프로필](https://github.com/dldudcks1779)

경력과 [KOICA 평가 대시보드](https://koica-dashboard.web.app/), [mind-pdf](https://mind-pdf.web.app/), 강의·멘토링·심사, 논문, 수상·수료, 행사·봉사 이력을 정리한 개인 사이트입니다. 정적 HTML과 CSS, JavaScript로 구성되며 GitHub Pages에서 제공합니다.

## 기록 관리

| 파일 | 내용 |
| --- | --- |
| [이력](assets/history.js) | 연락처, 경력, 강의, 멘토링·심사, 학술지 논문 |
| [프로젝트](assets/projects.js) | 출시 연월, 서비스 설명과 공개 주소, 미리보기 파일과 설명 |
| [활동](assets/activities.js) | 학술대회 논문, 수상·선발, 교육 수료, 행사와 봉사 |
| [메인](assets/site.js) | 분야별 정렬, 최근 기록과 목록 펼치기·접기 |
| [연도별 활동](assets/years.js) | 연도별 소개 문장과 활동 기록, 휴대폰에서 연도별 보기 열기 |
| [데스크톱](assets/desktop.js) | 목차, 경력 목록과 연표, 유형 선택, 프로젝트 미리보기 전환과 확대 |
| [전체 이력](assets/archive.js) | 분야, 활동 구분과 연도별 필터 |
| [디자인 기준](DESIGN.md) | 웹과 인쇄용 문서의 정보 구성 및 표현 원칙 |

경력은 시작일이 이른 것부터, 다른 기록은 시작일이 최근인 것부터 정렬합니다. 프로젝트는 출시일을 기준으로 합니다. 날짜가 같은 항목은 원본 순서를 유지합니다.

메인과 전체 이력의 기본 화면에서는 분야마다 최대 5건을 보여줍니다. 전체 보기를 누르면 같은 자리에서 해당 목록만 펼쳐집니다. 긴 목록을 읽을 때는 화면 위에 남는 접기 버튼으로 원래 위치에 돌아옵니다. 전체 이력에서는 분야와 유형, 연도를 선택한 상태의 URL을 공유할 수 있습니다.

연도별 보기에서 종이 한 장은 이력 한 건입니다. 활동은 시작한 해에, 프로젝트는 출시한 해에 한 번씩 집계합니다. 연도별 문장은 `assets/years.js`의 `highlights`에서 관리합니다. 소개가 없는 새 연도에는 해당 연도의 가장 최근 기록을 표시합니다.

[프로젝트 미리보기](assets/previews)는 실제 서비스 공개 화면을 1440×900 크기로 저장한 이미지입니다. KOICA는 [국가별 탐색](https://koica-dashboard.web.app/)과 [상세 분석](https://koica-dashboard.web.app/detail), [mind-pdf](https://mind-pdf.web.app/)는 첫 화면과 예시 문서 편집 화면을 사용합니다. 미리보기는 데스크톱에서만 불러옵니다.

웹 데이터와 다운로드용 PDF는 별도로 관리합니다. 이력을 갱신한 뒤에는 공개용 PDF도 갱신하고, 첫 화면과 전체 이력에서 다운로드 결과를 확인합니다. 증빙 자료와 개인 문서 원본은 저장소에 올리지 않습니다.

## 글꼴

[Pretendard Variable 1.3.9](https://github.com/orioncactus/pretendard/releases/tag/v1.3.9)와 사이트에서 쓰는 문자를 추린 YC Text를 사용합니다. 두 글꼴에는 [SIL 오픈 폰트 라이선스 1.1](assets/fonts/OFL.txt)이 적용됩니다.
