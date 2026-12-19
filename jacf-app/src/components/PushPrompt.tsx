import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_TOPICS, markAsked, pushSupported, setTopics, wasAsked } from '../push';

/** 첫 실행 때 홈 화면에 한 번 보여주는 알림 받기 안내 */
export default function PushPrompt() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (pushSupported()) wasAsked().then((asked) => setShow(!asked));
  }, []);
  if (!show) return null;

  const accept = async () => {
    await setTopics(DEFAULT_TOPICS).catch(() => false);
    setShow(false);
  };
  const later = async () => {
    await markAsked();
    setShow(false);
  };

  return (
    <div className="push-prompt">
      <strong>🔔 새 공연·공지 알림 받기</strong>
      <p>새 공연이 열리거나 공지가 올라오면 바로 알려드릴게요. <Link to="/settings/push">주제 고르기</Link></p>
      <div className="row">
        <button className="btn" onClick={later}>나중에</button>
        <button className="btn primary" onClick={accept}>알림 받기</button>
      </div>
    </div>
  );
}
