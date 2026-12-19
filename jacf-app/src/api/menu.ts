/**
 * 원본 사이트의 전체 메뉴. route가 있으면 앱 네이티브 화면, 없으면 path를 인앱 브라우저로 연다.
 */
export interface MenuItem {
  label: string;
  route?: string;
  path?: string;
}
export interface MenuGroup {
  title: string;
  icon: string;
  items: MenuItem[];
}

const page = (url: string, key: string) => `pageview.php?url=${url}&keyvalue=${key}`;

/** 앱에서 목록·상세를 직접 그리는 게시판 */
export const BOARDS: Record<string, { title: string; kind: 'list' | 'photo' | 'video' }> = {
  sub05a: { title: '공지사항', kind: 'list' },
  sub05b: { title: '입찰공고', kind: 'list' },
  sub05c: { title: '채용공고', kind: 'list' },
  sub05d: { title: '언론보도', kind: 'list' },
  sub05e: { title: '문화예술소식', kind: 'list' },
  sub03c: { title: '지원사업자료실', kind: 'list' },
  sub06a: { title: '정보공개자료', kind: 'list' },
  sub07a: { title: '서식자료', kind: 'list' },
  sub09e: { title: '아리랑자료실', kind: 'list' },
  sub07b: { title: '포토갤러리', kind: 'photo' },
  sub07c: { title: '영상갤러리', kind: 'video' },
  sub09f: { title: '영상자료실', kind: 'video' },
};

/** 소식 탭에 보이는 게시판 */
export const NEWS_TABS = ['sub05a', 'sub05c', 'sub05b', 'sub05d', 'sub05e'];

export const MENU: MenuGroup[] = [
  {
    title: '공연전시', icon: '🎭', items: [
      { label: '공연안내', route: '/shows' },
      { label: '전시안내', path: page('sub01b', 'sub01') },
      { label: '관람예절', path: page('sub01c', 'sub01') },
      { label: '예매확인', path: page('sub01d', 'sub01') },
    ],
  },
  {
    title: '축제/프로그램', icon: '🎉', items: [
      { label: '정선아리랑제', path: page('sub02a', 'sub02') },
      { label: '정선아리랑제 공식 사이트', path: 'https://arirangfestival.kr/' },
      { label: '아리샘터프로그램', path: page('sub02b', 'sub02') },
    ],
  },
  {
    title: '주요사업', icon: '📋', items: [
      { label: '문화사업', path: page('sub03a', 'sub03') },
      { label: '기부금제도', path: page('sub03b', 'sub03') },
      { label: '지원사업자료실', route: '/board/sub03c' },
    ],
  },
  {
    title: '공간정보', icon: '🏛️', items: [
      { label: '대관안내', path: page('sub04a', 'sub04') },
      { label: '아리랑센터', path: page('sub04b', 'sub04') },
      { label: '박물관', path: page('sub04c', 'sub04') },
      { label: '아라리촌', path: page('sub04f', 'sub04') },
      { label: '아리샘터', path: page('sub04d', 'sub04') },
      { label: '예약현황', path: page('sub04e', 'sub04') },
      { label: 'VR 투어', path: 'vtour/index.html' },
    ],
  },
  {
    title: '알림마당', icon: '📢', items: [
      { label: '공지사항', route: '/board/sub05a' },
      { label: '입찰공고', route: '/board/sub05b' },
      { label: '채용공고', route: '/board/sub05c' },
      { label: '언론보도', route: '/board/sub05d' },
      { label: '문화예술소식', route: '/board/sub05e' },
      { label: '자주하는질문', path: 'bbsNew_list.php?code=sub05f&keyvalue=sub05' },
    ],
  },
  {
    title: '정보공개', icon: '📂', items: [
      { label: '정보공개자료', route: '/board/sub06a' },
      { label: '경영공시', path: 'bbsNew_md_list.php?code=sub06b_1&keyvalue=sub06' },
      { label: '안전경영', path: 'bbsNew_od_list.php?code=sub06b_21&keyvalue=sub06' },
      { label: '윤리경영', path: page('sub06c', 'sub06') },
      { label: '클린신고센터', path: page('sub06d', 'sub06') },
    ],
  },
  {
    title: '자료실', icon: '🗂️', items: [
      { label: '서식자료', route: '/board/sub07a' },
      { label: '포토갤러리', route: '/gallery/sub07b' },
      { label: '영상갤러리', route: '/gallery/sub07c' },
    ],
  },
  {
    title: '재단소개', icon: 'ℹ️', items: [
      { label: '인사말', path: page('sub08a', 'sub08') },
      { label: '소개및연혁', path: page('sub08b', 'sub08') },
      { label: '비전&경영전략', path: page('sub08c', 'sub08') },
      { label: 'CI', path: page('sub08f', 'sub08') },
      { label: '업무조직도', path: page('sub08d', 'sub08') },
      { label: '찾아오시는길', path: page('sub08e', 'sub08') },
    ],
  },
  {
    title: '정선아리랑', icon: '🎶', items: [
      { label: '정선아리랑', path: page('sub09a', 'sub09') },
      { label: '정선아리랑人', path: page('sub09b', 'sub09') },
      { label: '아리랑예술단', path: page('sub09c', 'sub09') },
      { label: '아리랑보존회', path: page('sub09d', 'sub09') },
      { label: '아리랑자료실', route: '/board/sub09e' },
      { label: '영상자료실', route: '/gallery/sub09f' },
    ],
  },
  {
    title: '앱 설정', icon: '⚙️', items: [
      { label: '알림 설정', route: '/settings/push' },
    ],
  },
  {
    title: '회원', icon: '👤', items: [
      { label: '로그인', path: page('login1', 'login') },
      { label: '회원가입', path: page('join', 'login') },
      { label: '이용약관', path: page('join', 'login') },
      { label: '개인정보처리방침', path: page('sub11a', 'sub11') },
    ],
  },
];

export const CONTACT = {
  name: '(재)정선아리랑문화재단',
  address: '강원특별자치도 정선군 정선읍 애산로 51 아리랑센터 2층',
  tel: '033-560-3000',
  fax: '033-563-2090',
};

export const SNS = [
  { label: '유튜브', url: 'https://www.youtube.com/channel/UCm-JIGmdhu7M7w5evscnMOg/featured' },
  { label: '인스타그램', url: 'https://www.instagram.com/jacf_kr/' },
  { label: '블로그', url: 'https://blog.naver.com/jacf_kr' },
  { label: '페이스북', url: 'https://www.facebook.com/AriArari0402/' },
];
