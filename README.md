# 로컬푸드 재고관리 시스템

매대에 놓인 저울이 상품의 남은 양을 재고, 부족해지면 농가에 바로 알려주는 로컬푸드 매장 관리 웹 서비스입니다.

![매대 화면](docs/images/v2-shelves.png)

## 버전

| | v2 (지금 버전) | v1 (기존 버전) |
| --- | --- | --- |
| **바로 보기** | **[v2 열기](https://develup4.github.io/local_food_management/)** | **[v1 열기](https://develup4.github.io/local_food_management/v1/)** |
| 소스 | [`v2/`](v2) | [`v1/`](v1) |
| 화면 | Next.js, React, TypeScript, Tailwind CSS | AngularJS, Bootstrap, jQuery |
| 데이터 | 브라우저 안의 SQLite(WASM) | 원래 Node.js, WebSocket, MySQL. 지금은 localStorage |
| 폰 화면 | 지원 | 로그인 화면만 지원 |

두 버전 모두 데모 계정은 `demo` / `1234`입니다. 서버 없이 동작하므로 데이터는 접속한 브라우저에만 저장되고, 기기나 버전 사이에 공유되지 않습니다.

## 배경

지역 로컬푸드 매장에서는 직원이 재고를 눈으로 확인하고, 물량이 들어오고 나갈 때마다 손으로 수량을 고쳐야 했습니다. 시간이 많이 들고 실수도 잦아 생산자와 매장 모두 소비자에게 좋은 서비스를 제공하기 어려웠습니다.

이 프로젝트는 진열 매대에 저울 컨트롤러를 설치해 이 문제를 풀고자 했습니다.

- 매장관리자는 웹에서 실시간 재고를 확인하고 수작업을 줄입니다.
- 공급자는 재고가 부족해지면 자동으로 알림을 받아 제때 상품을 보냅니다.
- 쌓인 판매 기록으로 앞으로 필요한 양을 예측합니다.

<img width="800" alt="구현 목표" src="https://user-images.githubusercontent.com/8960704/223731406-de94b600-bad7-4b24-938b-6028b8239c14.png">

## v2

| 오늘 | 농가 화면 | 폰 |
| --- | --- | --- |
| ![오늘 화면](docs/images/v2-today.png) | ![농가 화면](docs/images/v2-farm.png) | ![폰의 매대 화면](docs/images/v2-mobile.png) |

- **오늘**: 채워야 할 칸, 도착할 상품, 곧 떨어질 상품, 최근 14일 판매 수량
- **매대**: 상품을 끌어 진열하고 자리 바꾸기, 칸마다 안전재고량과 적정재고량 설정
- **입고**: 요청, 발송, 확인. 확인하면 매대가 적정재고까지 채워집니다.
- **농가 화면**: 요청을 받아 상품을 보냅니다. 다른 탭의 매장 화면과 바로 연동됩니다.
- **상품, 공급자, 설정**: 등록과 수정, 검색, CSV, 분류 관리, 백업, SQL 실행

실제 저울은 연결되어 있지 않습니다. 위쪽의 **모의 영업**을 누르면 가상의 손님이 상품을 사 가면서 자동 입고 요청까지 확인할 수 있습니다.

## v1

처음 만든 버전입니다. 서버로 운영하던 서비스는 2023년 1월 1일부로 종료되었고, 지금은 서버 대신 브라우저에서 동작하도록 고친 화면을 볼 수 있습니다.

<details>
<summary>운영 당시 구조와 화면</summary>

### 기본 구조
<img width="800" alt="기본 구조" src="https://user-images.githubusercontent.com/8960704/223733286-72ad15a3-8654-42e6-be16-7ab8dccc3363.png">

### 회원가입
<img width="800" alt="회원가입" src="https://user-images.githubusercontent.com/8960704/223731842-c10f0df8-6203-4c29-b6bf-9de375b235c0.png">

### 입고조회 및 입고알림
<img width="800" alt="입고조회 및 입고알림" src="https://user-images.githubusercontent.com/8960704/223732038-7371a6c7-d565-4ce5-9b31-53ad03975a37.png">

### 매대 관리
<img width="800" alt="매대 관리" src="https://user-images.githubusercontent.com/8960704/223732158-0a00a488-207f-4d1b-a5db-cb8940b7763e.png">

### 안드로이드 어플리케이션
<img width="800" alt="안드로이드 어플리케이션" src="https://user-images.githubusercontent.com/8960704/223733441-579e6d52-81fd-4fa5-aadb-3f46dc48a16c.png">

</details>

## 디렉토리 구조

```
original/           2026-12-29까지의 원본 그대로 (고치지 않음, 아래 "원본 보관" 참고)
├── v2/                  지금 버전
│   └── src/
│       ├── app/         화면
│       ├── components/  공통 컴포넌트
│       └── lib/         db(SQLite 저장), schema(테이블), queries(읽기), actions(쓰기)
├── v1/                  기존 버전
│   ├── frontend/        화면. js/local-server.js가 서버를 대신합니다
│   └── backend/         종료된 서버 코드(보관용, 실행되지 않음)
├── docs/images/         README 이미지
└── scripts/deploy.sh    두 버전을 묶어 GitHub Pages에 배포
```

## 개발과 배포

```sh
cd v2
npm install
npm run dev              # http://localhost:3000/local_food_management/

cd ..
./scripts/deploy.sh      # 빌드해서 gh-pages 브랜치에 올립니다
```

v1은 빌드가 필요 없습니다. `v1/` 폴더에서 `python3 -m http.server`를 실행하고 http://localhost:8000 을 여세요.

## 원본 보관
[`original/`](original)은 2026년 12월 29일까지 손으로 작성한 코드와 README를 한 글자도 바꾸지 않고 보관한 곳입니다. 원래 README는 [`original/README.md`](original/README.md)에 있고, 같은 시점에 `original` 태그도 달려 있습니다. 이 폴더가 조금이라도 바뀌면 `Protect original` 검사(`.github/workflows/protect-original.yml`)가 실패하고, `CODEOWNERS`로 저장소 주인의 리뷰가 필요하게 해 두었습니다. 새로 고칠 것은 바깥 폴더에 만드세요.

## License
GPL license
