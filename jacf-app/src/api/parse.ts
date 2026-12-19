import DOMPurify from 'dompurify';
import { siteUrl } from './site';
import type {
  Attachment, BoardItem, BoardPost, GalleryItem, Paged, Performance, PerformanceDetail,
} from './types';

const doc = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const clean = (s?: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

/** 원본의 상대 경로 그대로 둔 채 파싱되므로, 페이지 URL 기준으로 절대 URL로 바꾼다. */
const abs = (src: string | null | undefined, pageUrl: string) => (src ? siteUrl(src, pageUrl) : '');

/** bbs_data 파라미터 값을 꺼낸다. */
export function bbsKey(href: string): string {
  const m = href.match(/bbs_data=([^&]+)/);
  return m ? m[1] : '';
}

/** 게시판 목록의 N번째 페이지 경로. 사이트는 base64로 인코딩한 쿼리를 bbs_data로 받는다. */
export function boardPagePath(code: string, page: number, perPage: number) {
  const group = code.slice(0, 5);
  const q = `startPage=${page * perPage}&code=${code}&table=cs_bbs_data_new&search_item=&search_order=&url=${code}&keyvalue=${group}`;
  return `bbsNew_list.php?bbs_data=${btoa(q)}||`;
}

function hasNextPage(d: Document, page: number, perPage: number): boolean {
  const starts = Array.from(d.querySelectorAll<HTMLAnchorElement>('.pagination a[href*="bbs_data="]'))
    .map((a) => {
      try {
        const raw = atob(bbsKey(a.getAttribute('href') ?? '').replace(/\|+$/, ''));
        const m = raw.match(/startPage=(\d+)/);
        return m ? Number(m[1]) : -1;
      } catch {
        return -1;
      }
    });
  return starts.some((s) => s > page * perPage);
}

/** 에디터 본문 HTML을 안전하게 정리하고 이미지·링크를 절대 경로로 바꾼다. */
function sanitizeBody(el: Element | null, pageUrl: string): string {
  if (!el) return '';
  el.querySelectorAll('img').forEach((img) => {
    img.setAttribute('src', abs(img.getAttribute('src'), pageUrl));
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.setAttribute('loading', 'lazy');
  });
  el.querySelectorAll('a').forEach((a) => {
    const h = a.getAttribute('href');
    if (h && !h.startsWith('javascript:')) a.setAttribute('href', abs(h, pageUrl));
    a.setAttribute('target', '_blank');
  });
  el.querySelectorAll('[style]').forEach((n) => {
    // 고정 폭·글꼴 지정은 모바일에서 레이아웃을 깨뜨리므로 제거
    const st = (n as HTMLElement).style;
    st.removeProperty('width');
    st.removeProperty('font-family');
    st.removeProperty('font-size');
  });
  return DOMPurify.sanitize(el.innerHTML, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['target', 'allowfullscreen', 'frameborder'],
  });
}

function parseAttachments(cell: Element | null, pageUrl: string): Attachment[] {
  if (!cell) return [];
  return Array.from(cell.querySelectorAll('a'))
    .filter((a) => a.getAttribute('href'))
    .map((a) => ({ name: clean(a.textContent), url: abs(a.getAttribute('href'), pageUrl) }));
}

// ---------------- 공연 ----------------

export function parsePerformances(html: string, pageUrl: string): Performance[] {
  const d = doc(html);
  const out: Performance[] = [];
  const seen = new Set<string>();
  // 공연안내 페이지와 메인 페이지는 카드 마크업이 조금 다르므로 카드 단위(.col-6)로 읽는다.
  d.querySelectorAll<HTMLAnchorElement>('a[href*="sub01a_view"]').forEach((a) => {
    const idx = (a.getAttribute('href') ?? '').match(/idx=(\d+)/)?.[1];
    const card = a.closest('.col-6');
    const img = card?.querySelector('img.image');
    const lis = card?.querySelectorAll('.text-subject li');
    if (!idx || !card || !img || !lis || lis.length < 3 || seen.has(idx)) return;
    seen.add(idx);
    const status = Array.from(card.querySelectorAll('.text2, .text3'))
      .map((n) => clean(n.textContent))
      .find((t) => t && t !== '상세보기') ?? '';
    out.push({
      idx,
      poster: abs(img.getAttribute('src'), pageUrl),
      genre: clean(lis[0].textContent),
      title: clean(lis[1].textContent),
      period: clean(lis[2].textContent).replace(/\/\d+$/, ''),
      status,
    });
  });
  return out;
}

export function parsePerformanceDetail(html: string, pageUrl: string, idx: string): PerformanceDetail {
  const d = doc(html);
  const table = d.querySelector('table.tablecss');
  const info: { label: string; value: string }[] = [];
  let files: Attachment[] = [];
  table?.querySelectorAll('tr').forEach((tr) => {
    const label = clean(tr.querySelector('th')?.textContent);
    const td = tr.querySelector('td');
    if (label.includes('파일')) {
      files = parseAttachments(td, pageUrl);
      return;
    }
    const value = clean(td?.textContent);
    if (label && value && value !== '/' && value !== '0 원') info.push({ label, value });
  });
  const container = table?.closest('.container');
  const title = clean(container?.querySelector('p strong')?.textContent);
  const poster = abs(container?.querySelector('img.image')?.getAttribute('src'), pageUrl);
  const body = container?.querySelector('.img-100') ?? null;
  return {
    idx,
    title,
    poster,
    genre: '',
    status: '',
    period: info.find((i) => i.label === '공연날짜')?.value ?? '',
    info,
    files,
    bodyHtml: sanitizeBody(body, pageUrl),
  };
}

// ---------------- 게시판 ----------------

export const BOARD_PER_PAGE = 20;

export function parseBoardList(html: string, page: number): Paged<BoardItem> {
  const d = doc(html);
  const table = d.querySelector('table.table-hover');
  const heads = Array.from(table?.querySelectorAll('thead th') ?? []).map((th) => clean(th.textContent));
  const col = (name: string) => heads.indexOf(name);
  const items: BoardItem[] = [];
  table?.querySelectorAll('tbody tr').forEach((tr) => {
    const tds = tr.querySelectorAll('td');
    const a = tr.querySelector<HTMLAnchorElement>('a[href*="bbsNew_view"]');
    if (!a) return;
    const cell = (name: string) => (col(name) >= 0 ? clean(tds[col(name)]?.textContent) : '');
    items.push({
      title: clean(a.textContent),
      category: cell('구분'),
      author: cell('작성자'),
      date: cell('등록일'),
      views: cell('조회수'),
      pinned: !!tds[0]?.querySelector('button'),
      hasFile: col('첨부') >= 0 && !!tds[col('첨부')]?.querySelector('img'),
      key: bbsKey(a.getAttribute('href') ?? ''),
    });
  });
  // 고정 공지는 모든 페이지 상단에 반복되므로 첫 페이지에만 남긴다
  const list = page === 0 ? items : items.filter((i) => !i.pinned);
  return { items: list, hasMore: hasNextPage(d, page, BOARD_PER_PAGE) };
}

export function parseBoardPost(html: string, pageUrl: string): BoardPost {
  const d = doc(html);
  const table = d.querySelector('table.table-striped');
  const heads = Array.from(table?.querySelectorAll('th[colspan="6"]') ?? []);
  const head = heads[0];
  // 구분은 "[일반] 제 목 : ..." 형태이거나 버튼 배지(<button>합격공고</button>)로 들어온다.
  const badge = clean(head?.querySelector('button')?.textContent);
  head?.querySelector('button')?.remove();
  const headText = clean(head?.textContent);
  const m = headText.match(/^(?:\[([^\]]*)\])?\s*제\s*목\s*:\s*(.*)$/);
  const field = (label: string) => {
    const th = Array.from(table?.querySelectorAll('th') ?? []).find((t) => clean(t.textContent) === label);
    return th?.nextElementSibling ?? null;
  };
  return {
    category: badge || m?.[1] || '',
    title: m?.[2] ?? headText,
    notes: heads.slice(1).map((h) => clean(h.textContent)).filter(Boolean),
    author: clean(field('작성자')?.textContent),
    date: clean(field('등록일')?.textContent),
    views: clean(field('조회수')?.textContent),
    files: parseAttachments(field('첨부'), pageUrl),
    bodyHtml: sanitizeBody(table?.querySelector('td.img_td') ?? null, pageUrl),
  };
}

// ---------------- 갤러리 (포토/영상) ----------------

export function parseGallery(html: string, pageUrl: string, page: number, perPage: number): Paged<GalleryItem> {
  const d = doc(html);
  const items: GalleryItem[] = [];
  d.querySelectorAll<HTMLAnchorElement>('td.p-3 a[href*="bbsNew_view"]').forEach((a) => {
    const card = a.closest('td[style*="width:33"]');
    if (!card) return;
    const iframe = card.querySelector('iframe');
    const yt = iframe?.getAttribute('src')?.match(/embed\/([\w-]+)/)?.[1];
    const big = card.querySelector('a[data-lightbox]');
    const tds = card.querySelectorAll('td.p-3');
    items.push({
      title: clean(big?.getAttribute('title')) || clean(a.textContent),
      date: clean(tds[tds.length - 1]?.textContent),
      thumb: yt
        ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg`
        : abs(card.querySelector('img')?.getAttribute('src'), pageUrl),
      image: big ? abs(big.getAttribute('href'), pageUrl) : undefined,
      youtube: yt,
      key: bbsKey(a.getAttribute('href') ?? ''),
    });
  });
  return { items, hasMore: hasNextPage(d, page, perPage) };
}

// ---------------- 메인 ----------------

export interface HomeNews {
  notices: { title: string; key: string }[];
  recruits: { title: string; key: string }[];
}

export function parseHomeNews(html: string): HomeNews {
  const d = doc(html);
  const pick = (code: string) =>
    Array.from(d.querySelectorAll<HTMLAnchorElement>('a[href*="bbsNew_view"]'))
      .filter((a) => {
        try {
          return atob(bbsKey(a.getAttribute('href') ?? '').replace(/\|+$/, '')).includes(`code=${code}`);
        } catch {
          return false;
        }
      })
      .map((a) => ({ title: clean(a.textContent), key: bbsKey(a.getAttribute('href') ?? '') }))
      .filter((x) => x.title);
  return { notices: pick('sub05a'), recruits: pick('sub05c') };
}
