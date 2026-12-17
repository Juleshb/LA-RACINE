import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { classScopeWhere, studentScopeWhere } from '../lib/scope.js';
import { isPrimaryGrade } from '../config/grades.js';

const router = Router();
const MODES = ['train', 'interro', 'exam'];
const COTATIONS = ['none', 'periode', 'examen'];

function staff(role) {
  return !['STUDENT', 'PARENT'].includes(role);
}

function pupilName(student) {
  return [student.lastName, student.postName, student.firstName].filter(Boolean).join(' ');
}

function cleanQuestion(item) {
  const choices = Array.isArray(item?.choices)
    ? item.choices.slice(0, 4).map((choice) => String(choice || '').trim())
    : [];
  const answer = Number(item?.answer);
  if (choices.length !== 4 || choices.some((choice) => !choice)) return null;
  if (!Number.isInteger(answer) || answer < 0 || answer > 3) return null;
  const prompt = String(item?.q || '').trim();
  if (!prompt) return null;
  return {
    q: prompt,
    choices,
    answer,
    explanation: String(item?.explanation || '').trim(),
    subject: String(item?.subject || '').trim(),
    grade: String(item?.grade || '').trim(),
    lang: String(item?.lang || 'fr-FR'),
    difficulty: String(item?.difficulty || ''),
    duration: Number(item?.duration) || 15,
  };
}

function publicQuestion(question) {
  return {
    q: question.q,
    choices: question.choices,
    subject: question.subject,
    grade: question.grade,
    lang: question.lang,
    difficulty: question.difficulty,
    duration: question.duration,
  };
}

function scorePicks(questions, picks) {
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  questions.forEach((question, index) => {
    const pick = picks[index];
    if (pick === null || pick === undefined || pick === '') unanswered += 1;
    else if (Number(pick) === question.answer) correct += 1;
    else wrong += 1;
  });
  return { correct, wrong, unanswered, total: questions.length };
}

async function loadStudent(req, studentId) {
  if (!studentId) return null;
  const scope = await studentScopeWhere(req);
  return prisma.student.findFirst({
    where: { ...scope, id: String(studentId), registrationStatus: 'APPROVED' },
    select: { id: true, classId: true, firstName: true, lastName: true, postName: true },
  });
}

async function pupilForLoggedInStudent(req) {
  if (req.user.role !== 'STUDENT') return null;
  const account = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { studentId: true, firstName: true, lastName: true },
  });
  if (!account) return null;
  const include = { class: { select: { id: true, name: true, grade: true } } };
  if (account.studentId) {
    return prisma.student.findFirst({
      where: { id: account.studentId, campusId: req.campusId, registrationStatus: 'APPROVED' },
      include,
    });
  }
  const lastName = String(account.lastName || '').trim();
  if (!lastName) return null;
  const firstName = String(account.firstName || '').trim();
  const matches = await prisma.student.findMany({
    where: {
      campusId: req.campusId,
      registrationStatus: 'APPROVED',
      lastName: { equals: lastName, mode: 'insensitive' },
      ...(firstName ? { firstName: { equals: firstName, mode: 'insensitive' } } : { firstName: '' }),
    },
    include,
  });
  if (!matches.length) return null;
  return matches.find((item) => item.academicYearId === req.academicYearId && item.class) || matches.find((item) => item.class) || null;
}

router.get('/me', async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') return res.json({ locked: false, student: null });
    const student = await pupilForLoggedInStudent(req);
    if (!student?.class) return res.json({ locked: true, student: null });
    res.json({
      locked: true,
      student: {
        id: student.id,
        name: pupilName(student),
        classId: student.class.id,
        className: student.class.name,
        grade: student.class.grade,
      },
    });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.get('/classes', async (req, res) => {
  try {
    const classes = await prisma.class.findMany({
      where: await classScopeWhere(req),
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, grade: true },
    });
    res.json(classes.filter((item) => isPrimaryGrade(item.grade)));
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.get('/students', async (req, res) => {
  try {
    const classId = String(req.query.classId || '');
    if (!classId) return res.status(400).json({ error: 'Class is required' });
    const scope = await studentScopeWhere(req);
    const students = await prisma.student.findMany({
      where: { ...scope, classId, registrationStatus: 'APPROVED' },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: { id: true, firstName: true, lastName: true, postName: true, classId: true },
    });
    res.json(students.map((student) => ({
      id: student.id,
      classId: student.classId,
      name: pupilName(student),
    })));
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.get('/assignments', async (req, res) => {
  try {
    if (!req.academicYearId) return res.status(400).json({ error: 'Academic year is required' });
    const classId = String(req.query.classId || '');
    if (!classId) return res.json([]);
    const allowed = await prisma.class.findFirst({
      where: { ...(await classScopeWhere(req)), id: classId },
      select: { id: true },
    });
    if (!allowed) return res.json([]);
    const rows = await prisma.quizAssignment.findMany({
      where: { campusId: req.campusId, academicYearId: req.academicYearId, classId },
      orderBy: { createdAt: 'desc' },
      include: {
        attempts: {
          select: { studentId: true, score: true, maxScore: true, cotation: true },
        },
      },
    });
    const mine = req.user.role === 'STUDENT'
      ? (await pupilForLoggedInStudent(req))?.id
      : staff(req.user.role) ? String(req.query.studentId || '') : req.user.studentId;
    res.json(rows.map((row) => {
      const questions = Array.isArray(row.questions) ? row.questions : [];
      const attempt = mine ? row.attempts.find((item) => item.studentId === mine) : null;
      return {
        id: row.id,
        title: row.title,
        classId: row.classId,
        subject: row.subject,
        level: row.level,
        mode: row.mode,
        cotation: row.cotation,
        maxScore: row.maxScore,
        duration: row.duration,
        lang: row.lang,
        rate: row.rate,
        volume: row.volume,
        deadline: row.deadline ? row.deadline.toISOString().slice(0, 10) : null,
        message: row.message || '',
        count: questions.length,
        questions: staff(req.user.role) ? questions : questions.map(publicQuestion),
        done: attempt ? `${attempt.score}/${attempt.maxScore}` : null,
      };
    }));
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.post('/assignments', async (req, res) => {
  try {
    if (!staff(req.user.role)) return res.status(403).json({ error: 'You cannot send a quiz' });
    if (!req.academicYearId) return res.status(400).json({ error: 'Academic year is required' });
    const classId = String(req.body?.classId || '');
    const allowed = await prisma.class.findFirst({
      where: { ...(await classScopeWhere(req)), id: classId },
      select: { id: true },
    });
    if (!allowed) return res.status(403).json({ error: 'Class is not available' });
    const questions = (Array.isArray(req.body?.questions) ? req.body.questions : [])
      .map(cleanQuestion)
      .filter(Boolean);
    if (!questions.length) return res.status(400).json({ error: 'The quiz has no questions' });
    const mode = MODES.includes(req.body?.mode) ? req.body.mode : 'train';
    const cotation = mode === 'train' || !COTATIONS.includes(req.body?.cotation) ? 'none' : req.body.cotation;
    const saved = await prisma.quizAssignment.create({
      data: {
        campusId: req.campusId,
        academicYearId: req.academicYearId,
        classId,
        title: String(req.body?.title || 'Quiz').trim().slice(0, 80) || 'Quiz',
        subject: String(req.body?.subject || ''),
        level: String(req.body?.level || ''),
        mode,
        cotation,
        maxScore: [10, 20, 50, 100].includes(Number(req.body?.maxScore)) ? Number(req.body.maxScore) : 20,
        duration: Number(req.body?.duration) || 15,
        lang: String(req.body?.lang || 'auto'),
        rate: Number(req.body?.rate) || 0.9,
        volume: Number(req.body?.volume) || 1,
        deadline: req.body?.deadline ? new Date(`${String(req.body.deadline).slice(0, 10)}T00:00:00.000Z`) : null,
        message: String(req.body?.message || '').trim().slice(0, 140) || null,
        questions,
      },
    });
    res.status(201).json({ id: saved.id });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.delete('/assignments/:id', async (req, res) => {
  try {
    if (!staff(req.user.role)) return res.status(403).json({ error: 'You cannot remove this quiz' });
    await prisma.quizAssignment.deleteMany({
      where: { id: req.params.id, campusId: req.campusId, academicYearId: req.academicYearId || undefined },
    });
    res.json({ ok: true });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.post('/check', async (req, res) => {
  try {
    const assignment = await prisma.quizAssignment.findFirst({
      where: { id: String(req.body?.assignmentId || ''), campusId: req.campusId },
    });
    if (!assignment || assignment.mode !== 'train') return res.json({ reveal: false });
    const questions = Array.isArray(assignment.questions) ? assignment.questions : [];
    const question = questions[Number(req.body?.index)];
    if (!question) return res.status(404).json({ error: 'Question not found' });
    const pick = Number(req.body?.pick);
    res.json({
      reveal: true,
      correct: pick === question.answer,
      answer: question.answer,
      explanation: question.explanation || '',
    });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.post('/results', async (req, res) => {
  try {
    if (!req.academicYearId) return res.status(400).json({ error: 'Academic year is required' });
    const studentId = req.user.role === 'STUDENT'
      ? (await pupilForLoggedInStudent(req))?.id
      : (req.body?.studentId || req.user.studentId);
    const student = await loadStudent(req, studentId);
    if (!student) return res.status(400).json({ error: 'Choose a pupil' });
    let questions = [];
    let assignment = null;
    if (req.body?.assignmentId) {
      assignment = await prisma.quizAssignment.findFirst({
        where: { id: String(req.body.assignmentId), campusId: req.campusId, classId: student.classId },
      });
      if (!assignment) return res.status(404).json({ error: 'Quiz not found' });
      questions = Array.isArray(assignment.questions) ? assignment.questions : [];
      if (assignment.cotation !== 'none') {
        const earlier = await prisma.quizAttempt.findFirst({
          where: { assignmentId: assignment.id, studentId: student.id },
        });
        if (earlier) return res.status(409).json({ error: 'This graded quiz is already done' });
      }
    } else if (staff(req.user.role)) {
      questions = (Array.isArray(req.body?.questions) ? req.body.questions : []).map(cleanQuestion).filter(Boolean);
    }
    if (!questions.length) return res.status(400).json({ error: 'The quiz has no questions' });
    const picks = Array.isArray(req.body?.picks) ? req.body.picks : [];
    const marks = scorePicks(questions, picks);
    const maxScore = assignment?.maxScore || ([10, 20, 50, 100].includes(Number(req.body?.maxScore)) ? Number(req.body.maxScore) : 20);
    const score = Math.round((marks.correct / marks.total) * maxScore * 10) / 10;
    const cotation = assignment ? assignment.cotation : 'none';
    const saved = await prisma.quizAttempt.create({
      data: {
        campusId: req.campusId,
        academicYearId: req.academicYearId,
        classId: student.classId,
        studentId: student.id,
        assignmentId: assignment?.id || null,
        subject: assignment?.subject || String(req.body?.subject || ''),
        level: assignment?.level || String(req.body?.level || ''),
        mode: assignment?.mode || (MODES.includes(req.body?.mode) ? req.body.mode : 'train'),
        cotation,
        score,
        maxScore,
        total: marks.total,
        correct: marks.correct,
        wrong: marks.wrong,
        unanswered: marks.unanswered,
        seconds: Number(req.body?.seconds) || 0,
        picks,
      },
    });
    res.status(201).json({
      id: saved.id,
      score,
      maxScore,
      ...marks,
    });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

export default router;
