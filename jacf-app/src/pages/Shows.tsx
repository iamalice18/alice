import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchHtml, openExternal } from '../api/site';
import { parsePerformanceDetail, parsePerformances } from '../api/parse';
import { useAsync } from '../useAsync';
import { ErrorView, Header, Loading, StatusBadge } from '../components/ui';

export function ShowList() {
  const [genre, setGenre] = useState('전체');
  const { data, error, loading, reload } = useAsync(async (force) => {
    const { html, url } = await fetchHtml('pageview.php?url=sub01a&keyvalue=sub01', force);
    return parsePerformances(html, url);
  }, []);
  const genres = ['전체', ...new Set((data ?? []).map((s) => s.genre).filter(Boolean))];
  const shows = (data ?? []).filter((s) => genre === '전체' || s.genre === genre);

  return (
    <div className="page">
      <Header title="공연안내" />
      <div className="chips">
        {genres.map((g) => (
          <button key={g} className={`chip ${g === genre ? 'on' : ''}`} onClick={() => setGenre(g)}>{g}</button>
        ))}
      </div>
      {loading && !data && <Loading />}
      {error && <ErrorView message={error} onRetry={() => reload(true)} />}
      <div className="grid-2 pad">
        {shows.map((s) => (
          <Link key={s.idx} to={`/shows/${s.idx}`} className="poster-card">
            <img src={s.poster} alt="" loading="lazy" />
            <StatusBadge status={s.status} />
            <span className="genre">{s.genre}</span>
            <strong>{s.title}</strong>
            <small>{s.period}</small>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ShowDetail() {
  const { idx = '' } = useParams();
  const path = `pageview.php?url=sub01a_view&keyvalue=sub01&idx=${idx}`;
  const { data, error, loading, reload } = useAsync(async (force) => {
    const { html, url } = await fetchHtml(path, force);
    return parsePerformanceDetail(html, url, idx);
  }, [idx]);

  return (
    <div className="page">
      <Header title="공연 상세" back />
      {loading && !data && <Loading />}
      {error && <ErrorView message={error} onRetry={() => reload(true)} />}
      {data && (
        <article className="detail">
          {data.poster && <img className="detail-poster" src={data.poster} alt="" />}
          <h2>{data.title}</h2>
          <dl className="info">
            {data.info.map((i) => (
              <div key={i.label}>
                <dt>{i.label}</dt>
                <dd>{i.label === '문의전화' ? <a href={`tel:${i.value}`}>{i.value}</a> : i.value}</dd>
              </div>
            ))}
          </dl>
          {data.files.length > 0 && (
            <div className="files">
              {data.files.map((f) => (
                <button key={f.url} className="file" onClick={() => openExternal(f.url)}>📎 {f.name}</button>
              ))}
            </div>
          )}
          <div className="html" dangerouslySetInnerHTML={{ __html: data.bodyHtml }} />
          <div className="sticky-cta">
            <button className="btn primary" onClick={() => openExternal(path)}>예매하기</button>
          </div>
        </article>
      )}
    </div>
  );
}
