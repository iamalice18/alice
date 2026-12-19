/**
 * 정선아리랑문화재단 새 글 알림 발송기
 *
 * 홈페이지의 게시판 첫 페이지와 공연안내를 읽어, 지난번 실행 이후 새로 생긴 글(idx가 더 큰 글)을
 * FCM 토픽 메시지로 보낸다. 앱은 같은 이름의 토픽을 구독한다 (src/push.ts의 TOPICS).
 *
 *   node index.mjs --dry-run         발송 없이 감지 결과만 출력 (상태 파일도 갱신하지 않음)
 *   node index.mjs                   실제 발송 (FIREBASE_SERVICE_ACCOUNT 환경변수 필요)
 *   node index.mjs --test <topic>    해당 토픽으로 시험 알림 1건 발송
 *
 * 환경변수
 *   FIREBASE_SERVICE_ACCOUNT  Firebase 서비스 계정 키 JSON 내용 (문자열)
 *   STATE_FILE                마지막으로 본 글 번호를 저장할 파일 (기본: ./state.json)
 */
import { readFile, writeFile } from 'node:fs/promises';
import { DOMParser } from 'linkedom';

const BASE = 'https://www.jacf.or.kr/jacf/';
const STATE_FILE = process.env.STATE_FILE || new URL('./state.json', import.meta.url).pathname;
/** 한 번 실행에 출처별로 보낼 최대 알림 수 (오래된 글이 한꺼번에 몰려와도 폭탄 알림 방지) */
const MAX_PER_SOURCE = 3;

const SOURCES = [
  { id: 'show', topic: 'show', label: '새 공연', kind: 'show', path: 'pageview.php?url=sub01a&keyvalue=sub01' },
  { id: 'sub05a', topic: 'notice', label: '공지사항', kind: 'board' },
  { id: 'sub05c', topic: 'recruit', label: '채용공고', kind: 'board' },
  { id: 'sub05b', topic: 'bid', label: '입찰공고', kind: 'board' },
  { id: 'sub05e', topic: 'news', label: '문화예술소식', kind: 'board' },
];

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const TEST_TOPIC = args.includes('--test') ? args[args.indexOf('--test') + 1] : null;

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

async function get(path) {
  const res = await fetch(new URL(path, BASE), { headers: { 'User-Agent': 'jacf-app-notifier' } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return new DOMParser().parseFromString(await res.text(), 'text/html');
}

function bbsKey(href) {
  return href.match(/bbs_data=([^&]+)/)?.[1] ?? '';
}
function idxOfKey(key) {
  try {
    return Number(Buffer.from(key.replace(/\|+$/, ''), 'base64').toString().match(/idx=(\d+)/)?.[1] ?? 0);
  } catch {
    return 0;
  }
}

/** 게시판 첫 페이지의 글 목록 (고정 공지 포함) */
async function boardItems(code) {
  const d = await get(`bbsNew_list.php?code=${code}&keyvalue=${code.slice(0, 5)}`);
  return [...d.querySelectorAll('table.table-hover tbody a[href*="bbsNew_view"]')]
    .map((a) => {
      const key = bbsKey(a.getAttribute('href') ?? '');
      return { idx: idxOfKey(key), title: clean(a.textContent), route: `/board/${code}/${encodeURIComponent(key)}`, key };
    })
    .filter((i) => i.idx > 0);
}

/** 목록 제목은 ".."으로 잘려 있으므로 상세에서 전체 제목을 읽는다 */
async function fullTitle(key, fallback) {
  try {
    const d = await get(`bbsNew_view.php?bbs_data=${key}`);
    const th = d.querySelector('table.table-striped th[colspan="6"]');
    th?.querySelector('button')?.remove();
    const m = clean(th?.textContent).match(/제\s*목\s*:\s*(.*)$/);
    return m?.[1] || fallback;
  } catch {
    return fallback;
  }
}

async function showItems(path) {
  const d = await get(path);
  const seen = new Map();
  for (const a of d.querySelectorAll('a[href*="sub01a_view"]')) {
    const idx = Number((a.getAttribute('href') ?? '').match(/idx=(\d+)/)?.[1] ?? 0);
    const card = a.closest('.col-6');
    const lis = card?.querySelectorAll('.text-subject li') ?? [];
    if (!idx || lis.length < 3 || seen.has(idx)) continue;
    const genre = clean(lis[0].textContent);
    const title = clean(lis[1].textContent);
    const period = clean(lis[2].textContent).replace(/\/\d+$/, '');
    seen.set(idx, { idx, title: `${title} (${genre} · ${period})`, route: `/shows/${idx}` });
  }
  return [...seen.values()];
}

async function loadState() {
  try {
    return JSON.parse(await readFile(STATE_FILE, 'utf8'));
  } catch {
    return null;
  }
}

let messaging;
async function fcm() {
  if (messaging) return messaging;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 환경변수가 없습니다.');
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getMessaging } = await import('firebase-admin/messaging');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  messaging = getMessaging();
  return messaging;
}

async function send(topic, title, body, route) {
  const message = {
    topic,
    notification: { title, body },
    data: { route },
    android: { priority: 'high', notification: { channelId: 'jacf_default', icon: 'ic_stat_notify', color: '#CEA139' } },
    apns: { payload: { aps: { sound: 'default' } } },
  };
  if (DRY) {
    console.log('  [dry-run]', JSON.stringify({ topic, title, body, route }));
    return;
  }
  const id = await (await fcm()).send(message);
  console.log('  sent', topic, id);
}

async function main() {
  if (TEST_TOPIC) {
    await send(TEST_TOPIC, '[시험] 정선아리랑문화재단', '푸시 알림 시험 발송입니다.', '/');
    return;
  }

  const prev = await loadState();
  const next = { ...(prev ?? {}) };
  const firstRun = !prev;
  if (firstRun) console.log('상태 파일이 없어 현재 글 번호만 기록합니다 (알림 없음).');

  for (const src of SOURCES) {
    try {
      const items = src.kind === 'show' ? await showItems(src.path) : await boardItems(src.id);
      const max = Math.max(0, ...items.map((i) => i.idx));
      const last = prev?.[src.id] ?? max;
      const fresh = items.filter((i) => i.idx > last).sort((a, b) => a.idx - b.idx);
      console.log(`${src.label}: 최신 #${max}, 지난번 #${last}, 새 글 ${fresh.length}건`);

      for (const item of fresh.slice(-MAX_PER_SOURCE)) {
        const body = item.key ? await fullTitle(item.key, item.title) : item.title;
        await send(src.topic, `[${src.label}] 정선아리랑문화재단`, body, item.route);
      }
      if (max > 0) next[src.id] = Math.max(max, last);
    } catch (e) {
      // 한 게시판이 실패해도 나머지는 계속, 그 게시판의 상태는 유지해서 다음 실행에 다시 본다
      console.error(`${src.label}: 실패 -`, e.message);
      process.exitCode = 1;
    }
  }

  if (!DRY) await writeFile(STATE_FILE, JSON.stringify(next, null, 2) + '\n');
  else console.log('[dry-run] 상태:', JSON.stringify(next));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
