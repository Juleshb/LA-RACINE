import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ScienceQuizDesk from '../components/quiz/ScienceQuizDesk';
import PrimaryQuiz from '../components/quiz/PrimaryQuiz';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/LanguageContext';
import {
  detectSpeechLang,
  isSpeechSupported,
  speakText,
  stopSpeaking,
  warmSpeechVoices,
} from '../lib/speech';
import {
  SCIENCE_LEVELS,
  questionsForLevel,
  quizText,
} from '../data/scienceQuiz';

const VOICE_PREF_KEY = 'laracine_quiz_voice';
let quizAudio;

function readVoicePref() {
  try {
    return localStorage.getItem(VOICE_PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

function unlockQuizAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!quizAudio) quizAudio = new Ctx();
  if (quizAudio.state === 'suspended') quizAudio.resume();
  return quizAudio;
}

function playTone(freq, duration, type = 'sine', volume = 0.16, delay = 0) {
  const ctx = unlockQuizAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playClick() {
  playTone(640, 0.07, 'triangle', 0.12);
}

function playAnswerSound(correct) {
  if (correct) {
    playTone(523, 0.12, 'sine', 0.16);
    playTone(784, 0.16, 'sine', 0.14, 0.09);
    return;
  }
  playTone(196, 0.18, 'sawtooth', 0.08);
}

function playTimeUpChime() {
  playTone(880, 0.22, 'sine', 0.18);
  playTone(659, 0.26, 'sine', 0.16, 0.16);
}

const LEVEL_META = {
  easy: { tone: 'quiz-tile-easy', mark: 'A' },
  medium: { tone: 'quiz-tile-medium', mark: 'B' },
  hard: { tone: 'quiz-tile-hard', mark: 'C' },
  impossible: { tone: 'quiz-tile-challenge', mark: 'D' },
  all: { tone: 'quiz-tile-all', mark: '★' },
};

const ANSWER_MARKS = ['A', 'B', 'C', 'D'];
const TIMER_RING = 2 * Math.PI * 48;

const TIME_CHOICES = [0, 30, 60, 120];
const CORRECT_PAUSE_MS = 2800;
const WRONG_PAUSE_MS = 3000;

function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function questionLimitSeconds(question, secondsEach) {
  const own = Number(question?.minutes);
  if (Number.isFinite(own) && own > 0) return Math.round(own * 60);
  if (secondsEach > 0) return secondsEach;
  return 0;
}

function timeChoiceLabel(seconds, t) {
  if (seconds === 0) return t('scienceQuiz.timeOff');
  if (seconds < 60) return t('scienceQuiz.timeSeconds', { count: seconds });
  if (seconds === 60) return t('scienceQuiz.timeOne');
  return t('scienceQuiz.timeMany', { count: seconds / 60 });
}

function scoreTone(score, total) {
  const ratio = total ? score / total : 0;
  if (ratio >= 0.9) return 'great';
  if (ratio >= 0.7) return 'good';
  if (ratio >= 0.5) return 'ok';
  return 'keep';
}

export default function ScienceQuiz() {
  const { campusId } = useParams();
  const { user } = useAuth();
  const { t, language } = useTranslation();
  const canManage = Boolean(user && !['STUDENT', 'PARENT'].includes(user.role));
  const [managing, setManaging] = useState(false);
  const [scienceHome, setScienceHome] = useState(false);
  const [schoolQuizzes, setSchoolQuizzes] = useState([]);
  const [customQuiz, setCustomQuiz] = useState(null);
  const [playError, setPlayError] = useState('');
  const [level, setLevel] = useState(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [secondsEach, setSecondsEach] = useState(30);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [voiceOn, setVoiceOn] = useState(readVoicePref);
  const nextRef = useRef(() => {});
  const advanceRef = useRef(null);
  const answeredRef = useRef(false);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;
  const speechReady = isSpeechSupported();

  const questions = useMemo(() => {
    if (customQuiz) return customQuiz.questions;
    return level ? questionsForLevel(level) : [];
  }, [level, customQuiz]);

  const loadSchoolQuizzes = () => {
    api.getScienceQuizzes()
      .then((rows) => setSchoolQuizzes(Array.isArray(rows) ? rows : []))
      .catch(() => setSchoolQuizzes([]));
  };

  useEffect(() => { loadSchoolQuizzes(); }, []);
  const question = questions[index];
  const revealed = picked !== null;
  const progress = questions.length ? Math.round(((index + (revealed ? 1 : 0)) / questions.length) * 100) : 0;
  const correctPick = revealed && picked === question?.answer;

  const clearAdvance = () => {
    if (advanceRef.current) {
      clearTimeout(advanceRef.current);
      advanceRef.current = null;
    }
  };

  const resetRound = () => {
    clearAdvance();
    answeredRef.current = false;
    setIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  const leaveToMenu = () => {
    playClick();
    stopSpeaking();
    clearAdvance();
    setCustomQuiz(null);
    setLevel(null);
  };

  const start = (nextLevel) => {
    playClick();
    unlockQuizAudio();
    warmSpeechVoices();
    setCustomQuiz(null);
    setLevel(nextLevel);
    resetRound();
  };

  const startCustom = async (quiz) => {
    playClick();
    unlockQuizAudio();
    warmSpeechVoices();
    try {
      const detail = await api.getScienceQuiz(quiz.id);
      const mapped = (detail.questions || []).map((question) => ({
        id: question.id,
        level: detail.level || 'easy',
        prompt: question.prompt,
        options: Array.isArray(question.options) ? question.options : [],
        answer: question.answer,
        note: question.note || '',
      }));
      setCustomQuiz({ title: detail.title, questions: mapped });
      setLevel(detail.level || 'easy');
      resetRound();
    } catch (err) {
      setPlayError(err.message);
    }
  };

  const playAgain = () => {
    playClick();
    unlockQuizAudio();
    resetRound();
  };

  const toggleVoice = () => {
    playClick();
    setVoiceOn((on) => {
      const next = !on;
      try {
        localStorage.setItem(VOICE_PREF_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      if (!next) stopSpeaking();
      return next;
    });
  };

  const replayQuestion = () => {
    if (!question || revealed || !voiceOn) return;
    const prompt = quizText(question.prompt, language);
    const choices = question.options
      .map((option, optionIndex) => `${ANSWER_MARKS[optionIndex]}. ${quizText(option, language)}`)
      .join('. ');
    speakLine(`${prompt}. ${choices}`);
  };

  const speakLine = (text) => {
    if (!voiceOnRef.current || !speechReady || !text) return;
    const line = String(text).replace(/[.!?…]/g, ',').replace(/\s+/g, ' ').trim();
    stopSpeaking();
    window.setTimeout(() => {
      if (!voiceOnRef.current) return;
      speakText(line, { lang: detectSpeechLang(line, language) }).catch(() => {});
    }, 120);
  };

  const choose = (optionIndex) => {
    if (revealed || !question) return;
    const correct = optionIndex === question.answer;
    answeredRef.current = true;
    playAnswerSound(correct);
    setPicked(optionIndex);
    if (correct) setScore((value) => value + 1);
    clearAdvance();
    advanceRef.current = setTimeout(() => {
      advanceRef.current = null;
      nextRef.current();
    }, correct ? CORRECT_PAUSE_MS : WRONG_PAUSE_MS);
  };

  const next = () => {
    clearAdvance();
    answeredRef.current = false;
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((value) => value + 1);
    setPicked(null);
  };
  nextRef.current = next;

  const limitSeconds = questionLimitSeconds(question, secondsEach);

  useEffect(() => {
    if (!level || finished || !question || !limitSeconds) {
      setSecondsLeft(null);
      return undefined;
    }
    let movedOn = false;
    const started = Date.now();
    const tick = () => {
      const left = Math.max(0, limitSeconds - Math.floor((Date.now() - started) / 1000));
      setSecondsLeft(left);
      if (left <= 0 && !movedOn) {
        movedOn = true;
        if (answeredRef.current) return;
        clearAdvance();
        playTimeUpChime();
        nextRef.current();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [question?.id, finished, level, limitSeconds]);

  useEffect(() => {
    warmSpeechVoices();
    return () => {
      clearAdvance();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!level || finished || !question || !voiceOn) return undefined;
    const prompt = quizText(question.prompt, language);
    const choices = question.options
      .map((option, optionIndex) => `${ANSWER_MARKS[optionIndex]}. ${quizText(option, language)}`)
      .join('. ');
    speakLine(`${prompt}. ${choices}`);
    return undefined;
  }, [question?.id, level, finished, voiceOn, language]);

  useEffect(() => {
    if (!revealed || !question || !voiceOn) return undefined;
    const answer = quizText(question.options[question.answer], language);
    const note = question.note ? quizText(question.note, language) : '';
    const line = correctPick
      ? t('scienceQuiz.congrats')
      : `${t('scienceQuiz.theAnswer', { answer })}. ${note}`.trim();
    speakLine(line);
    return undefined;
  }, [revealed, question?.id, voiceOn, language]);

  useEffect(() => {
    if (!level || finished) stopSpeaking();
  }, [level, finished]);

  const ringOffset = limitSeconds && secondsLeft !== null
    ? TIMER_RING * (1 - secondsLeft / limitSeconds)
    : 0;
  const percent = questions.length ? Math.round((score / questions.length) * 100) : 0;

  return (
    <div className="lq-page">
      <header className="lq-head">
        <div className="lq-brand">
          <img className="lq-logo" src="/logo.png" alt="" />
          <span>LA RACINE QUIZ</span>
        </div>
        <span className="lq-tag">DISCIPLINE • INTELLIGENCE • INNOVATION</span>
      </header>

      {managing && canManage && (
        <ScienceQuizDesk
          onClose={() => setManaging(false)}
          onChanged={loadSchoolQuizzes}
        />
      )}

      {!level && !managing && !scienceHome && (
        <PrimaryQuiz
          campusId={campusId}
          canManage={canManage}
          onManage={() => setManaging(true)}
          onScience={() => setScienceHome(true)}
        />
      )}

      {!level && !managing && scienceHome && (
        <section className="lq-screen">
          <div className="lq-screen-top">
            <h1>{t('scienceQuiz.title')}</h1>
            <div className="lq-tools">
              <button type="button" className="lq-ghost" onClick={() => setScienceHome(false)}>{t('ui.back')}</button>
              <Link className="lq-ghost" to={`/campus/${campusId}`}>{t('common.backHome')}</Link>
              {canManage && (
                <button type="button" className="lq-ghost" onClick={() => { playClick(); setManaging(true); }}>
                  {t('scienceQuiz.manageQuizzes')}
                </button>
              )}
            </div>
          </div>
          <p className="lq-lead">{t('scienceQuiz.subtitle')}</p>
          {playError && <p className="quiz-manage-note is-bad">{playError}</p>}
          <div className="lq-tpanel">
            <div className="lq-tlabel">{t('scienceQuiz.timeEach')}</div>
            <div className="lq-pills">
              {TIME_CHOICES.map((seconds) => (
                <button
                  key={seconds}
                  type="button"
                  className={`lq-pill ${secondsEach === seconds ? 'is-on' : ''}`}
                  onClick={() => { playClick(); setSecondsEach(seconds); }}
                >
                  {timeChoiceLabel(seconds, t)}
                </button>
              ))}
            </div>
            <p>{t('scienceQuiz.timeHint')}</p>
          </div>
          <div className="lq-levels">
            {SCIENCE_LEVELS.map((key) => (
              <button key={key} type="button" onClick={() => start(key)} className={`lq-lvl ${key === 'hard' || key === 'impossible' ? 'is-navy' : ''}`}>
                <span className="lq-lic">{LEVEL_META[key].mark}</span>
                <span className="lq-ltx">
                  <b>{t(`scienceQuiz.levels.${key}`)}</b>
                  <span>{t(`scienceQuiz.hints.${key}`)}</span>
                  <small>{t('scienceQuiz.questionCount', { count: questionsForLevel(key).length })}</small>
                </span>
              </button>
            ))}
            <button type="button" onClick={() => start('all')} className="lq-lvl is-wide">
              <span className="lq-lic">{LEVEL_META.all.mark}</span>
              <span className="lq-ltx">
                <b>{t('scienceQuiz.levels.all')}</b>
                <span>{t('scienceQuiz.hints.all')}</span>
                <small>{t('scienceQuiz.questionCount', { count: questionsForLevel('all').length })}</small>
              </span>
            </button>
          </div>
          {schoolQuizzes.some((quiz) => canManage || (quiz.isPublished && quiz.questionCount > 0)) && (
            <div className="lq-school">
              <div className="lq-tlabel">{t('scienceQuiz.schoolQuizzes')}</div>
              <div className="lq-levels">
                {schoolQuizzes.filter((quiz) => canManage || (quiz.isPublished && quiz.questionCount > 0)).map((quiz) => (
                  <button
                    key={quiz.id}
                    type="button"
                    className="lq-lvl"
                    onClick={() => {
                      if (quiz.questionCount > 0) startCustom(quiz);
                    }}
                  >
                    <span className="lq-lic">{LEVEL_META[quiz.level]?.mark || 'A'}</span>
                    <span className="lq-ltx">
                      <b>{quiz.title}</b>
                      <span>{quiz.description || t(`scienceQuiz.hints.${quiz.level}`)}</span>
                      <small>
                        {!quiz.isPublished && `${t('scienceQuiz.draft')} · `}
                        {t('scienceQuiz.questionCount', { count: quiz.questionCount })}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {level && finished && (
        <section className="lq-screen">
          <h1>{t('scienceQuiz.seeScore')}</h1>
          <div className="lq-card">
            <p className="lq-who">{customQuiz?.title || t(`scienceQuiz.levels.${level}`)}</p>
            <p className="lq-pct">{percent}%</p>
            <p className="lq-scoreline">{t('scienceQuiz.scoreTitle', { score, total: questions.length })}</p>
            <div className="lq-stats">
              <div className="lq-stat"><b>{score}</b><span>{t('scienceQuiz.correct')}</span></div>
              <div className="lq-stat"><b>{Math.max(questions.length - score, 0)}</b><span>{t('scienceQuiz.notQuite')}</span></div>
              <div className="lq-stat"><b>{questions.length}</b><span>{t('scienceQuiz.question')}</span></div>
            </div>
            <p className="lq-note">{t(`scienceQuiz.results.${scoreTone(score, questions.length)}`)}</p>
            <div className="lq-actions">
              <button type="button" className="lq-primary" onClick={playAgain}>{t('scienceQuiz.playAgain')}</button>
              <button type="button" className="lq-primary lq-primary-ghost" onClick={leaveToMenu}>{t('scienceQuiz.chooseLevel')}</button>
            </div>
          </div>
        </section>
      )}

      {level && !finished && question && (
        <section key={question.id} className="lq-screen">
          <div className="lq-top">
            <span className="lq-qnum">
              {customQuiz?.title || t(`scienceQuiz.levels.${question.level}`)}
              {' · '}
              {t('scienceQuiz.progress', { current: index + 1, total: questions.length })}
            </span>
            <div className="lq-tools">
              {speechReady && (
                <button type="button" className="lq-ghost" onClick={replayQuestion} disabled={!voiceOn || revealed}>
                  {t('scienceQuiz.replay')}
                </button>
              )}
              {speechReady && (
                <button type="button" className="lq-ghost" onClick={toggleVoice} aria-pressed={voiceOn}>
                  {t('scienceQuiz.voice')}
                </button>
              )}
              <button type="button" className="lq-ghost" onClick={leaveToMenu}>{t('scienceQuiz.chooseLevel')}</button>
            </div>
          </div>
          <div className="lq-bar" aria-hidden><i style={{ width: `${progress}%` }} /></div>
          <div className="lq-stage">
            <div className="lq-question" aria-live="polite">{quizText(question.prompt, language)}</div>
            <div
              className={`lq-timer ${secondsLeft === null ? 'is-wait' : ''} ${secondsLeft !== null && secondsLeft <= 10 ? 'is-low' : ''}`}
              aria-label={secondsLeft === null ? t('scienceQuiz.timeOff') : t('scienceQuiz.timeLeft', { time: formatClock(secondsLeft) })}
            >
              <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden>
                <circle className="lq-ring-bg" cx="55" cy="55" r="48" />
                <circle className="lq-ring" cx="55" cy="55" r="48" strokeDasharray={TIMER_RING} strokeDashoffset={ringOffset} />
              </svg>
              <b>{secondsLeft === null ? '–' : secondsLeft}</b>
            </div>
          </div>
          <div className="lq-choices">
            {question.options.map((option, optionIndex) => {
              const isAnswer = optionIndex === question.answer;
              const isPick = optionIndex === picked;
              const state = !revealed ? '' : isAnswer ? 'is-ok' : isPick ? 'is-bad' : '';
              return (
                <button
                  key={optionIndex}
                  type="button"
                  disabled={revealed}
                  onClick={() => choose(optionIndex)}
                  className={`lq-choice ${state} ${revealed && isPick ? 'is-picked' : ''}`}
                >
                  <span className="lq-letter">{ANSWER_MARKS[optionIndex]}</span>
                  <span>{quizText(option, language)}</span>
                </button>
              );
            })}
          </div>
          {revealed && (
            <div className={`lq-feedback ${correctPick ? 'is-ok' : 'is-bad'}`}>
              <p>{correctPick ? t('scienceQuiz.congrats') : t('scienceQuiz.notQuite')}</p>
              {!correctPick && (
                <p>{t('scienceQuiz.theAnswer', { answer: quizText(question.options[question.answer], language) })}</p>
              )}
              {question.note && <p>{quizText(question.note, language)}</p>}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
