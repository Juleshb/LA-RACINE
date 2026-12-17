import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/LanguageContext';
import { isSpeechSupported, stopSpeaking } from '../../lib/speech';
import { SUBJECTS_LIST, LEVELS, buildQuiz, spokenText } from '../../data/primaryQuizBank';

const SUBJECTS = ['Mixte', ...SUBJECTS_LIST];
const COUNTS = [5, 10, 15, 20, 25, 30, 40, 50];
const DURS = [
  ['question', 0],
  ['10', 10],
  ['15', 15],
  ['20', 20],
  ['30', 30],
  ['60', 60],
  ['off', -1],
];
const LEVEL_UI = [
  ['Facile', 'A', 'g1'],
  ['Moyen', 'B', 'g2'],
  ['Difficile', 'C', 'g3'],
  ['Défi', 'D', 'g4'],
  ['Quiz Complet', '★', 'g5'],
];
const RING = 301.6;
const MARKS = ['A', 'B', 'C', 'D'];

function speakLine(text, lang, rate, volume, onEnd) {
  if (!isSpeechSupported()) {
    onEnd?.(false);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.volume = volume;
  const prefix = lang.slice(0, 2);
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang.replace('_', '-').startsWith(prefix));
  if (voice) utterance.voice = voice;
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    onEnd?.(true);
  };
  utterance.onend = end;
  utterance.onerror = end;
  window.setTimeout(() => window.speechSynthesis.speak(utterance), 60);
  window.setTimeout(end, 30000);
}

export default function PrimaryQuiz({ campusId, canManage, onManage, onScience }) {
  const { user } = useAuth();
  const { language } = useTranslation();
  const fr = language === 'fr';
  const text = (en, french) => (fr ? french : en);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [classId, setClassId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('Quiz');
  const [subject, setSubject] = useState('Mixte');
  const [lang, setLang] = useState('auto');
  const [count, setCount] = useState(10);
  const [order, setOrder] = useState('fixed');
  const [mode, setMode] = useState('train');
  const [cotation, setCotation] = useState('none');
  const [maxScore, setMaxScore] = useState(20);
  const [rate, setRate] = useState(0.9);
  const [volume, setVolume] = useState(1);
  const [duration, setDuration] = useState(15);
  const [note, setNote] = useState('');
  const [screen, setScreen] = useState('config');
  const [list, setList] = useState([]);
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState([]);
  const [locked, setLocked] = useState(false);
  const [left, setLeft] = useState(null);
  const [waiting, setWaiting] = useState(true);
  const [status, setStatus] = useState('');
  const [feedback, setFeedback] = useState('');
  const [result, setResult] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [keyQuestions, setKeyQuestions] = useState([]);
  const [keyPicks, setKeyPicks] = useState(null);
  const [sendQuestions, setSendQuestions] = useState(null);
  const [sendLevel, setSendLevel] = useState('');
  const [sendTitle, setSendTitle] = useState('');
  const [sendDate, setSendDate] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const timerOn = useRef(false);
  const lockedRef = useRef(false);

  const isStudent = user?.role === 'STUDENT';
  const selectedClass = classes.find((item) => item.id === classId);
  const grade = selectedClass?.grade || 'P5';

  const poolCount = (level) => {
    if (!selectedClass) return 0;
    return buildQuiz({ grade, subject, level, count, order }).length;
  };
  const counts = useMemo(() => Object.fromEntries(LEVELS.map((level) => [level, poolCount(level)])), [grade, subject, count, order, selectedClass]);

  const loadAssignments = (nextClass, nextStudent) => {
    if (!nextClass) return;
    api.getQuizAssignments(nextClass, nextStudent)
      .then((rows) => setAssignments(Array.isArray(rows) ? rows : []))
      .catch(() => setAssignments([]));
  };

  useEffect(() => {
    if (isStudent) {
      api.getQuizMe()
        .then((data) => {
          const pupil = data?.student;
          if (!pupil?.classId) {
            setNote(text('This student login is not linked to a class yet.', 'Ce compte élève n’est pas encore relié à une classe.'));
            return;
          }
          setClasses([{ id: pupil.classId, name: pupil.className, grade: pupil.grade }]);
          setStudents([{ id: pupil.id, name: pupil.name, classId: pupil.classId }]);
          setClassId(pupil.classId);
          setStudentId(pupil.id);
        })
        .catch((err) => setNote(err.message));
      return undefined;
    }
    api.getQuizClasses()
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        setClasses(list);
        const preferred = list.find((item) => item.grade === 'P5') || list[0];
        if (preferred) setClassId(preferred.id);
      })
      .catch((err) => setNote(err.message));
    return undefined;
  }, [isStudent]);

  useEffect(() => {
    if (!classId || isStudent) return undefined;
    api.getQuizStudents(classId)
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        setStudents(list);
        setStudentId((current) => (list.some((item) => item.id === current) ? current : list[0]?.id || ''));
      })
      .catch((err) => setNote(err.message));
    return undefined;
  }, [classId, isStudent]);

  useEffect(() => {
    loadAssignments(classId, studentId);
  }, [classId, studentId]);

  useEffect(() => () => stopSpeaking(), []);

  const question = list[index];
  const limit = duration || question?.duration || 15;

  const begin = (levelName, sent) => {
    const questions = sent?.questions?.length
      ? sent.questions
      : buildQuiz({ grade, subject, level: levelName, count, order });
    if (!questions.length) {
      setNote(text('No question is available for this choice.', 'Aucune question disponible pour ce choix.'));
      return;
    }
    stopSpeaking();
    setAssignment(sent || null);
    setList(questions);
    setIndex(0);
    setPicks([]);
    setLocked(false);
    lockedRef.current = false;
    timerOn.current = false;
    setResult(null);
    setFeedback('');
    setScreen('quiz');
  };

  const speakQuestion = (item, startTimer) => {
    const spokenLang = (assignment?.lang || lang) === 'auto' ? (item.lang || 'fr-FR') : (assignment?.lang || lang);
    const line = `${item.q}. ${item.choices.map((choice, choiceIndex) => `${MARKS[choiceIndex]}. ${choice}.`).join(' ')}`;
    const words = spokenLang.startsWith('fr') ? spokenText(line) : line;
    setWaiting(true);
    setStatus(isSpeechSupported()
      ? text('Listen to the question…', 'Écoute la question…')
      : text('Read the question.', 'Lis la question.'));
    if (!isSpeechSupported()) {
      startTimer();
      return;
    }
    speakLine(words, spokenLang, assignment?.rate || rate, assignment?.volume || volume, () => {
      if (!lockedRef.current) startTimer();
    });
  };

  useEffect(() => {
    if (screen !== 'quiz' || !question) return undefined;
    let cancelled = false;
    lockedRef.current = false;
    timerOn.current = false;
    setLocked(false);
    setFeedback('');
    setLeft(limit < 0 ? null : limit);
    setWaiting(true);
    speakQuestion(question, () => {
      if (cancelled || timerOn.current || lockedRef.current) return;
      setWaiting(false);
      setStatus(text('Choose your answer.', 'Choisis ta réponse.'));
      if (limit < 0) return;
      const end = Date.now() + limit * 1000;
      const id = window.setInterval(() => {
        if (cancelled) return;
        const remain = Math.max(0, (end - Date.now()) / 1000);
        setLeft(remain);
        if (remain <= 0) {
          window.clearInterval(id);
          if (!lockedRef.current) finishPick(null);
        }
      }, 100);
      timerOn.current = id;
    });
    return () => {
      cancelled = true;
      if (typeof timerOn.current === 'number') window.clearInterval(timerOn.current);
      stopSpeaking();
    };
  }, [screen, index, question?.q]);

  const finishPick = async (pick) => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    if (typeof timerOn.current === 'number') window.clearInterval(timerOn.current);
    stopSpeaking();
    const nextPicks = [...picks];
    nextPicks[index] = pick;
    setPicks(nextPicks);
    const item = list[index];
    if (pick === null) {
      setFeedback(text('Time is up. This question is unanswered.', 'Temps écoulé : question non répondue.'));
    } else if ((assignment?.mode || mode) === 'train' && item.answer !== undefined) {
      const correct = pick === item.answer;
      setFeedback(`${correct ? text('Well done. ', 'Bravo. ') : text('Not quite. ', 'Pas tout à fait. ')}${item.explanation || ''}`);
    } else if ((assignment?.mode || mode) === 'train' && assignment) {
      try {
        const check = await api.checkQuizAnswer({ assignmentId: assignment.id, index, pick });
        if (check.reveal) {
          setList((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, answer: check.answer, explanation: check.explanation } : row)));
          setFeedback(`${check.correct ? text('Well done. ', 'Bravo. ') : text('Not quite. ', 'Pas tout à fait. ')}${check.explanation || ''}`);
        }
      } catch (err) {
        setFeedback(err.message);
      }
    } else if (pick !== null) {
      setFeedback(text('Answer saved.', 'Réponse enregistrée.'));
    }
    setStatus('');
    window.setTimeout(() => {
      if (index + 1 < list.length) setIndex(index + 1);
      else finish(nextPicks);
    }, (assignment?.mode || mode) === 'train' ? 2500 : 900);
  };

  const finish = async (finalPicks) => {
    const playMode = assignment?.mode || mode;
    const playMax = assignment?.maxScore || maxScore;
    const playCot = assignment ? assignment.cotation : (canManage && playMode !== 'train' ? cotation : 'none');
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    list.forEach((item, itemIndex) => {
      const pick = finalPicks[itemIndex];
      if (pick === null || pick === undefined) unanswered += 1;
      else if (item.answer !== undefined && pick === item.answer) correct += 1;
      else if (item.answer !== undefined) wrong += 1;
    });
    const known = list.every((item) => item.answer !== undefined);
    const localScore = known ? Math.round((correct / list.length) * playMax * 10) / 10 : null;
    let saved = null;
    if (studentId) {
      try {
        saved = await api.saveQuizResult({
          studentId,
          assignmentId: assignment?.id,
          subject: assignment?.subject || subject,
          level: assignment?.level || list[0]?.difficulty,
          mode: playMode,
          cotation: playCot,
          maxScore: playMax,
          seconds: 0,
          picks: finalPicks,
          questions: assignment ? undefined : list,
        });
      } catch (err) {
        setNote(err.message);
      }
    }
    const score = saved?.score ?? localScore ?? 0;
    const shownCorrect = saved?.correct ?? correct;
    setResult({
      score,
      maxScore: saved?.maxScore || playMax,
      total: list.length,
      correct: shownCorrect,
      wrong: saved?.wrong ?? wrong,
      unanswered: saved?.unanswered ?? unanswered,
      mode: playMode,
      cotation: playCot,
      gradedOnce: Boolean(assignment && playCot !== 'none'),
    });
    setScreen('result');
    loadAssignments(classId, studentId);
  };

  const openKey = (questions, answerPicks) => {
    setKeyQuestions(questions);
    setKeyPicks(answerPicks || null);
    setScreen('key');
  };

  const openSend = (questions, levelName) => {
    setSendQuestions(questions);
    setSendLevel(levelName);
    setSendTitle(title || 'Quiz');
    setSendDate('');
    setSendMessage('');
    setScreen('send');
  };

  const modeLabel = {
    train: text('Practice', 'Entraînement'),
    interro: text('Test', 'Interrogation'),
    exam: text('Exam', 'Examen'),
  };

  const levelHint = {
    Facile: text('The basic knowledge', 'Les connaissances de base'),
    Moyen: text('One step harder', 'Un cran au-dessus'),
    Difficile: text('Closer to class work', 'Plus proche des devoirs de classe'),
    Défi: text('Reasoning and a few traps', 'Raisonnement et quelques pièges'),
    'Quiz Complet': text('Every level, in order', 'Tous les niveaux, dans l’ordre'),
  };

  return (
    <section className="lq-screen">
      {screen === 'config' && (
        <>
          <div className="lq-screen-top">
            <h1>{text('Prepare your quiz', 'Prépare ton quiz')}</h1>
            <div className="lq-tools">
              <Link className="lq-ghost" to={`/campus/${campusId}`}>{text('Home', 'Accueil')}</Link>
              {canManage && <button type="button" className="lq-ghost" onClick={onManage}>{text('My quizzes', 'Mes quiz')}</button>}
              <button type="button" className="lq-ghost" onClick={onScience}>{text('Science levels', 'Niveaux sciences')}</button>
            </div>
          </div>
          {assignments.length > 0 && (
            <div className="lq-assign">
              <h2>{canManage ? text('Quizzes sent to the class', 'Quiz envoyés aux élèves') : text('Quizzes from your teachers', 'Quiz envoyés par vos enseignants')}</h2>
              {assignments.map((item) => {
                const late = item.deadline && new Date(`${item.deadline}T23:59:59`) < new Date();
                return (
                  <div key={item.id} className="lq-arow">
                    <div>
                      <b>{item.title}</b>
                      <div>{[item.subject, item.level, `${item.count} questions`, modeLabel[item.mode], item.deadline].filter(Boolean).join(' · ')}</div>
                      {item.message && <em>{item.message}</em>}
                    </div>
                    {canManage && (
                      <>
                        <button type="button" className="lq-ghost" onClick={() => openKey(item.questions)}>{text('Answers', 'Corrigé')}</button>
                        <button type="button" className="lq-ghost" onClick={() => api.deleteQuizAssignment(item.id).then(() => loadAssignments(classId, studentId))}>{text('Remove', 'Retirer')}</button>
                      </>
                    )}
                    {!canManage && item.done && item.cotation !== 'none' && <span>{text('Already done', 'Déjà fait')} : {item.done}</span>}
                    {!canManage && !(item.done && item.cotation !== 'none') && !late && (
                      <button type="button" className="lq-primary" onClick={() => begin(item.level, item)}>{text('Start', 'Commencer')}</button>
                    )}
                    {!canManage && late && <span>{text('Deadline passed', 'Délai dépassé')}</span>}
                  </div>
                );
              })}
            </div>
          )}
          <div className="lq-card">
            <div className="lq-form">
              <label>{text('Class', 'Classe')}
                <select value={classId} disabled={isStudent} onChange={(event) => setClassId(event.target.value)}>
                  {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label>{text('Pupil', 'Élève')}
                <select value={studentId} disabled={isStudent} onChange={(event) => setStudentId(event.target.value)}>
                  {students.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label>{text('Quiz title', 'Titre du quiz')}<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
              <label>{text('Subject', 'Matière')}
                <select value={subject} onChange={(event) => setSubject(event.target.value)}>
                  {SUBJECTS.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label>{text('Reading language', 'Langue de lecture')}
                <select value={lang} onChange={(event) => setLang(event.target.value)}>
                  <option value="auto">{text('Automatic', 'Automatique')}</option>
                  <option value="fr-FR">Français</option>
                  <option value="en-GB">English</option>
                  <option value="rw-RW">Kinyarwanda</option>
                </select>
              </label>
              <label>{text('Number of questions', 'Nombre de questions')}
                <select value={count} onChange={(event) => setCount(Number(event.target.value))}>
                  {COUNTS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>{text('Order', 'Ordre')}
                <select value={order} onChange={(event) => setOrder(event.target.value)}>
                  <option value="fixed">{text('Fixed', 'Fixe')}</option>
                  <option value="random">{text('Random', 'Aléatoire')}</option>
                </select>
              </label>
              <label>{text('Mode', 'Mode')}
                <select value={mode} onChange={(event) => {
                  const next = event.target.value;
                  setMode(next);
                  setCotation(next === 'train' ? 'none' : next === 'exam' ? 'examen' : 'periode');
                }}>
                  <option value="train">{modeLabel.train}</option>
                  <option value="interro">{modeLabel.interro}</option>
                  <option value="exam">{modeLabel.exam}</option>
                </select>
              </label>
              {canManage && (
                <>
                  <label>{text('Points', 'Cotation des points')}
                    <select value={cotation} disabled={mode === 'train'} onChange={(event) => setCotation(event.target.value)}>
                      <option value="none">{text('Not graded', 'Non coté')}</option>
                      <option value="periode">{text('Count for the period', 'Compter pour la période')}</option>
                      <option value="examen">{text('Count for the exam', 'Compter pour l’examen')}</option>
                    </select>
                  </label>
                  <label>{text('Mark out of', 'Cote sur')}
                    <select value={maxScore} onChange={(event) => setMaxScore(Number(event.target.value))}>
                      {[10, 20, 50, 100].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>
                </>
              )}
              <label>{text('Reading speed', 'Vitesse de lecture')}<input type="range" min="0.6" max="1.4" step="0.1" value={rate} onChange={(event) => setRate(Number(event.target.value))} /></label>
              <label>{text('Volume', 'Volume')}<input type="range" min="0" max="1" step="0.1" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label>
            </div>
            <p className="lq-note">{text(
              'The seven subjects can be played from P1 to P6. Questions come from the school bank and should be checked by teachers before an official mark.',
              'Les sept matières sont jouables de P1 à P6. La banque doit être validée par les enseignants avant une cote officielle.',
            )}</p>
            {note && <p className="lq-note">{note}</p>}
          </div>
          <div className="lq-tpanel">
            <div className="lq-tlabel">{text('Time for each question', 'Temps pour chaque question')}</div>
            <div className="lq-pills">
              {DURS.map(([label, value]) => (
                <button key={label} type="button" className={`lq-pill ${duration === value ? 'is-on' : ''}`} onClick={() => setDuration(value)}>
                  {label === 'question' ? text('From the question', 'Selon la question') : label === 'off' ? text('No timer', 'Sans minuteur') : label === '60' ? text('1 minute', '1 minute') : `${label} s`}
                </button>
              ))}
            </div>
            <p>{text('Choosing an answer moves on. When time ends, the next question starts.', 'Choisir une réponse fait passer à la suite. Si le temps finit, la question suivante commence.')}</p>
          </div>
          <div className="lq-levels">
            {LEVEL_UI.map(([name, icon, tone]) => {
              const available = counts[name] || 0;
              return (
                <button key={name} type="button" className={`lq-lvl is-${tone} ${available ? '' : 'is-off'}`} onClick={() => available && begin(name)}>
                  <span className="lq-lic">{icon}</span>
                  <span className="lq-ltx">
                    <b>{name}</b>
                    <span>{levelHint[name]}</span>
                    <small>{available} {text('questions', 'questions')}</small>
                  </span>
                  {canManage && available > 0 && (
                    <span className="lq-kact">
                      <span className="lq-kbtn" onClick={(event) => { event.stopPropagation(); openKey(buildQuiz({ grade, subject, level: name, count, order })); }}>{text('Answers', 'Corrigé')}</span>
                      <span className="lq-kbtn" onClick={(event) => { event.stopPropagation(); openSend(buildQuiz({ grade, subject, level: name, count, order }), name); }}>{text('Send', 'Envoyer')}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {screen === 'quiz' && question && (
        <>
          <div className="lq-top">
            <span className="lq-qnum">QUESTION {String(index + 1).padStart(2, '0')}/{String(list.length).padStart(2, '0')}</span>
            <button type="button" className="lq-ghost" disabled={locked} onClick={() => speakQuestion(question, () => {})}>{text('Listen again', 'Réécouter')}</button>
          </div>
          <div className="lq-bar"><i style={{ width: `${(index / list.length) * 100}%` }} /></div>
          <div className="lq-stage">
            <div className="lq-question">{question.q}</div>
            <div className={`lq-timer ${waiting ? 'is-wait' : ''} ${!waiting && left !== null && left <= 5 ? 'is-low' : ''}`}>
              <svg width="110" height="110" viewBox="0 0 110 110">
                <circle className="lq-ring-bg" cx="55" cy="55" r="48" />
                <circle className="lq-ring" cx="55" cy="55" r="48" strokeDasharray={RING} strokeDashoffset={RING * (1 - (waiting || left === null || !limit ? 1 : left / limit))} />
              </svg>
              <b>{limit < 0 ? '∞' : waiting ? limit : Math.ceil(left || 0)}</b>
            </div>
          </div>
          <p className="lq-lead">{status}</p>
          <div className="lq-choices">
            {question.choices.map((choice, choiceIndex) => {
              const picked = picks[index] === choiceIndex;
              const show = locked && (assignment?.mode || mode) === 'train' && question.answer !== undefined;
              const state = show && choiceIndex === question.answer ? 'is-ok' : show && picked ? 'is-bad' : '';
              return (
                <button key={choice} type="button" className={`lq-choice ${state} ${picked ? 'is-picked' : ''}`} disabled={locked} onClick={() => finishPick(choiceIndex)}>
                  <span className="lq-letter">{MARKS[choiceIndex]}</span>
                  <span>{choice}</span>
                </button>
              );
            })}
          </div>
          {feedback && <p className="lq-lead">{feedback}</p>}
        </>
      )}

      {screen === 'result' && result && (
        <>
          <h1>{text('Result', 'Résultat')}</h1>
          <div className="lq-card">
            <p className="lq-who">{students.find((item) => item.id === studentId)?.name} — {selectedClass?.name} — {assignment?.title || title}</p>
            <p className="lq-scoreline">
              {result.cotation === 'none'
                ? `${modeLabel[result.mode]} : ${text('not graded', 'quiz non coté')}.`
                : `${text('Mark', 'Cote')} : ${result.score}/${result.maxScore}`}
            </p>
            <p className="lq-pct">{Math.round((result.correct / result.total) * 100)} %</p>
            <div className="lq-stats">
              <div className="lq-stat"><b>{result.total}</b><span>{text('Questions', 'Questions')}</span></div>
              <div className="lq-stat"><b>{result.correct}</b><span>{text('Correct', 'Bonnes réponses')}</span></div>
              <div className="lq-stat"><b>{result.wrong}</b><span>{text('Wrong', 'Mauvaises réponses')}</span></div>
              <div className="lq-stat"><b>{result.unanswered}</b><span>{text('Unanswered', 'Sans réponse')}</span></div>
            </div>
            <div className="lq-actions">
              {!result.gradedOnce && <button type="button" className="lq-primary" onClick={() => begin(assignment?.level || 'Facile', assignment)}>{text('Play again', 'Recommencer')}</button>}
              {canManage && <button type="button" className="lq-primary lq-primary-ghost" onClick={() => openKey(list, picks)}>{text('See the answers', 'Voir le corrigé')}</button>}
              <button type="button" className="lq-primary lq-primary-ghost" onClick={() => setScreen('config')}>{text('Back to the quizzes', 'Retour aux quiz')}</button>
            </div>
          </div>
        </>
      )}

      {screen === 'key' && (
        <>
          <h1>{text('Answer key', 'Corrigé')}</h1>
          <div className="lq-card">
            {keyQuestions.map((item, itemIndex) => (
              <div key={`${item.q}-${itemIndex}`} className="lq-key">
                <b>{itemIndex + 1}. {item.q}</b>
                <small> {item.subject} · {item.grade} · {item.difficulty}</small>
                {item.choices.map((choice, choiceIndex) => (
                  <p key={choice} className={choiceIndex === item.answer ? 'is-good' : keyPicks && keyPicks[itemIndex] === choiceIndex ? 'is-bad' : ''}>
                    {MARKS[choiceIndex]}. {choice}
                    {choiceIndex === item.answer ? ` — ${text('correct answer', 'bonne réponse')}` : ''}
                    {keyPicks && keyPicks[itemIndex] === choiceIndex ? ` — ${text('pupil', 'élève')}` : ''}
                  </p>
                ))}
                {item.explanation && <em>{item.explanation}</em>}
              </div>
            ))}
            <div className="lq-actions">
              {canManage && !keyPicks && <button type="button" className="lq-primary" onClick={() => openSend(keyQuestions, sendLevel || 'Facile')}>{text('Send to pupils', 'Envoyer aux élèves')}</button>}
              <button type="button" className="lq-primary lq-primary-ghost" onClick={() => window.print()}>{text('Print', 'Imprimer')}</button>
              <button type="button" className="lq-primary lq-primary-ghost" onClick={() => setScreen('config')}>{text('Back', 'Retour')}</button>
            </div>
          </div>
        </>
      )}

      {screen === 'send' && (
        <>
          <h1>{text('Send to pupils', 'Envoyer aux élèves')}</h1>
          <div className="lq-card">
            <p className="lq-who">{sendQuestions?.length} questions · {subject} · {sendLevel} · {selectedClass?.name}</p>
            <div className="lq-form">
              <label>{text('Quiz title', 'Titre du quiz')}<input value={sendTitle} maxLength={80} onChange={(event) => setSendTitle(event.target.value)} /></label>
              <label>{text('Deadline (optional)', 'Date limite (facultatif)')}<input type="date" value={sendDate} onChange={(event) => setSendDate(event.target.value)} /></label>
              <label>{text('Message (optional)', 'Message pour les élèves')}<input value={sendMessage} maxLength={140} onChange={(event) => setSendMessage(event.target.value)} /></label>
            </div>
            <p className="lq-note">{text(
              'Pupils in this class will see the quiz at the top of this page. A graded quiz can be taken once.',
              'Les élèves de cette classe verront ce quiz en haut de la page. Un quiz coté ne peut être fait qu’une fois.',
            )}</p>
            <div className="lq-actions">
              <button type="button" className="lq-primary" onClick={() => api.saveQuizAssignment({
                classId,
                title: sendTitle,
                subject,
                level: sendLevel,
                mode,
                cotation: mode === 'train' ? 'none' : cotation,
                maxScore,
                duration,
                lang,
                rate,
                volume,
                deadline: sendDate || null,
                message: sendMessage,
                questions: sendQuestions,
              }).then(() => {
                setScreen('config');
                setNote(text('Quiz sent.', 'Quiz envoyé.'));
                loadAssignments(classId, studentId);
              }).catch((err) => setNote(err.message))}>{text('Send to pupils', 'Envoyer aux élèves')}</button>
              <button type="button" className="lq-primary lq-primary-ghost" onClick={() => setScreen('config')}>{text('Cancel', 'Annuler')}</button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
