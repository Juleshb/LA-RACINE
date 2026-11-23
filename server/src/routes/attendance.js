import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { studentScopeWhere, classScopeWhere, resolveClassIdFilter } from '../lib/scope.js';
import { authorizePermission, PERMISSIONS } from '../config/permissions.js';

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

export default router;
