import { isNurseryGrade, isPrimaryGrade, isCrecheGrade } from '../config/grades.js';

const SCHOOL_TZ = 'Africa/Kigali';

export function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

export function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').slice(0, 10));
  if (!match) return null;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

export function todayIso() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SCHOOL_TZ }).format(new Date());
}

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function monthKey(date) {
  return isoDate(date).slice(0, 7);
}

function addMonths(date, count) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
}

function levelOf(grade) {
  if (isPrimaryGrade(grade)) return 'primary';
  if (isNurseryGrade(grade) || isCrecheGrade(grade)) return 'nursery';
  return 'other';
}

function enrolledOn(student, yearStart) {
  const raw = student.registrationDate || yearStart;
  return isoDate(new Date(raw));
}

function weekdayIsos(start, end) {
  const days = [];
  for (let cursor = new Date(start); isoDate(cursor) <= isoDate(end); cursor = addDays(cursor, 1)) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) days.push(isoDate(cursor));
  }
  return days;
}

/**
 * Build the presence report from saved pupils and attendance.
 * Present + late count as present. Absent and excused stay separate.
 */
export function buildPresenceReport({
  classes,
  yearStart,
  yearEnd,
  today,
  offDays,
  closes,
  classId,
  month,
}) {
  const start = parseIsoDate(isoDate(new Date(yearStart)));
  const hardEnd = yearEnd
    ? parseIsoDate(isoDate(new Date(yearEnd)))
    : new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 12, 0));
  const todayDate = parseIsoDate(today);
  const lastSchool = todayDate < hardEnd ? todayDate : hardEnd;
  const weekdays = weekdayIsos(start, hardEnd);
  const off = new Map(offDays.map((day) => [isoDate(new Date(day.date)), day.reason]));

  const months = [];
  for (let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)); isoDate(cursor) <= isoDate(hardEnd); cursor = addMonths(cursor, 1)) {
    months.push(monthKey(cursor));
  }

  const summaries = [];
  let students = null;

  for (const item of classes) {
    const pupils = (item.students || []).map((student) => ({
      id: student.id,
      name: [student.lastName, student.postName, student.firstName].filter(Boolean).join(' '),
      enrolledOn: enrolledOn(student, start),
      byDate: new Map((student.attendance || []).map((row) => [isoDate(new Date(row.date)), row.status])),
    }));

    for (const key of months) {
      let days = 0;
      let possible = 0;
      let present = 0;
      let absent = 0;
      let excused = 0;
      let late = 0;
      let last = null;
      const missingDates = [];
      const perStudent = pupils.map(() => ({ present: 0, absent: 0, excused: 0, late: 0, possible: 0 }));

      weekdays.forEach((date) => {
        if (!date.startsWith(key) || off.has(date) || date > isoDate(lastSchool)) return;
        const active = pupils.map((pupil, index) => (pupil.enrolledOn <= date ? index : -1)).filter((index) => index >= 0);
        if (!active.length) return;
        const marked = active.some((index) => pupils[index].byDate.has(date));
        if (!marked) {
          if (date < today) missingDates.push(date);
          return;
        }
        days += 1;
        last = date;
        active.forEach((index) => {
          const status = pupils[index].byDate.get(date);
          if (!status) return;
          const row = perStudent[index];
          row.possible += 1;
          possible += 1;
          if (status === 'PRESENT' || status === 'LATE') {
            row.present += 1;
            present += 1;
          }
          if (status === 'LATE') {
            row.late += 1;
            late += 1;
          }
          if (status === 'ABSENT') {
            row.absent += 1;
            absent += 1;
          }
          if (status === 'EXCUSED') {
            row.excused += 1;
            excused += 1;
          }
        });
      });

      const enrolled = last ? pupils.filter((pupil) => pupil.enrolledOn <= last).length : 0;
      summaries.push({
        classId: item.id,
        monthKey: key,
        days,
        enrolled,
        possible,
        present,
        absent,
        excused,
        late,
        missingDates,
      });

      if (classId === item.id && month === key) {
        students = pupils
          .map((pupil, index) => ({ name: pupil.name, ...perStudent[index] }))
          .filter((row) => row.possible > 0)
          .map((row) => ({ ...row, rate: (row.present / row.possible) * 100 }));
      }
    }
  }

  return {
    today,
    yearStart: isoDate(start),
    yearEnd: isoDate(hardEnd),
    currentMonthKey: today.slice(0, 7),
    months,
    classes: classes.map((item) => ({
      id: item.id,
      name: item.name,
      grade: item.grade,
      level: levelOf(item.grade),
    })),
    offDays: offDays.map((day) => ({ date: isoDate(new Date(day.date)), reason: day.reason })),
    closes: closes.map((row) => ({
      monthKey: row.monthKey,
      observation: row.observation || '',
      closed: Boolean(row.closedAt),
    })),
    summaries,
    students,
  };
}
