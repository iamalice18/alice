import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { FirebaseMessaging, Importance } from '@capacitor-firebase/messaging';

/**
 * 알림 주제(FCM topic). 발송기(notifier/)의 TOPIC 값과 반드시 같아야 한다.
 */
export const TOPICS = [
  { id: 'show', label: '새 공연·전시', desc: '공연안내에 새 공연이 올라오면' },
  { id: 'notice', label: '공지사항', desc: '재단 공지가 새로 올라오면' },
  { id: 'recruit', label: '채용공고', desc: '채용·오디션·합격자 발표' },
  { id: 'bid', label: '입찰공고', desc: '입찰·계약 공고' },
  { id: 'news', label: '문화예술소식', desc: '지역 문화예술 소식' },
] as const;
export type TopicId = (typeof TOPICS)[number]['id'];

export const DEFAULT_TOPICS: TopicId[] = ['show', 'notice'];
export const ANDROID_CHANNEL = 'jacf_default';

const KEY_TOPICS = 'push.topics';
const KEY_ASKED = 'push.asked';

export const pushSupported = () => Capacitor.isNativePlatform();

export async function getTopics(): Promise<TopicId[]> {
  const { value } = await Preferences.get({ key: KEY_TOPICS });
  return value ? (JSON.parse(value) as TopicId[]) : [];
}

/** 첫 실행 안내 카드를 이미 보여줬는지 */
export async function wasAsked() {
  return (await Preferences.get({ key: KEY_ASKED })).value === '1';
}
export async function markAsked() {
  await Preferences.set({ key: KEY_ASKED, value: '1' });
}

/** 알림 권한을 확인하고, 없으면 요청한다. 허용되면 true. */
export async function ensurePermission(): Promise<boolean> {
  if (!pushSupported()) return false;
  let { receive } = await FirebaseMessaging.checkPermissions();
  if (receive === 'prompt' || receive === 'prompt-with-rationale') {
    ({ receive } = await FirebaseMessaging.requestPermissions());
  }
  return receive === 'granted';
}

/** 선택한 주제로 구독 상태를 맞춘다. 권한이 없으면 false. */
export async function setTopics(next: TopicId[]): Promise<boolean> {
  if (next.length > 0 && !(await ensurePermission())) return false;
  const prev = await getTopics();
  await Promise.all([
    ...next.filter((t) => !prev.includes(t)).map((topic) => FirebaseMessaging.subscribeToTopic({ topic })),
    ...prev.filter((t) => !next.includes(t)).map((topic) => FirebaseMessaging.unsubscribeFromTopic({ topic })),
  ]);
  await Preferences.set({ key: KEY_TOPICS, value: JSON.stringify(next) });
  await markAsked();
  return true;
}

export interface ForegroundNotice {
  title: string;
  body: string;
  route?: string;
}

/**
 * 앱 시작 시 한 번 호출한다.
 * - Android 알림 채널 생성
 * - 저장된 구독을 다시 등록 (재설치·토큰 갱신 대비, 중복 구독은 무해)
 * - 알림을 눌러 앱이 열리면 data.route 화면으로 이동
 * - 앱을 보고 있을 때 온 알림은 onForeground로 넘겨 앱 안 배너로 보여준다
 */
export async function initPush(
  navigate: (route: string) => void,
  onForeground: (n: ForegroundNotice) => void,
) {
  if (!pushSupported()) return;

  await FirebaseMessaging.addListener('notificationActionPerformed', (e) => {
    const route = (e.notification.data as { route?: string } | undefined)?.route;
    if (route) navigate(route);
  });
  await FirebaseMessaging.addListener('notificationReceived', (e) => {
    const n = e.notification;
    onForeground({
      title: n.title ?? '정선아리랑문화재단',
      body: n.body ?? '',
      route: (n.data as { route?: string } | undefined)?.route,
    });
  });

  if (Capacitor.getPlatform() === 'android') {
    await FirebaseMessaging.createChannel({
      id: ANDROID_CHANNEL,
      name: '재단 소식',
      description: '공연·공지·채용 알림',
      importance: Importance.High,
    }).catch(() => {});
  }

  const topics = await getTopics();
  if (topics.length > 0) {
    const { receive } = await FirebaseMessaging.checkPermissions();
    if (receive === 'granted') {
      await Promise.all(topics.map((topic) => FirebaseMessaging.subscribeToTopic({ topic }))).catch(() => {});
    }
  }
}
