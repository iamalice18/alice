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
| 푸시 알림 (새 공연·공지·채용·입찰·문화예술소식 주제별 구독, 알림 누르면 해당 글로 이동) | 앱 화면 + FCM |
| 예매하기·예매확인, 로그인·회원가입, 대관신청, 소개 페이지 등 | 원본 사이트를 **인앱 브라우저**로 열기 |

예매·로그인처럼 세션과 결제가 필요한 기능은 원본 사이트를 그대로 써서 기능 누락 없이 동작합니다.
하단 탭은 홈 · 공연 · 소식 · 갤러리 · 전체메뉴입니다.

```
src/
  api/site.ts     사이트 요청 (네이티브: CapacitorHttp / 웹 개발: Vite 프록시), 인앱 브라우저 열기
  api/parse.ts    공연·게시판·갤러리 HTML 파서, 본문 정리(DOMPurify), base64 페이징
  api/menu.ts     전체 메뉴 구조, 게시판 코드, 연락처·SNS
  pages/          Home, Shows, Board, Gallery, MenuAll
  push.ts         푸시 알림: 권한, 토픽 구독, 알림 눌렀을 때 화면 이동
  App.tsx         라우팅, 하단 탭, Android 뒤로가기, 앱 사용 중 알림 배너
android/ ios/     Capacitor 네이티브 프로젝트
notifier/         새 글 감지 → FCM 발송기 (Node.js)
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

## 푸시 알림

```
홈페이지 ──(30분마다 확인)──▶ notifier/ (GitHub Actions) ──FCM 토픽──▶ 앱
  새 글 번호(idx)가 지난번보다 크면 발송      show · notice · recruit · bid · news
```

- **앱** (`src/push.ts`): 첫 실행 때 홈에 "알림 받기" 카드를 한 번 보여주고, 허용하면 `새 공연`·`공지사항`을 구독합니다.
  전체메뉴 › 앱 설정 › **알림 설정**에서 주제별로 켜고 끕니다. 알림을 누르면 해당 공연·게시물 화면이 열리고,
  앱을 보고 있을 때 온 알림은 화면 위쪽 배너로 보여줍니다.
- **발송기** (`notifier/index.mjs`): 게시판 첫 페이지와 공연안내를 읽어 새 글을 찾고 FCM 토픽으로 보냅니다.
  처음 실행할 때는 현재 글 번호만 기록하고 알림은 보내지 않습니다. 한 번에 주제별 최대 3건까지만 보냅니다.
- **정기 실행** (`.github/workflows/jacf-push.yml`): 매시 7분·37분에 실행됩니다. 마지막으로 본 글 번호는 Actions 캐시에 보관합니다.
  GitHub의 예약 실행은 **기본 브랜치에 있는 워크플로만** 동작하므로, 이 브랜치를 병합해야 시작됩니다.

### 처음 한 번 설정

1. [Firebase 콘솔](https://console.firebase.google.com/)에서 프로젝트를 만들고 앱 2개를 등록합니다 (패키지/번들 ID `kr.or.jacf.app`).
   - Android: `google-services.json` → `android/app/google-services.json`
   - iOS: `GoogleService-Info.plist` → Xcode에서 `App/App` 그룹에 추가 (**없으면 iOS 앱이 시작할 때 종료됩니다**)
2. iOS 추가 설정
   - Apple Developer에서 APNs 인증 키(.p8)를 만들어 Firebase › 프로젝트 설정 › 클라우드 메시징에 등록
   - Xcode › Signing & Capabilities에서 **Push Notifications**, **Background Modes › Remote notifications** 확인
     (`App.entitlements`, `Info.plist`에 미리 넣어 두었습니다)
   - `cd ios/App && pod install`
3. 발송기 키: Firebase › 프로젝트 설정 › 서비스 계정 › **새 비공개 키 생성** → JSON 파일 내용 전체를
   GitHub 저장소 Settings › Secrets and variables › Actions에 `FIREBASE_SERVICE_ACCOUNT`로 저장합니다.
   이 키는 절대 저장소에 커밋하지 마세요.
4. 확인: Actions › jacf-push › Run workflow에서 `test_topic`에 `notice`를 넣고 실행하면, 공지사항을 구독한 기기에 시험 알림이 옵니다.

### 발송기 직접 실행

```bash
cd notifier && npm install
npm run check                                    # 발송 없이 새 글 감지 결과만 출력
FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" node index.mjs           # 실제 발송
FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" node index.mjs --test show   # 시험 알림
```

축제 안내처럼 수동으로 보낼 알림은 Firebase 콘솔 › Messaging에서 토픽을 골라 보내면 됩니다.
추가 데이터에 `route` = `/shows/676` 같은 앱 경로를 넣으면 알림을 눌렀을 때 그 화면이 열립니다.

## 유지보수 시 주의

- 앱은 홈페이지 HTML 구조(`table.table-hover`, `.text-subject`, `bbs_data` 등)를 읽습니다.
  홈페이지 개편으로 마크업이 바뀌면 `src/api/parse.ts`를 고쳐야 합니다.
  장기적으로는 홈페이지에 JSON API(공연·게시판 목록)를 추가해 파서를 대체하는 것을 권장합니다.
- 게시판 목록 제목은 사이트가 `..`으로 잘라서 내려주므로, 전체 제목은 상세 화면에서 보입니다.

## 스토어 출시 전 확인

- 재단 명칭·로고를 쓰므로 **재단의 승인을 받은 계정(재단 명의 개발자 계정)으로 출시**해야 합니다.
- 개인정보처리방침 URL: `https://www.jacf.or.kr/jacf/pageview.php?url=sub11a&keyvalue=sub11`
- 다음 단계 후보: 공연 관심 등록(공연 전날 알림), 오프라인 캐시, 지도 길찾기 연동.
