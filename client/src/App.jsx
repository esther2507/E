import { useState } from 'react';
import Login from './Login';
import WordToImage from './WordToImage';
import LettersBoard from './LettersBoard';
import CombosBoard from './CombosBoard';
import NonwordsBoard from './NonwordsBoard';
import SessionHistory from './SessionHistory';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [stage, setStage] = useState('word');
  const [completionError, setCompletionError] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || ''

  function handleLogout() {
    localStorage.removeItem('accessToken');
    setStage('word');
    setCompletionError('');
    setIsCompleting(false);
    setUser(null);
  }

  function handleLoginSuccess(nextUser) {
    setStage('word');
    setCompletionError('');
    setIsCompleting(false);
    setUser(nextUser);
  }

  async function handleCompleteExam() {
    setCompletionError('');
    setIsCompleting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/SessionRoutes/Sessions/${user.sessionId}/complete`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`
          }
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'לא ניתן לסיים את המבחן');
      }

      setUser({
        ...user,
        view: 'current-result',
        report: data.report,
        gradingError: data.gradingError
      });
    } catch (error) {
      setCompletionError(
        error instanceof Error ? error.message : 'לא ניתן לסיים את המבחן'
      );
    } finally {
      setIsCompleting(false);
    }
  }

  if (!user) {
    return <Login onSuccess={handleLoginSuccess} />;
  }

  if (!['teacher', 'admin'].includes(user.role)) {
    return (
      <main dir="rtl">
        <p>המערכת מיועדת למורות בלבד.</p>
        <button className="button-end" onClick={handleLogout}>
          חזרה לכניסה
        </button>
      </main>
    );
  }

  if (user.role === 'admin' || ['results', 'current-result'].includes(user.view)) {
    return <SessionHistory user={user} onBack={handleLogout} />;
  }

  return (
    <>
      {isCompleting && <p role="status">בודק/ת את התשובות ומכין/ה משוב. התהליך עשוי להימשך כמה שניות...</p>}
      {completionError && <p role="alert">{completionError}</p>}
      {stage == 'word' && (
        <WordToImage studentName={user.studentName}
          sessionId={user.sessionId}
          onComplate={() => setStage('letters')} />
      )}
      {stage === 'letters' && (
        <LettersBoard sessionId={user.sessionId} onComplete={() => setStage('combos')} />
      )}
      {stage == 'combos' && (
        <CombosBoard sessionId={user.sessionId} onComplete={() => setStage('nonwords')} />
      )}
      {stage === 'nonwords' && (
        <NonwordsBoard sessionId={user.sessionId} onComplete={handleCompleteExam} isCompleting={isCompleting} />
      )}
    </>
  );
}

export default App;