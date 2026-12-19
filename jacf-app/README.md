# 정선아리랑문화재단 모바일 하이브리드 앱

[정선아리랑문화재단 홈페이지](https://www.jacf.or.kr/)를 모바일에 맞춰 다시 구성한 하이브리드 앱입니다.
**React + TypeScript + Vite**로 화면을 만들고 **Capacitor**로 Android·iOS 앱을 빌드합니다.

## 구조: 네이티브 화면 + 원본 사이트 혼합

서버를 따로 두지 않고, 앱이 기존 홈페이지 HTML을 직접 읽어 모바일 화면으로 다시 그립니다.
관리자는 지금처럼 홈페이지 관리자 화면에 글을 올리면 앱에도 바로 반영됩니다.

| 화면 | 방식 |
|---|---|
| 홈 (퀵메뉴, 공연 포스터, 공지·채용, 공간 안내, SNS) | 앱 화면 |
| 공연안내 목록 (장르 필터) · 공연 상세 | 앱 화면 |
| 알림마당: 공지사항·채용·입찰·언론보도·문화예술소식 (목록 + 상세, 첨부파일) | 앱 화면 |
| 자료실·정보공개자료·지원사업자료실·아리랑자료실 | 앱 화면 |
| 포토갤러리 · 영상갤러리 · 영상자료실 (전체화면 뷰어, 유튜브 재생) | 앱 화면 |
| 예매하기·예매확인, 로그인·회원가입, 대관신청, 소개 페이지 등 | 원본 사이트를 **인앱 브라우저**로 열기 |

예매·로그인처럼 세션과 결제가 필요한 기능은 원본 사이트를 그대로 써서 기능 누락 없이 동작합니다.
하단 탭은 홈 · 공연 · 소식 · 갤러리 · 전체메뉴입니다.

```
src/
  api/site.ts     사이트 요청 (네이티브: CapacitorHttp / 웹 개발: Vite 프록시), 인앱 브라우저 열기
  api/parse.ts    공연·게시판·갤러리 HTML 파서, 본문 정리(DOMPurify), base64 페이징
  api/menu.ts     전체 메뉴 구조, 게시판 코드, 연락처·SNS
  pages/          Home, Shows, Board, Gallery, MenuAll
  App.tsx         라우팅, 하단 탭, Android 뒤로가기 처리
android/ ios/     Capacitor 네이티브 프로젝트
```

## 개발

```bash
cd jacf-app
npm install
npm run dev          # http://localhost:5173 (브라우저 개발자도구에서 모바일 화면으로 보기)
```

브라우저에서는 CORS 때문에 사이트를 직접 읽을 수 없어 개발 서버가 `/site` 경로로 프록시합니다.
네이티브 앱에서는 `CapacitorHttp`가 직접 요청하므로 프록시가 필요 없습니다.

## 앱 빌드

```bash
npm run android      # 빌드 → 동기화 → Android Studio 열기 (Android Studio 필요)
npm run ios          # 빌드 → 동기화 → Xcode 열기 (macOS + Xcode 필요)
```

- 앱 ID: `kr.or.jacf.app`, 앱 이름: `정선아리랑문화재단` (`capacitor.config.ts`에서 변경)
- 앱 아이콘·스플래시: `@capacitor/assets`로 `resources/icon.png`(1024×1024)에서 생성 권장

## 유지보수 시 주의

- 앱은 홈페이지 HTML 구조(`table.table-hover`, `.text-subject`, `bbs_data` 등)를 읽습니다.
  홈페이지 개편으로 마크업이 바뀌면 `src/api/parse.ts`를 고쳐야 합니다.
  장기적으로는 홈페이지에 JSON API(공연·게시판 목록)를 추가해 파서를 대체하는 것을 권장합니다.
- 게시판 목록 제목은 사이트가 `..`으로 잘라서 내려주므로, 전체 제목은 상세 화면에서 보입니다.

## 스토어 출시 전 확인

- 재단 명칭·로고를 쓰므로 **재단의 승인을 받은 계정(재단 명의 개발자 계정)으로 출시**해야 합니다.
- 개인정보처리방침 URL: `https://www.jacf.or.kr/jacf/pageview.php?url=sub11a&keyvalue=sub11`
- 다음 단계 후보: 푸시 알림(FCM, 공지·공연 오픈 알림), 공연 관심 등록, 오프라인 캐시, 지도 길찾기 연동.
