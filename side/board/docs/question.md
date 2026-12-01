# 한눈에 보기

## 프로젝트 기술 스택

### 예시

- **IDE** : VSCode(Visual Studio Code - 1.97.2)
- **Node.js** : 20.18.1
- **Framework** : CRA(create-react-app), Vite, Next.js
- **Language** : TypeScript
- **CSS** : MUI(Material UI), shadcn

---

# 변경 내용

| 날짜       | 버전 | 순번 | 내용                                   |
| ---------- | ---- | ---- | -------------------------------------- |
| 2026.11.26 | `v1` | 1    | node                                   |
| 2026.11.27 | `v2` | 1    | typescript                             |
| 2026.11.27 | `v2` | 2    | node -> npm 변경 시 추가된 파일과 내용 |

# 학습 로드맵

## Node.js

## TypeScript

---

# v6.2 · React 실무 라이브러리와 UI 선택

검색·페이징에 앞서 **shadcn/ui와 Tailwind CSS**를 적용하는 방향을 검토했다. 글쓰기·수정 폼에서 공통 UI를 먼저 만들면 이후 검색 입력창과 페이지 이동 버튼에도 재사용할 수 있다.

## shadcn/ui와 MUI 비교

State of React 2025 설문에서는 응답자의 사용 경험 기준으로 MUI가 가장 많았고, shadcn/ui가 빠르게 뒤따랐다. 프로젝트에서 선택할 때는 기존 디자인 시스템과 필요한 컴포넌트를 함께 고려한다. [State of React 2025 · UI Libraries](https://2025.stateofreact.com/en-US/libraries/component-libraries/)

| 선택지 | 적합한 상황 | 고려할 점 |
| --- | --- | --- |
| **shadcn/ui + Tailwind CSS** | 버튼·폼·다이얼로그를 제품 디자인에 맞춰 다듬고, 공통 UI를 팀에서 관리할 때 | 필요한 컴포넌트의 소스가 프로젝트에 들어온다. 직접 수정할 수 있고 수정한 코드의 유지보수도 팀이 맡는다. [shadcn/ui 소개](https://ui.shadcn.com/docs) |
| **MUI** | 완성된 컴포넌트와 테마로 업무 화면을 빠르게 구성할 때 | MUI X Data Grid는 정렬·필터·편집이 필요한 관리자 화면에서 검토할 수 있다. 열 고정이나 엑셀 내보내기 같은 고급 기능은 상용 플랜에 포함된다. [MUI X Data Grid](https://mui.com/x/react-data-grid/) |

사용자용 게시판(FO)은 글 목록·상세와 작성·수정 폼이 중심이므로 shadcn/ui를 추천한다. 관리자용 화면(BO)의 표 라이브러리는 열 고정, 일괄 편집, 엑셀 내보내기 등 실제 요구사항이 정해질 때 선택한다.

## React 프로젝트에서 용도별로 쓰는 도구

| 용도 | 대표 도구 | 게시판에서의 적용 시점 |
| --- | --- | --- |
| 폼과 입력 검증 | React Hook Form, Formik, Zod | v6.1에서 글쓰기·수정에 React Hook Form과 Zod를 적용했다. |
| 서버 데이터 조회·캐시 | TanStack Query, SWR | 브라우저에서 조회 결과를 캐시하거나 미리 불러올 필요가 생길 때 검토한다. |
| 여러 화면이 공유하는 UI 상태 | Zustand, Redux Toolkit | 여러 화면이 함께 관리할 클라이언트 상태가 생길 때 검토한다. |
| UI와 스타일 | shadcn/ui, MUI, Ant Design, Tailwind CSS, CSS Modules | v6.2에서는 Tailwind CSS로 스타일을 작성하고 shadcn/ui로 공통 컴포넌트를 구성한다. |
| 테스트와 API 모킹 | Vitest, React Testing Library, Playwright, MSW | 각각 단위 테스트, 컴포넌트 테스트, 브라우저 테스트, API 응답 재현에 사용한다. 필요한 테스트부터 추가한다. |

[State of React 2025 · 라이브러리 조사](https://2025.stateofreact.com/en-US/libraries/)

## v6.2 적용 범위

기존 `feature/side-fo-ui-v6-refactor` 브랜치에서 진행한다.

1. Next.js에 Tailwind CSS와 shadcn/ui를 설정하고 현재 색상과 간격을 테마에 반영한다.
2. `Button`, `Input`, `Textarea`, `Label`, `Dialog`를 글쓰기·수정 화면에 적용한다.
3. 키보드로 다이얼로그를 열고 닫을 수 있는지, 필드 오류가 표시되는지, 중복 제출을 막고 저장 실패 후 입력값을 유지하는지 확인한다.

이후 검색·페이징 화면에서 같은 입력창과 버튼을 재사용한다.
