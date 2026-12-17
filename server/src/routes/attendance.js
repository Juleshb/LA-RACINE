import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authorizePermission, PERMISSIONS } from '../config/permissions.js';
import { studentScopeWhere, classScopeWhere, resolveClassIdFilter } from '../lib/scope.js';
import { buildPresenceReport, parseIsoDate, todayIso } from '../lib/presenceReport.js';

const router = Router();
const SCHOOL_TZ = 'Africa/Kigali';

router.use(authorizePermission(PERMISSIONS.ATTENDANCE));

function calendarDate(value) {
  const text = value
    ? String(value).slice(0, 10)
    : new Intl.DateTimeFormat('en-CA', { timeZone: SCHOOL_TZ }).format(new Date());
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function shiftCalendar(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

router.get('/', async (req, res) => {
  try {
    const { date, classId } = req.query;
    const targetDate = calendarDate(date);
    if (!targetDate) return res.status(400).json({ error: 'Date is not valid' });

    const scope = await studentScopeWhere(req);
    const safeClassId = classId ? await resolveClassIdFilter(req, classId) : undefined;
    const students = await prisma.student.findMany({
      where: {
        ...scope,
        ...(safeClassId ? { classId: safeClassId } : {}),
      },
      include: {
        class: true,
        attendance: { where: { date: targetDate } },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    res.json({ date: targetDate.toISOString().split('T')[0], students });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/bulk', async (req, res) => {
  try {
    if (['PARENT', 'STUDENT'].includes(req.user.role)) {
      return res.status(403).json({ error: 'You cannot record attendance' });
    }
    const { date, records } = req.body;
    const targetDate = calendarDate(date);
    if (!targetDate) return res.status(400).json({ error: 'Date is not valid' });

    const scope = await studentScopeWhere(req);
    const studentIds = records.map((r) => r.studentId);
    const validStudents = await prisma.student.findMany({
      where: { id: { in: studentIds }, ...scope },
      select: { id: true },
    });
    const validIds = new Set(validStudents.map((s) => s.id));

    const results = await Promise.all(
      records
        .filter(({ studentId }) => validIds.has(studentId))
        .map(({ studentId, status, notes }) =>
          prisma.attendance.upsert({
            where: { studentId_date: { studentId, date: targetDate } },
            update: { status, notes },
            create: { studentId, date: targetDate, status, notes },
          })
        )
    );

    res.json({ saved: results.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/report', async (req, res) => {
  try {
    if (['PARENT', 'STUDENT'].includes(req.user.role)) {
      return res.status(403).json({ error: 'You cannot view the class attendance report' });
    }
    const targetDate = calendarDate(req.query.date);
    if (!targetDate) return res.status(400).json({ error: 'Date is not valid' });

    const classes = await prisma.class.findMany({
      where: await classScopeWhere(req),
      include: {
        teacher: { select: { name: true } },
        students: {
          where: {
            campusId: req.campusId,
            academicYearId: req.academicYearId,
            registrationStatus: 'APPROVED',
          },
          select: {
            attendance: { where: { date: targetDate }, select: { status: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const rows = classes.map((item) => {
      const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
      item.students.forEach((student) => {
        const status = student.attendance[0]?.status;
        if (counts[status] != null) counts[status] += 1;
      });
      const marked = counts.PRESENT + counts.ABSENT + counts.LATE + counts.EXCUSED;
      return {
        id: item.id,
        name: item.name,
        grade: item.grade,
        section: item.section,
        teacherName: item.teacher?.name || null,
        students: item.students.length,
        present: counts.PRESENT,
        absent: counts.ABSENT,
        late: counts.LATE,
        excused: counts.EXCUSED,
        unmarked: item.students.length - marked,
        recorded: marked > 0 && marked === item.students.length && item.students.length > 0,
        partial: marked > 0 && marked < item.students.length,
      };
    });

    res.json({
      date: targetDate.toISOString().split('T')[0],
      markedClasses: rows.filter((row) => row.recorded || row.partial).length,
      classes: rows,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const today = calendarDate();

    const scope = await studentScopeWhere(req);
    const campusStudents = await prisma.student.findMany({
      where: scope,
      select: { id: true },
    });
    const studentIds = campusStudents.map((s) => s.id);

    const [totalStudents, presentToday, absentToday, lateToday] = await Promise.all([
      Promise.resolve(studentIds.length),
      prisma.attendance.count({
        where: { date: today, status: 'PRESENT', studentId: { in: studentIds } },
      }),
      prisma.attendance.count({
        where: { date: today, status: 'ABSENT', studentId: { in: studentIds } },
      }),
      prisma.attendance.count({
        where: { date: today, status: 'LATE', studentId: { in: studentIds } },
      }),
    ]);

    const weeklyTrend = await Promise.all(
      Array.from({ length: 7 }, (_, index) => {
        const day = shiftCalendar(today, index - 6);
        return Promise.all([
          prisma.attendance.count({
            where: { date: day, status: 'PRESENT', studentId: { in: studentIds } },
          }),
          prisma.attendance.count({
            where: { date: day, status: 'ABSENT', studentId: { in: studentIds } },
          }),
          prisma.attendance.count({
            where: { date: day, status: 'LATE', studentId: { in: studentIds } },
          }),
        ]).then(([present, absent, late]) => ({
          date: day.toISOString().split('T')[0],
          label: day.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
          present,
          absent,
          late,
        }));
      }),
    );

    const markedToday = presentToday + absentToday + lateToday;
    const attendanceRate = markedToday > 0
      ? Math.round((presentToday / markedToday) * 1000) / 10
      : null;

    res.json({
      totalStudents,
      presentToday,
      absentToday,
      lateToday,
      markedToday,
      attendanceRate,
      weeklyTrend,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function staffOnly(req, res) {
  if (['PARENT', 'STUDENT'].includes(req.user.role)) {
    res.status(403).json({ error: 'You cannot view the presence report' });
    return false;
  }
  return true;
}

function canEditCalendar(req) {
  return !['PARENT', 'STUDENT', 'TEACHER'].includes(req.user.role);
}

async function loadPresence(req, { classId, month } = {}) {
  if (!req.academicYearId) {
    const error = new Error('Academic year is required');
    error.status = 400;
    throw error;
  }
  const year = await prisma.academicYear.findUnique({ where: { id: req.academicYearId } });
  if (!year) {
    const error = new Error('Academic year not found');
    error.status = 404;
    throw error;
  }
  const today = todayIso();
  const start = parseIsoDate(year.startDate.toISOString().slice(0, 10));
  const [classes, offDays, closes] = await Promise.all([
    prisma.class.findMany({
      where: await classScopeWhere(req),
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
      include: {
        students: {
          where: {
            campusId: req.campusId,
            academicYearId: req.academicYearId,
            registrationStatus: 'APPROVED',
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            postName: true,
            registrationDate: true,
            attendance: {
              where: { date: { gte: start, lte: parseIsoDate(today) } },
              select: { date: true, status: true },
            },
          },
        },
      },
    }),
    prisma.schoolOffDay.findMany({
      where: { campusId: req.campusId, academicYearId: req.academicYearId },
      orderBy: { date: 'asc' },
    }),
    prisma.attendanceMonthClose.findMany({
      where: { campusId: req.campusId, academicYearId: req.academicYearId },
    }),
  ]);
  return {
    yearName: year.name,
    ...buildPresenceReport({
      classes,
      yearStart: year.startDate,
      yearEnd: year.endDate,
      today,
      offDays,
      closes,
      classId,
      month,
    }),
  };
}

router.get('/presence', async (req, res) => {
  try {
    if (!staffOnly(req, res)) return;
    const report = await loadPresence(req, {
      classId: req.query.classId ? String(req.query.classId) : undefined,
      month: req.query.month ? String(req.query.month) : undefined,
    });
    res.json(report);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.post('/presence/off-days', async (req, res) => {
  try {
    if (!staffOnly(req, res)) return;
    if (!canEditCalendar(req)) return res.status(403).json({ error: 'You cannot change the school calendar' });
    if (!req.academicYearId) return res.status(400).json({ error: 'Academic year is required' });
    const date = parseIsoDate(req.body?.date);
    if (!date) return res.status(400).json({ error: 'Date is not valid' });
    const day = date.getUTCDay();
    if (day === 0 || day === 6) return res.status(400).json({ error: 'A weekend is already not a school day' });
    const reason = String(req.body?.reason || '').trim() || 'Jour non scolaire';
    const saved = await prisma.schoolOffDay.upsert({
      where: {
        campusId_academicYearId_date: {
          campusId: req.campusId,
          academicYearId: req.academicYearId,
          date,
        },
      },
      create: { campusId: req.campusId, academicYearId: req.academicYearId, date, reason },
      update: { reason },
    });
    res.json({ date: saved.date.toISOString().slice(0, 10), reason: saved.reason });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.delete('/presence/off-days/:date', async (req, res) => {
  try {
    if (!staffOnly(req, res)) return;
    if (!canEditCalendar(req)) return res.status(403).json({ error: 'You cannot change the school calendar' });
    const date = parseIsoDate(req.params.date);
    if (!date || !req.academicYearId) return res.status(400).json({ error: 'Date is not valid' });
    await prisma.schoolOffDay.deleteMany({
      where: { campusId: req.campusId, academicYearId: req.academicYearId, date },
    });
    res.json({ ok: true });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.put('/presence/months/:monthKey', async (req, res) => {
  try {
    if (!staffOnly(req, res)) return;
    if (!canEditCalendar(req)) return res.status(403).json({ error: 'You cannot close this month' });
    if (!req.academicYearId) return res.status(400).json({ error: 'Academic year is required' });
    const monthKey = String(req.params.monthKey || '');
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return res.status(400).json({ error: 'Month is not valid' });
    const closed = Boolean(req.body?.closed);
    const observation = String(req.body?.observation || '').trim();
    if (closed) {
      const report = await loadPresence(req);
      if (monthKey > report.currentMonthKey) {
        return res.status(400).json({ error: 'This month is not finished' });
      }
      const missing = report.summaries.some((row) => row.monthKey === monthKey && row.missingDates.length);
      if (missing) return res.status(400).json({ error: 'Some class calls are still missing' });
    }
    const saved = await prisma.attendanceMonthClose.upsert({
      where: {
        campusId_academicYearId_monthKey: {
          campusId: req.campusId,
          academicYearId: req.academicYearId,
          monthKey,
        },
      },
      create: {
        campusId: req.campusId,
        academicYearId: req.academicYearId,
        monthKey,
        observation,
        closedAt: closed ? new Date() : null,
      },
      update: {
        observation,
        closedAt: closed ? new Date() : null,
      },
    });
    res.json({
      monthKey: saved.monthKey,
      observation: saved.observation || '',
      closed: Boolean(saved.closedAt),
    });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

export default router;
