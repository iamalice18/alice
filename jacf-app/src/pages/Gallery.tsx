import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchHtml } from '../api/site';
import { boardPagePath, parseGallery } from '../api/parse';
import { BOARDS } from '../api/menu';
import type { GalleryItem } from '../api/types';
import { useAsync } from '../useAsync';
import { ErrorView, Header, Loading } from '../components/ui';

// 사이트 갤러리 게시판의 페이지당 게시물 수
const PER_PAGE: Record<string, number> = { sub07b: 9, sub07c: 9, sub09f: 9 };

export default function Gallery({ fixedCode }: { fixedCode?: string }) {
  const params = useParams();
  const code = fixedCode ?? params.code ?? 'sub07b';
  const per = PER_PAGE[code] ?? 9;
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [viewer, setViewer] = useState<GalleryItem>();
  useEffect(() => { setPage(0); setItems([]); }, [code]);

  const { data, error, loading, reload } = useAsync(async (force) => {
    const { html, url } = await fetchHtml(boardPagePath(code, page, per), force);
    return { page, ...parseGallery(html, url, page, per) };
  }, [code, page]);

  useEffect(() => {
    if (!data) return;
    setItems((prev) => (data.page === 0 ? data.items : [...prev, ...data.items]));
  }, [data]);

  return (
    <div className="page">
      <Header title={BOARDS[code]?.title ?? '갤러리'} back={!fixedCode} />
      {fixedCode && (
        <div className="chips">
          <Link className="chip on" to="/gallery">포토</Link>
          <Link className="chip" to="/gallery/sub07c">영상</Link>
          <Link className="chip" to="/gallery/sub09f">아리랑 영상자료</Link>
        </div>
      )}
      <div className="grid-2 pad">
        {items.map((it) => (
          <button key={it.key} className="photo-card" onClick={() => setViewer(it)}>
            <div className="thumb">
              {it.thumb && <img src={it.thumb} alt="" loading="lazy" />}
              {it.youtube && <span className="play">▶</span>}
            </div>
            <strong>{it.title}</strong>
            <small>{it.date}</small>
          </button>
        ))}
      </div>
      {loading && <Loading />}
      {error && <ErrorView message={error} onRetry={() => reload(true)} />}
      {!loading && data?.hasMore && (
        <button className="btn more" onClick={() => setPage((p) => p + 1)}>더보기</button>
      )}

      {viewer && (
        <div className="viewer" onClick={() => setViewer(undefined)} role="dialog">
          {viewer.youtube ? (
            <iframe
              src={`https://www.youtube.com/embed/${viewer.youtube}?playsinline=1`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              title={viewer.title}
            />
          ) : (
            <img src={viewer.image ?? viewer.thumb} alt={viewer.title} />
          )}
          <p>{viewer.title}</p>
          <button className="close" aria-label="닫기">✕</button>
        </div>
      )}
    </div>
  );
}
