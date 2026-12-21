import prisma from './prisma.js';
import { isMailConfigured, getMailSkipReason, sendMail } from './mailer.js';
import { usesCompetenceBulletin } from '../config/grades.js';
import { buildClassBulletinReport, isAnnualBulletinTerm } from './bulletinReport.js';
import { buildNurseryBulletinReport } from './nurseryBulletinReport.js';
import { createBulletinPdfToken, buildBulletinPdfUrl } from './bulletinVerification.js';
import { parentContactsFromStudent } from './periodMarksEmail.js';

export const BULLETIN_EMAIL_ROLES = ['SCHOOL_MANAGER', 'SCHOOL_ADMIN', 'HEAD_OF_STUDIES'];

const TERMS = new Set(['Trimestre 1', 'Trimestre 2', 'Trimestre 3', 'Annuel']);

const LANGS = [
  {
    name: 'English',
    heading: 'Report card',
    student: 'Student',
    classLabel: 'Class',
    term: 'Period',
    result: 'Result',
    rank: 'Rank',
    of: 'of',
    pdf: 'Download the report card (PDF)',
  },
  {
    name: 'Français',
    heading: 'Bulletin',
    student: 'Élève',
    classLabel: 'Classe',
    term: 'Période',
    result: 'Résultat',
    rank: 'Rang',
    of: 'sur',
    pdf: 'Télécharger le bulletin (PDF)',
  },
  {
    name: 'Ikinyarwanda',
    heading: 'Buletine',
    student: 'Umunyeshuri',
    classLabel: 'Icyiciro',
    term: 'Igihe',
    result: 'Ibisubizo',
    rank: 'Umwanya',
    of: 'mu',
    pdf: 'Kuramo buletine (PDF)',
  },
  {
    name: 'Kiswahili',
    heading: 'Ripoti',
    student: 'Mwanafunzi',
    classLabel: 'Darasa',
    term: 'Kipindi',
    result: 'Matokeo',
    rank: 'Nafasi',
    of: 'kati ya',
    pdf: 'Pakua ripoti (PDF)',
  },
];

const studentContactSelect = {
  id: true,
  classId: true,
  firstName: true,
  lastName: true,
  postName: true,
  fatherName: true,
  fatherEmail: true,
  motherName: true,
  motherEmail: true,
  class: { select: { name: true, grade: true } },
  parent: {
    select: {
      user: {
        select: { email: true, isActive: true, role: true, firstName: true, lastName: true },
      },
    },
  },
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizeEmail(raw) {
  const email = String(raw || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function studentName(student) {
  return [student.lastName, student.postName, student.firstName].filter(Boolean).join(' ');
}

export function bulletinTermLabel(term, periodScope) {
  if (term === 'Annuel') return 'Bulletin annuel';
  if (periodScope === 'period1') return `${term} · Période 1`;
  if (periodScope === 'period2') return `${term} · Période 2`;
  return term;
}

function resolvePeriodScope(term, periodScope) {
  if (isAnnualBulletinTerm(term)) return 'full';
  if (periodScope === 'period1' || periodScope === 'period2') return periodScope;
  return 'full';
}

function fmtPct(value) {
  if (value == null || Number.isNaN(Number(value))) return '';
  const n = Math.round(Number(value) * 10) / 10;
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
}

function languageBlockText(lang, ctx) {
  const lines = [
    lang.heading,
    `${lang.student}: ${ctx.name}`,
    `${lang.classLabel}: ${ctx.className}`,
    `${lang.term}: ${ctx.termLabel}`,
  ];
  if (ctx.result) lines.push(`${lang.result}: ${ctx.result}`);
  if (ctx.place != null) lines.push(`${lang.rank}: ${ctx.place} ${lang.of} ${ctx.totalStudents}`);
  lines.push('');
  lines.push(`${lang.pdf}: ${ctx.pdfUrl}`);
  return lines.join('\n');
}

function languageBlockHtml(lang, ctx) {
  const result = ctx.result
    ? `<br/><strong>${esc(lang.result)}:</strong> ${esc(ctx.result)}`
    : '';
  const rank = ctx.place != null
    ? `<br/><strong>${esc(lang.rank)}:</strong> ${esc(ctx.place)} ${esc(lang.of)} ${esc(ctx.totalStudents)}`
    : '';
  return `
    <section style="margin:0 0 28px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#0284c7;">${esc(lang.name)}</p>
      <h2 style="margin:0 0 8px;font-size:18px;">${esc(lang.heading)}</h2>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#334155;">
        <strong>${esc(lang.student)}:</strong> ${esc(ctx.name)}<br/>
        <strong>${esc(lang.classLabel)}:</strong> ${esc(ctx.className)}<br/>
        <strong>${esc(lang.term)}:</strong> ${esc(ctx.termLabel)}${result}${rank}
      </p>
      <p style="margin:14px 0 0;"><a href="${esc(ctx.pdfUrl)}" style="color:#0284c7;font-weight:700;">${esc(lang.pdf)}</a></p>
    </section>
  `;
}

function buildMessages(ctx) {
  const text = [
    'École La RACINE',
    ctx.name,
    `${ctx.className} · ${ctx.termLabel}`,
    '',
    ...LANGS.map((lang) => languageBlockText(lang, ctx)),
  ].join('\n\n');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;padding:24px;color:#0f172a;">
      <p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0284c7;">École La RACINE</p>
      <h1 style="margin:0 0 4px;font-size:22px;">${esc(ctx.name)}</h1>
      <p style="margin:0 0 20px;color:#64748b;">${esc(ctx.className)} · ${esc(ctx.termLabel)}</p>
      ${LANGS.map((lang) => languageBlockHtml(lang, ctx)).join('')}
    </div>
  `;
  return { text, html };
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

const emptySend = (error) => ({
  students: 0,
  sent: 0,
  failed: 0,
  studentsWithoutEmail: 0,
  error,
});

async function loadClass(campusId, academicYearId, classId) {
  return prisma.class.findFirst({
    where: { id: classId, campusId, academicYearId },
    select: { id: true, name: true, grade: true, campusId: true, academicYearId: true },
  });
}

export async function listBulletinParentContacts({ campusId, academicYearId, classId }) {
  const cls = await loadClass(campusId, academicYearId, classId);
  if (!cls) return { error: 'Classe introuvable', status: 404 };
  const students = await prisma.student.findMany({
    where: {
      classId: cls.id,
      campusId,
      academicYearId,
      registrationStatus: 'APPROVED',
    },
    select: studentContactSelect,
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  });
  return {
    class: { id: cls.id, name: cls.name, grade: cls.grade },
    contacts: students.flatMap(parentContactsFromStudent),
  };
}

async function reportSummary(cls, studentId, term, periodScope) {
  const args = {
    classId: cls.id,
    studentId,
    campusId: cls.campusId,
    academicYearId: cls.academicYearId,
    term,
    periodScope,
  };
  const report = usesCompetenceBulletin(cls.grade)
    ? await buildNurseryBulletinReport(prisma, args)
    : await buildClassBulletinReport(prisma, args);
  const percentage = report?.summary?.percentage;
  const place = report?.rank?.place ?? null;
  const totalStudents = report?.rank?.totalStudents ?? null;
  return {
    result: fmtPct(percentage),
    place: place == null ? null : place,
    totalStudents: totalStudents == null ? null : totalStudents,
  };
}

export async function emailBulletinsToParents({
  campusId,
  academicYearId,
  classId,
  term,
  periodScope,
  studentId = null,
  recipients = null,
}) {
  if (!TERMS.has(term)) return emptySend('Choisissez un trimestre ou le bulletin annuel');
  if (!isMailConfigured()) return emptySend(getMailSkipReason() || 'Email not configured');

  const cls = await loadClass(campusId, academicYearId, classId);
  if (!cls) return emptySend('Classe introuvable');

  const scope = resolvePeriodScope(term, periodScope);
  const allowedRecipients = Array.isArray(recipients)
    ? new Set(recipients
      .map((row) => {
        const email = normalizeEmail(row?.email);
        const id = String(row?.studentId || '');
        return email && id ? `${id}:${email}` : '';
      })
      .filter(Boolean))
    : null;
  if (allowedRecipients && !allowedRecipients.size) return emptySend('Choisissez au moins un parent');

  const students = await prisma.student.findMany({
    where: {
      campusId,
      academicYearId,
      classId: cls.id,
      registrationStatus: 'APPROVED',
      ...(studentId ? { id: studentId } : {}),
    },
    select: studentContactSelect,
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  });
  if (studentId && !students.length) return emptySend('Élève introuvable dans cette classe');

  const termLabel = bulletinTermLabel(term, scope);
  const jobs = [];
  let studentsWithoutEmail = 0;

  for (const student of students) {
    let emails = parentContactsFromStudent(student).map((row) => row.email);
    emails = [...new Set(emails)];
    if (allowedRecipients) {
      emails = emails.filter((email) => allowedRecipients.has(`${student.id}:${email}`));
      if (!emails.length) continue;
    } else if (!emails.length) {
      studentsWithoutEmail += 1;
      continue;
    }

    let summary = { result: '', place: null, totalStudents: null };
    try {
      summary = await reportSummary(cls, student.id, term, scope);
    } catch {
      summary = { result: '', place: null, totalStudents: null };
    }

    const token = createBulletinPdfToken({
      studentId: student.id,
      classId: cls.id,
      term,
      periodScope: scope,
    });
    const ctx = {
      name: studentName(student),
      className: student.class?.name || cls.name,
      termLabel,
      pdfUrl: buildBulletinPdfUrl(token),
      result: summary.result,
      place: summary.place,
      totalStudents: summary.totalStudents,
    };
    const { text, html } = buildMessages(ctx);
    const subject = `La RACINE: ${ctx.name} — ${termLabel}`;
    for (const to of emails) jobs.push({ to, subject, text, html });
  }

  let sent = 0;
  let failed = 0;
  let firstError = '';
  await mapPool(jobs, 4, async (job) => {
    try {
      await sendMail(job);
      sent += 1;
    } catch (err) {
      failed += 1;
      if (!firstError) firstError = err.message || 'Send failed';
    }
  });

  return {
    students: students.length,
    sent,
    failed,
    studentsWithoutEmail,
    error: sent ? null : (firstError || (jobs.length ? 'Aucun email envoyé' : null)),
  };
}
