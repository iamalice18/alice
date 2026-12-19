import { useEffect, useState } from 'react';
import { Header } from '../components/ui';
import { getTopics, pushSupported, setTopics, TOPICS, type TopicId } from '../push';

export default function PushSettings() {
  const [topics, setLocal] = useState<TopicId[]>([]);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => { getTopics().then(setLocal); }, []);

  const toggle = async (id: TopicId) => {
    const next = topics.includes(id) ? topics.filter((t) => t !== id) : [...topics, id];
    setBusy(true);
    const ok = await setTopics(next).catch(() => false);
    setBusy(false);
    setDenied(!ok);
    if (ok) setLocal(next);
  };

  return (
    <div className="page">
      <Header title="알림 설정" back />
      {!pushSupported() ? (
        <p className="state">푸시 알림은 Android·iOS 앱에서 사용할 수 있습니다.</p>
      ) : (
        <section className="settings">
          <p className="hint">받고 싶은 소식을 고르세요. 새 글이 올라오면 알림으로 알려드립니다.</p>
          {TOPICS.map((t) => (
            <label key={t.id} className="toggle-row">
              <div>
                <strong>{t.label}</strong>
                <small>{t.desc}</small>
              </div>
              <input
                type="checkbox"
                role="switch"
                checked={topics.includes(t.id)}
                disabled={busy}
                onChange={() => toggle(t.id)}
              />
            </label>
          ))}
          {denied && (
            <p className="note">
              알림 권한이 꺼져 있습니다. 휴대폰 설정 › 앱 › 정선아리랑문화재단 › 알림에서 허용해 주세요.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
