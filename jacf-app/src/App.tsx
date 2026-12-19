import { useEffect, useState } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import Home from './pages/Home';
import { ShowDetail, ShowList } from './pages/Shows';
import { BoardPage, BoardView, News } from './pages/Board';
import Gallery from './pages/Gallery';
import MenuAll from './pages/MenuAll';
import PushSettings from './pages/PushSettings';
import { initPush, type ForegroundNotice } from './push';

const TABS = [
  { to: '/', label: '홈', icon: '⌂' },
  { to: '/shows', label: '공연', icon: '🎭' },
  { to: '/news', label: '소식', icon: '📢' },
  { to: '/gallery', label: '갤러리', icon: '🖼' },
  { to: '/menu', label: '전체', icon: '☰' },
];

/** Android 하드웨어 뒤로가기: 탭 루트에서는 앱 종료, 그 외에는 이전 화면 */
function BackButton() {
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = CapApp.addListener('backButton', () => {
      if (TABS.some((t) => t.to === loc.pathname)) CapApp.exitApp();
      else nav(-1);
    });
    return () => { sub.then((s) => s.remove()); };
  }, [loc.pathname, nav]);
  return null;
}

/** 푸시 초기화 + 앱 사용 중 도착한 알림을 상단 배너로 표시 */
function Push() {
  const nav = useNavigate();
  const [toast, setToast] = useState<ForegroundNotice>();
  useEffect(() => {
    initPush((route) => nav(route), setToast).catch((e) => console.warn('push init failed', e));
  }, [nav]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(undefined), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <button
      className="toast"
      onClick={() => {
        if (toast.route) nav(toast.route);
        setToast(undefined);
      }}
    >
      <strong>{toast.title}</strong>
      <small>{toast.body}</small>
    </button>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <BackButton />
      <ScrollTop />
      <Push />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shows" element={<ShowList />} />
          <Route path="/shows/:idx" element={<ShowDetail />} />
          <Route path="/news" element={<News />} />
          <Route path="/board/:code" element={<BoardPage />} />
          <Route path="/board/:code/:key" element={<BoardView />} />
          <Route path="/gallery" element={<Gallery fixedCode="sub07b" />} />
          <Route path="/gallery/:code" element={<Gallery />} />
          <Route path="/menu" element={<MenuAll />} />
          <Route path="/settings/push" element={<PushSettings />} />
        </Routes>
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'}>
            <span className="tab-icon">{t.icon}</span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </HashRouter>
  );
}
