import { Link } from 'react-router-dom';
import { fetchHtml, openExternal, ORIGIN } from '../api/site';
import { parseHomeNews, parsePerformances } from '../api/parse';
import { CONTACT, SNS } from '../api/menu';
import { useAsync } from '../useAsync';
import { ErrorView, Loading, StatusBadge } from '../components/ui';
import PushPrompt from '../components/PushPrompt';

const QUICK = [
  { label: '공연예매', icon: '🎫', route: '/shows' },
  { label: '예매확인', icon: '✅', path: 'pageview.php?url=sub01d&keyvalue=sub01' },
  { label: '대관신청', icon: '🏛️', path: 'pageview.php?url=sub04d&keyvalue=sub04' },
  { label: '오시는길', icon: '📍', path: 'pageview.php?url=sub08e&keyvalue=sub08' },
];

const SPACES = [
  { label: '아리랑센터', img: 'img/main/4banner_t01_center.png', path: 'pageview.php?url=sub04b&keyvalue=sub04' },
  { label: '아리랑박물관', img: 'img/main/4banner_t02_museum.png', path: 'pageview.php?url=sub04c&keyvalue=sub04' },
  { label: '아리샘터', img: 'img/main/4banner_t03_arisaemteo.png', path: 'pageview.php?url=sub04d&keyvalue=sub04' },
  { label: '대관안내', img: 'img/main/4banner_t04_information.png', path: 'pageview.php?url=sub04a&keyvalue=sub04' },
];

export default function Home() {
  const { data, error, loading, reload } = useAsync(async (force) => {
    const { html, url } = await fetchHtml('index.php', force);
    return { shows: parsePerformances(html, url), news: parseHomeNews(html) };
  }, []);

  return (
    <div className="page">
      <header className="home-header">
        <img src={`${ORIGIN}/data/designImages/BANNER_1680746331logo.png`} alt="정선아리랑문화재단" className="logo" />
        <a className="tel" href={`tel:${CONTACT.tel}`} aria-label="전화하기">☎</a>
      </header>

      <nav className="quick">
        {QUICK.map((q) =>
          q.route ? (
            <Link key={q.label} to={q.route} className="quick-item">
              <span>{q.icon}</span>{q.label}
            </Link>
          ) : (
            <button key={q.label} className="quick-item" onClick={() => openExternal(q.path!)}>
              <span>{q.icon}</span>{q.label}
            </button>
          ),
        )}
      </nav>

      <PushPrompt />

      {loading && !data && <Loading />}
      {error && <ErrorView message={error} onRetry={() => reload(true)} />}

      {data && (
        <>
          <section>
            <div className="sec-head">
              <h2>공연 · 전시</h2>
              <Link to="/shows">전체보기 ›</Link>
            </div>
            <div className="h-scroll">
              {data.shows.map((s) => (
                <Link key={s.idx} to={`/shows/${s.idx}`} className="poster-card">
                  <img src={s.poster} alt="" loading="lazy" />
                  <StatusBadge status={s.status} />
                  <strong>{s.title}</strong>
                  <small>{s.period}</small>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <div className="sec-head">
              <h2>공지사항</h2>
              <Link to="/board/sub05a">더보기 ›</Link>
            </div>
            <ul className="list">
              {data.news.notices.map((n) => (
                <li key={n.key}>
                  <Link to={`/board/sub05a/${encodeURIComponent(n.key)}`}>{n.title}</Link>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="sec-head">
              <h2>채용공고</h2>
              <Link to="/board/sub05c">더보기 ›</Link>
            </div>
            <ul className="list">
              {data.news.recruits.map((n) => (
                <li key={n.key}>
                  <Link to={`/board/sub05c/${encodeURIComponent(n.key)}`}>{n.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section>
        <div className="sec-head"><h2>공간 안내</h2></div>
        <div className="grid-2">
          {SPACES.map((s) => (
            <button key={s.label} className="space-card" onClick={() => openExternal(s.path)}>
              <img src={`${ORIGIN}/jacf/${s.img}`} alt="" loading="lazy" />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="sns">
        {SNS.map((s) => (
          <button key={s.label} className="chip" onClick={() => openExternal(s.url)}>{s.label}</button>
        ))}
      </section>

      <footer className="footer">
        <strong>{CONTACT.name}</strong>
        <p>{CONTACT.address}</p>
        <p>
          TEL <a href={`tel:${CONTACT.tel}`}>{CONTACT.tel}</a> · FAX {CONTACT.fax}
        </p>
      </footer>
    </div>
  );
}
