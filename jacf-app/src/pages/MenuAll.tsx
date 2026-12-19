import { Link } from 'react-router-dom';
import { CONTACT, MENU } from '../api/menu';
import { openExternal } from '../api/site';
import { Header } from '../components/ui';

export default function MenuAll() {
  return (
    <div className="page">
      <Header title="전체메뉴" />
      {MENU.map((g) => (
        <section key={g.title} className="menu-group">
          <h3>{g.icon} {g.title}</h3>
          <div className="menu-items">
            {g.items.map((it) =>
              it.route ? (
                <Link key={it.label} to={it.route}>{it.label}</Link>
              ) : (
                <button key={it.label} onClick={() => openExternal(it.path!)}>{it.label} <small>↗</small></button>
              ),
            )}
          </div>
        </section>
      ))}
      <footer className="footer">
        <strong>{CONTACT.name}</strong>
        <p>{CONTACT.address}</p>
        <p>TEL <a href={`tel:${CONTACT.tel}`}>{CONTACT.tel}</a></p>
      </footer>
    </div>
  );
}
