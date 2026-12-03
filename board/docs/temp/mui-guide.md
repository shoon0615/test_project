# MUI 설치와 사용법

**MUI(Material UI)**는 React에서 표, 버튼, 입력창처럼 자주 쓰는 화면 부품을 제공하는 라이브러리입니다. v7.2에서는 관리자 목록에 적용했습니다. 화면 데이터는 기존 Next.js 서버 페이지가 조회하고, MUI 컴포넌트가 표와 검색창을 표시합니다.

## 설치한 패키지

| 패키지 | 설치 버전 | 역할 |
| --- | --- | --- |
| `@mui/material` | 9.6.0 | 표, 버튼, 입력창, 페이지 탐색 등 UI 부품 |
| `@mui/material-nextjs` | 9.6.0 | Next.js App Router에서 MUI 스타일을 처리하는 공급자 |
| `@emotion/react` | 11.14.0 | MUI 스타일을 적용하는 Emotion 라이브러리 |
| `@emotion/styled` | 11.14.1 | 스타일이 적용된 컴포넌트를 만드는 Emotion 기능 |
| `@emotion/cache` | 11.14.0 | 스타일 캐시 관리 |

패키지는 이미 `package.json`과 `package-lock.json`에 기록되어 있습니다. 새 환경에서는 `board/ui`에서 `npm ci`를 실행하면 기록된 버전이 설치됩니다.

## 화면에서 사용하는 방법

관리자 화면의 [admin-list.tsx](../../ui/src/features/admin-posts/components/admin-list.tsx)는 클라이언트 컴포넌트입니다. `AppRouterCacheProvider`가 App Router에서 사용할 스타일 캐시를 제공하고, `ThemeProvider`는 글꼴과 기본 색상을 적용합니다. `sx`는 컴포넌트에 스타일을 지정하는 MUI 속성입니다.

```tsx
<AppRouterCacheProvider>
  <ThemeProvider theme={theme}>
    <Button variant="contained">검색</Button>
  </ThemeProvider>
</AppRouterCacheProvider>
```

실제 검색창은 `TextField`와 `Button`을 GET 폼에 넣습니다. `name="q"` 덕분에 검색어가 주소의 `q`로 전달되고, 서버 페이지가 해당 제목을 찾습니다.

```tsx
<Box component="form" action="/admin" method="get">
  <TextField name="q" label="제목 검색" defaultValue={query} />
  <Button type="submit" variant="contained">검색</Button>
</Box>
```

표는 `Table`, `TableHead`, `TableBody`, `TableRow`, `TableCell`을 조합합니다. 실제 화면에서는 글마다 제목·작성자·작성일을 표시하고 `TableContainer`로 작은 화면의 가로 이동을 지원합니다. `Pagination`은 전체 페이지 수와 현재 페이지를 받아 번호를 표시하며, 실제 코드의 `PaginationItem`은 검색어가 유지되는 Next.js 링크로 연결됩니다.

```tsx
<Table>
  <TableHead><TableRow><TableCell scope="col">제목</TableCell></TableRow></TableHead>
  <TableBody><TableRow><TableCell>예시 게시글</TableCell></TableRow></TableBody>
</Table>
<Pagination count={10} page={1} showFirstButton showLastButton />
```

**실습** · `npm run dev`를 실행해 `/admin`을 열고 검색어를 입력한 다음 페이지를 이동해 보세요. 주소에 검색어가 유지되는지 확인하고 `conditionsUrl`과 `Pagination`을 찾아보세요. [MUI Table](https://mui.com/material-ui/react-table/) · [MUI Pagination](https://mui.com/material-ui/react-pagination/)
