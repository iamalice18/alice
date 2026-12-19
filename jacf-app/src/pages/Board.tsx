import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchHtml, openExternal } from '../api/site';
import { BOARD_PER_PAGE, boardPagePath, parseBoardList, parseBoardPost } from '../api/parse';
import { BOARDS, NEWS_TABS } from '../api/menu';
import type { BoardItem } from '../api/types';
import { useAsync } from '../useAsync';
import { ErrorView, Header, Loading } from '../components/ui';

/** 게시판 목록 (더보기로 다음 페이지를 이어 붙인다) */
function BoardList({ code }: { code: string }) {
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<BoardItem[]>([]);
  useEffect(() => { setPage(0); setItems([]); }, [code]);

  const { data, error, loading, reload } = useAsync(async (force) => {
    const { html } = await fetchHtml(boardPagePath(code, page, BOARD_PER_PAGE), force);
    return { page, ...parseBoardList(html, page) };
  }, [code, page]);

  useEffect(() => {
    if (!data) return;
    setItems((prev) => (data.page === 0 ? data.items : [...prev, ...data.items]));
  }, [data]);

  return (
    <>
      <ul className="board">
        {items.map((it) => (
          <li key={it.key} className={it.pinned ? 'pinned' : ''}>
            <Link to={`/board/${code}/${encodeURIComponent(it.key)}`}>
              <div className="meta-top">
                {it.pinned && <span className="badge badge-on">공지</span>}
                {it.category && <span className="cat">{it.category}</span>}
                {it.hasFile && <span aria-label="첨부파일">📎</span>}
              </div>
              <strong>{it.title}</strong>
              <small>{it.date}{it.views && ` · 조회 ${it.views}`}</small>
            </Link>
          </li>
        ))}
      </ul>
      {loading && <Loading />}
      {error && <ErrorView message={error} onRetry={() => reload(true)} />}
      {!loading && data?.hasMore && (
        <button className="btn more" onClick={() => setPage((p) => p + 1)}>더보기</button>
      )}
      {!loading && items.length === 0 && !error && <p className="state">게시물이 없습니다.</p>}
    </>
  );
}

/** 소식 탭: 주요 게시판을 상단 탭으로 전환 */
export function News() {
  const [code, setCode] = useState(NEWS_TABS[0]);
  return (
    <div className="page">
      <Header title="알림마당" />
      <div className="chips tabs">
        {NEWS_TABS.map((c) => (
          <button key={c} className={`chip ${c === code ? 'on' : ''}`} onClick={() => setCode(c)}>
            {BOARDS[c].title}
          </button>
        ))}
      </div>
      <BoardList code={code} />
    </div>
  );
}

export function BoardPage() {
  const { code = 'sub05a' } = useParams();
  return (
    <div className="page">
      <Header title={BOARDS[code]?.title ?? '게시판'} back />
      <BoardList code={code} />
    </div>
  );
}

export function BoardView() {
  const { code = '', key = '' } = useParams();
  const path = `bbsNew_view.php?bbs_data=${key}`;
  const { data, error, loading, reload } = useAsync(async (force) => {
    const { html, url } = await fetchHtml(path, force);
    return parseBoardPost(html, url);
  }, [key]);

  return (
    <div className="page">
      <Header
        title={BOARDS[code]?.title ?? '게시물'}
        back
        right={<button className="icon-btn" aria-label="원본 보기" onClick={() => openExternal(path)}>↗</button>}
      />
      {loading && !data && <Loading />}
      {error && <ErrorView message={error} onRetry={() => reload(true)} />}
      {data && (
        <article className="detail">
          {data.category && <span className="cat">{data.category}</span>}
          <h2>{data.title}</h2>
          <p className="byline">
            {data.author} · {data.date}{data.views && ` · 조회 ${data.views}`}
          </p>
          {data.notes.map((n) => <p key={n} className="note">{n}</p>)}
          {data.files.length > 0 && (
            <div className="files">
              {data.files.map((f) => (
                <button key={f.url} className="file" onClick={() => openExternal(f.url)}>📎 {f.name}</button>
              ))}
            </div>
          )}
          <div className="html" dangerouslySetInnerHTML={{ __html: data.bodyHtml }} />
        </article>
      )}
    </div>
  );
}
