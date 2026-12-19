import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export function Header({ title, back, right }: { title: ReactNode; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="header">
      {back ? (
        <button className="icon-btn" aria-label="뒤로" onClick={() => nav(-1)}>‹</button>
      ) : (
        <span className="icon-btn" />
      )}
      <h1>{title}</h1>
      <span className="icon-btn">{right}</span>
    </header>
  );
}

export function Loading() {
  return (
    <div className="state">
      <div className="spinner" />
    </div>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state">
      <p>정보를 불러오지 못했습니다.</p>
      <small>{message}</small>
      <button className="btn" onClick={onRetry}>다시 시도</button>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (!status) return null;
  const closed = status.includes('마감');
  return <span className={`badge ${closed ? 'badge-off' : 'badge-on'}`}>{status}</span>;
}
