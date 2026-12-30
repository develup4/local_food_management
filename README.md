# 로컬 푸드 재고 관리 시스템
매장 관리을 위한 웹 서비스를 제작한다. 주요 기능으로는 코드 관리와 발주 관리 등이 있다. 세부적으로는 코드 관리에서는 `분류코드 관리`, `상품 등록`, `매대 관리`, `사용자 등록`이 발주관리에서는 `상품 발주 등록`, `발주 내역 조회`, `입고 조회` 등의 기능을 가진다.

## 배경 및 문제
그동안 지역 로컬푸드매장 관리는 재고량을 매장직원이 직접 확인하여 부족수량을 확인하고 추가 물량이 들어오거나 나갈 때 마다 직접 재고량을 수정해야 하여 많은 시간이 소요되고 실수를 유발할 수 있는 등 제대로 된 시스템이 구축되지 않았다. 따라서 효율적인 재고관리와 유통이 이루어지지 않아 공급자(생산자)와 로컬푸드매장은 소비자에게 좋은 서비스를 제공하지 못했다. 그에 대한 해결책으로 진열매대에 저울컨트롤러를 설치하여 상품의 재고부족에 따른 자동알람을 제공함으로써, 최상의 상품을 적시에 진열할 수 있도록 하기 위해 본 프로젝트를 기획하게 되었다. 매장관리자의 수작업으로 처리해야 할 재고관리의 부담을 덜어주고, 실시간 재고현황을 제공해주는 통합시스템을 구축하여 효율적인 매장관리와 더 나아가 높은 질의 서비스를 제공하고자 한다.

## 구현목표
- 실시간 재고현황을 공급자에게 제공함으로써 효율적인 재고관리가 이뤄질 수 있도록 한다.
- 매장관리자의 수작업으로 처리해야 할 재고관리의 부담을 덜어주고, 웹으로 쉽게 실시간 재고현황을 파악할 수 있도록 한다.

<img width="936" alt="image" src="https://user-images.githubusercontent.com/8960704/223731406-de94b600-bad7-4b24-938b-6028b8239c14.png">

## 시스템 활용 방안
로컬 푸드 시스템은 생산자와 소비자의 유통단계를 없애 판매 마진을 높이고 신선한 상품을 적시에 제공하는 데 그 의의가 있다. 이에 적절한 재고량을 지속적으로 유지해야 하는데, 본 시스템을 이용하면 효율적으로 매장 내의 상품 재고량을 관리할 수 있다. 또한 상품의 입/출고 정보 등 각종 판매정보가 시스템 상으로 기록되고 축적되면 이러한 정보를 가공하여 공급자(생산자)에게 상품의 판매 예측 정보를 제공할 수도 있을 뿐만 아니라, 온라인 쇼핑몰 구축 시 쇼핑몰 시스템과의 실시간 인터페이스를 통한 결품 방지 미 정확한 상품 정보를 제공함으로써 매장 상품에 대한 소비자의 신뢰성을 높일 수 있다. 이로써 국가 정책사업 중 하나인 로컬 푸드 매장 경쟁력을 확보할 수 있다.

## 기본 구조
<img width="990" alt="image" src="https://user-images.githubusercontent.com/8960704/223733286-72ad15a3-8654-42e6-be16-7ab8dccc3363.png">

## 이용 방법
https://develup4.github.io/local_food_management/ 에서 바로 사용할 수 있습니다. 데모 계정은 `demo` / `1234` 입니다.

예전 서버로 운영하던 서비스는 2023년 1월 1일부로 종료되었습니다. 그때의 코드는 `legacy/`에 있고, 화면은 [이전 버전](https://develup4.github.io/local_food_management/v1/)에서 볼 수 있습니다.

## 스크린샷
### 회원가입
<img width="1345" alt="image" src="https://user-images.githubusercontent.com/8960704/223731842-c10f0df8-6203-4c29-b6bf-9de375b235c0.png">


### 입고조회 및 입고알림
<img width="1347" alt="image" src="https://user-images.githubusercontent.com/8960704/223732038-7371a6c7-d565-4ce5-9b31-53ad03975a37.png">


### 매대 관리
<img width="1308" alt="image" src="https://user-images.githubusercontent.com/8960704/223732158-0a00a488-207f-4d1b-a5db-cb8940b7763e.png">


### 안드로이드 어플리케이션
<img width="939" alt="image" src="https://user-images.githubusercontent.com/8960704/223733441-579e6d52-81fd-4fa5-aadb-3f46dc48a16c.png">

## 기술 스택
- Next.js(정적 내보내기), React, TypeScript, Tailwind CSS
- SQLite: [sql.js](https://github.com/sql-js/sql.js)(WASM)로 브라우저 안에서 실행하고 IndexedDB에 저장
- dnd-kit(드래그 앤 드롭)

이전 버전: AngularJS, Bootstrap, jQuery, Node.js, Express, WebSocket, MySQL

## 구조
서버가 없습니다. 데이터는 접속한 브라우저에만 저장되고 기기 사이에 공유되지 않습니다.

| 파일 | 역할 |
| --- | --- |
| `src/lib/schema.ts` | 테이블 정의와 예시 데이터 |
| `src/lib/db.ts` | SQLite 열기, 트랜잭션, 저장, 탭 사이 동기화 |
| `src/lib/queries.ts` | 읽기 |
| `src/lib/actions.ts` | 쓰기와 검증. 서버를 붙인다면 이 파일을 서버 액션으로 옮긴다 |

## 개발
```sh
npm install
npm run dev    # http://localhost:3000/local_food_management/
npm run build  # out/ 에 정적 파일 생성
```
`out/`의 내용을 `gh-pages` 브랜치에 올리면 배포됩니다(`v1/`, `frontend/`, `.nojekyll`은 남겨 둡니다).

## License
GPL license
