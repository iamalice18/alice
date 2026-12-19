import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export const ORIGIN = 'https://www.jacf.or.kr';
export const BASE = `${ORIGIN}/jacf/`;

/** 사이트 상대경로(예: "pageview.php?url=sub01a")를 절대 URL로 바꾼다. */
export function siteUrl(path: string, from: string = BASE): string {
  return new URL(path, from).toString();
}

const cache = new Map<string, { at: number; html: string }>();
const TTL = 5 * 60 * 1000;

/**
 * 사이트 페이지 HTML을 가져온다.
 * - 네이티브(Android/iOS): CapacitorHttp로 직접 요청 (CORS 없음)
 * - 웹(개발 서버): Vite 프록시 /site 를 거쳐 요청
 */
export async function fetchHtml(path: string, force = false): Promise<{ html: string; url: string }> {
  const url = siteUrl(path);
  const hit = cache.get(url);
  if (!force && hit && Date.now() - hit.at < TTL) return { html: hit.html, url };

  let html: string;
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({ url, responseType: 'text' });
    if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
    html = typeof res.data === 'string' ? res.data : String(res.data);
  } else {
    const res = await fetch(url.replace(ORIGIN, './site'));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  }
  cache.set(url, { at: Date.now(), html });
  return { html, url };
}

/** 앱에서 직접 구현하지 않은 화면(예매, 로그인, 대관신청 등)은 원본 사이트를 인앱 브라우저로 연다. */
export async function openExternal(pathOrUrl: string) {
  const url = /^https?:/.test(pathOrUrl) ? pathOrUrl : siteUrl(pathOrUrl);
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url, toolbarColor: '#0d1f39', presentationStyle: 'popover' });
  } else {
    window.open(url, '_blank', 'noopener');
  }
}
