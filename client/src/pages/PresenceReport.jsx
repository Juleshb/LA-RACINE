import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';

const TABS = ['dash', 'individual', 'monthly', 'calendar', 'history'];
const LEVELS = ['', 'nursery', 'primary', 'other'];

function aggregate(summaries, classIds, monthKeys) {
  let days = 0;
  let enrolled = 0;
  let present = 0;
  let possible = 0;
  let average = 0;
  let absences = 0;
  let missing = 0;
  classIds.forEach((classId) => {
    let classDays = 0;
    let classPresent = 0;
    let classEnrolled = 0;
    monthKeys.forEach((monthKey) => {
      const row = summaries.find((item) => item.classId === classId && item.monthKey === monthKey);
      if (!row) return;
      classDays += row.days;
      classPresent += row.present;
      possible += row.possible;
      absences += row.absent + row.excused;
      missing += row.missingDates.length;
      if (row.days) classEnrolled = row.enrolled;
    });
    days = Math.max(days, classDays);
    present += classPresent;
    enrolled += classEnrolled;
    if (classDays) average += classPresent / classDays;
  });
  return {
    days,
    enrolled,
    present,
    possible,
    average,
    absences,
    missing,
    rate: possible ? (present / possible) * 100 : 0,
  };
}

function monthStatus(monthKey, classIds, summaries, closes, currentMonthKey) {
  if (closes.some((item) => item.monthKey === monthKey && item.closed)) return 'closed';
  if (monthKey > currentMonthKey) return 'upcoming';
  const missing = classIds.some((classId) => summaries.some(
    (item) => item.classId === classId && item.monthKey === monthKey && item.missingDates.length,
  ));
  if (missing) return 'missing';
  return monthKey === currentMonthKey ? 'open' : 'complete';
}

export default function PresenceReport() {
  const { user } = useAuth();
  const { t, language } = useTranslation();
  const canEdit = !['TEACHER', 'PARENT', 'STUDENT'].includes(user?.role);
  const [report, setReport] = useState(null);
  const [pupils, setPupils] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [tab, setTab] = useState('dash');
  const [level, setLevel] = useState('');
  const [classId, setClassId] = useState('');
  const [monthKey, setMonthKey] = useState('');
  const [openMonth, setOpenMonth] = useState('');
  const [query, setQuery] = useState('');
  const [historyTab, setHistoryTab] = useState('month');
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [offDate, setOffDate] = useState('');
  const [offReason, setOffReason] = useState('');
  const [observation, setObservation] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api.getPresenceReport()
      .then((data) => {
        setReport(data);
        setMonthKey((current) => current || data.currentMonthKey);
        setCompareA((current) => current || data.months[0]);
        setCompareB((current) => current || data.currentMonthKey);
        setOpenMonth((current) => current || data.currentMonthKey);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const locale = language === 'fr' ? 'fr-FR' : 'en-GB';
  const num = (value) => Number(value || 0).toLocaleString(locale, { maximumFractionDigits: 1 });
  const pct = (value) => `${num(value)} %`;
  const labelMonth = (key) => {
    if (!key) return '';
    const [year, month] = key.split('-');
    return new Date(Date.UTC(Number(year), Number(month) - 1, 1))
      .toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  };
  const shortDate = (value) => {
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year.slice(2)}`;
  };

  const classes = useMemo(() => {
    const list = report?.classes || [];
    return level ? list.filter((item) => item.level === level) : list;
  }, [report, level]);

  const scopedIds = classId ? [classId] : classes.map((item) => item.id);
  const summaries = report?.summaries || [];
  const months = report?.months || [];
  const closes = report?.closes || [];

  useEffect(() => {
    if (tab !== 'individual' || !classId || !monthKey) {
      setPupils([]);
      return undefined;
    }
    let cancelled = false;
    api.getPresenceReport({ classId, month: monthKey })
      .then((data) => { if (!cancelled) setPupils(data.students || []); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [tab, classId, monthKey, report]);

  useEffect(() => {
    const row = closes.find((item) => item.monthKey === monthKey);
    setObservation(row?.observation || '');
  }, [closes, monthKey]);

  const statusLabel = {
    upcoming: t('pages.presence.upcoming'),
    open: t('pages.presence.open'),
    complete: t('pages.presence.complete'),
    closed: t('pages.presence.closed'),
    missing: t('pages.presence.missing'),
  };

  const reloadNote = async (action) => {
    setError('');
    try {
      await action();
      setNote(t('pages.presence.saved'));
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const filters = (withMonth, requireClass) => (
    <div className="presence-filters print:hidden">
      <label>{t('pages.presence.section')}
        <select className="input" value={level} onChange={(event) => { setLevel(event.target.value); setClassId(''); }}>
          {LEVELS.map((item) => (
            <option key={item || 'all'} value={item}>{t(`pages.presence.${item || 'allSections'}`)}</option>
          ))}
        </select>
      </label>
      <label>{t('ui.class')}
        <select className="input" value={classId} onChange={(event) => setClassId(event.target.value)}>
          {!requireClass && <option value="">{t('pages.presence.allClasses')}</option>}
          {requireClass && <option value="">{t('pages.presence.chooseClass')}</option>}
          {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      {withMonth && (
        <label>{t('pages.presence.month')}
          <select className="input" value={monthKey} disabled={requireClass && !classId} onChange={(event) => setMonthKey(event.target.value)}>
            {months.map((key) => <option key={key} value={key}>{labelMonth(key)}</option>)}
          </select>
        </label>
      )}
    </div>
  );

  const badge = (status) => <span className={`presence-badge is-${status}`}>{statusLabel[status]}</span>;

  const dash = () => {
    const total = aggregate(summaries, scopedIds, months);
    const missingLines = [];
    scopedIds.forEach((id) => {
      const dates = summaries
        .filter((item) => item.classId === id)
        .flatMap((item) => item.missingDates);
      if (dates.length) {
        const name = classes.find((item) => item.id === id)?.name || '';
        missingLines.push(`${name} (${dates.length})`);
      }
    });
    return (
      <>
        <p className="presence-info">{t('pages.presence.auto')}</p>
        {total.missing > 0 && (
          <p className="presence-warn">
            <b>{t('pages.presence.missingWarn', { count: total.missing })}</b> — {t('pages.presence.missingHint')} {missingLines.join(' · ')}
          </p>
        )}
        <div className="presence-kpis">
          {[
            [t('pages.presence.enrolled'), num(total.enrolled)],
            [t('pages.presence.schoolDays'), num(total.days)],
            [t('pages.presence.totalPresent'), num(total.present)],
            [t('pages.presence.totalAbsent'), num(total.absences)],
            [t('pages.presence.dailyAverage'), num(total.average)],
            [t('pages.presence.rate'), pct(total.rate)],
          ].map(([label, value], index) => (
            <div key={label} className={`presence-kpi ${index === 5 ? 'is-gold' : ''}`}><b>{value}</b><span>{label}</span></div>
          ))}
        </div>
        <div className="presence-card">
          <h3>{t('pages.presence.chart')} · {t('pages.presence.classCount', { count: scopedIds.length })}</h3>
          <div className="presence-bars">
            {months.map((key) => {
              const row = aggregate(summaries, scopedIds, [key]);
              return (
                <div key={key} className="presence-bar">
                  <b>{row.possible ? pct(row.rate) : '—'}</b>
                  <div><i style={{ height: `${row.possible ? row.rate : 0}%` }} /></div>
                  <span>{labelMonth(key).slice(0, 4)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  };

  const individual = () => {
    if (!classId) return <p className="presence-empty">{t('pages.presence.needClass')}</p>;
    const summary = summaries.find((item) => item.classId === classId && item.monthKey === monthKey);
    if (!summary?.days) {
      return (
        <>
          {summary?.missingDates?.length > 0 && <p className="presence-warn">{summary.missingDates.map(shortDate).join(', ')}</p>}
          <p className="presence-empty">{t('pages.presence.noCalls')}</p>
        </>
      );
    }
    const shown = pupils.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()));
    const sum = (key) => pupils.reduce((total, row) => total + row[key], 0);
    const rate = sum('possible') ? (sum('present') / sum('possible')) * 100 : 0;
    return (
      <>
        {summary.missingDates.length > 0 && (
          <p className="presence-warn"><b>{t('pages.presence.missing')}</b> — {summary.missingDates.map(shortDate).join(', ')}. {t('pages.presence.missingHint')}</p>
        )}
        <div className="presence-row">
          <b>{classes.find((item) => item.id === classId)?.name} — {labelMonth(monthKey)}</b>
          {badge(monthStatus(monthKey, [classId], summaries, closes, report.currentMonthKey))}
          <span className="presence-badge">{summary.days} {t('pages.presence.days')}</span>
          <input className="input presence-search print:hidden" value={query} placeholder={t('pages.presence.search')} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="presence-table-wrap">
          <table className="presence-table" id="presence-table">
            <thead>
              <tr>
                <th>{t('pages.presence.number')}</th>
                <th>{t('pages.presence.name')}</th>
                <th className="num">{t('pages.presence.present')}</th>
                <th className="num">{t('pages.presence.absent')}</th>
                <th className="num">{t('pages.presence.excused')}</th>
                <th className="num">{t('pages.presence.late')}</th>
                <th className="num">{t('pages.presence.rate')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row, index) => (
                <tr key={`${row.name}-${index}`}>
                  <td>{index + 1}</td>
                  <td>{row.name}</td>
                  <td className="num">{num(row.present)}</td>
                  <td className="num">{num(row.absent)}</td>
                  <td className="num">{num(row.excused)}</td>
                  <td className="num">{num(row.late)}</td>
                  <td className={`num ${row.rate < 85 ? 'is-low' : ''}`}>{pct(row.rate)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td />
                <td>{t('pages.presence.classTotal')}</td>
                <td className="num">{num(sum('present'))}</td>
                <td className="num">{num(sum('absent'))}</td>
                <td className="num">{num(sum('excused'))}</td>
                <td className="num">{num(sum('late'))}</td>
                <td className="num">{pct(rate)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </>
    );
  };

  const monthly = () => {
    if (openMonth) {
      const month = aggregate(summaries, scopedIds, [openMonth]);
      const fromStart = aggregate(summaries, scopedIds, months.filter((key) => key <= openMonth));
      const index = months.indexOf(openMonth);
      const rows = [
        [t('pages.presence.schoolDays'), num(month.days)],
        [`${t('pages.presence.schoolDays')} (${t('pages.presence.sinceStart')})`, num(fromStart.days)],
        [t('pages.presence.enrolled'), num(month.enrolled)],
        [t('pages.presence.possible'), num(month.possible)],
        [`${t('pages.presence.present')} (${t('pages.presence.thisMonth')})`, num(month.present)],
        [`${t('pages.presence.present')} (${t('pages.presence.sinceStart')})`, num(fromStart.present)],
        [t('pages.presence.monthAverage'), num(month.average)],
        [t('pages.presence.cumulativeAverage'), num(fromStart.average)],
        [t('pages.presence.rate'), pct(month.rate)],
        [t('pages.presence.cumulativeRate'), pct(fromStart.rate)],
      ];
      return (
        <>
          <div className="presence-row print:hidden">
            <button type="button" className="btn-secondary" onClick={() => setOpenMonth('')}>{t('pages.presence.back')}</button>
            <button type="button" className="btn-secondary" disabled={index <= 0} onClick={() => setOpenMonth(months[index - 1])}>{t('pages.presence.previous')}</button>
            <button type="button" className="btn-secondary" disabled={index >= months.length - 1} onClick={() => setOpenMonth(months[index + 1])}>{t('pages.presence.next')}</button>
          </div>
          {!month.days ? <p className="presence-empty">{t('pages.presence.emptyMonth')}</p> : (
            <>
              <div className="presence-row"><b>{labelMonth(openMonth)}</b>{badge(monthStatus(openMonth, scopedIds, summaries, closes, report.currentMonthKey))}</div>
              <div className="presence-table-wrap">
                <table className="presence-table" id="presence-table">
                  <tbody>{rows.map(([label, value]) => <tr key={label}><td>{label}</td><td className="num"><b>{value}</b></td></tr>)}</tbody>
                </table>
              </div>
            </>
          )}
        </>
      );
    }
    return (
      <div className="presence-grid">
        {months.map((key) => {
          const row = aggregate(summaries, scopedIds, [key]);
          return (
            <button key={key} type="button" className="presence-month" onClick={() => setOpenMonth(key)}>
              <div><b>{labelMonth(key)}</b>{badge(monthStatus(key, scopedIds, summaries, closes, report.currentMonthKey))}</div>
              <dl>
                <div><dt>{t('pages.presence.schoolDays')}</dt><dd>{row.days || '—'}</dd></div>
                <div><dt>{t('pages.presence.enrolled')}</dt><dd>{row.days ? num(row.enrolled) : '—'}</dd></div>
                <div><dt>{t('pages.presence.totalPresent')}</dt><dd>{row.days ? num(row.present) : '—'}</dd></div>
                <div><dt>{t('pages.presence.dailyAverage')}</dt><dd>{row.days ? num(row.average) : '—'}</dd></div>
              </dl>
            </button>
          );
        })}
      </div>
    );
  };

  const calendar = () => {
    const closed = closes.some((item) => item.monthKey === monthKey && item.closed);
    const status = monthStatus(monthKey, classes.map((item) => item.id), summaries, closes, report.currentMonthKey);
    const ready = monthKey < report.currentMonthKey && !summaries.some((item) => item.monthKey === monthKey && item.missingDates.length);
    const days = (report.offDays || []).filter((day) => day.date.startsWith(monthKey));
    return (
      <>
        <p className="presence-info">{t('pages.presence.auto')}</p>
        <div className="presence-chips">
          {months.map((key) => (
            <button key={key} type="button" className={key === monthKey ? 'is-on' : ''} onClick={() => setMonthKey(key)}>
              <b>{labelMonth(key)}</b>
              {badge(monthStatus(key, classes.map((item) => item.id), summaries, closes, report.currentMonthKey))}
            </button>
          ))}
        </div>
        <div className="presence-card">
          <h3>{labelMonth(monthKey)} {badge(status)}</h3>
          <div className="presence-table-wrap">
            <table className="presence-table">
              <thead>
                <tr>
                  <th>{t('ui.class')}</th>
                  <th className="num">{t('pages.presence.enrolled')}</th>
                  <th className="num">{t('pages.presence.days')}</th>
                  <th className="num">{t('pages.presence.missing')}</th>
                  <th className="num">{t('pages.presence.present')}</th>
                  <th className="num">{t('pages.presence.rate')}</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((item) => {
                  const row = summaries.find((entry) => entry.classId === item.id && entry.monthKey === monthKey);
                  return (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td className="num">{row?.days ? num(row.enrolled) : '—'}</td>
                      <td className="num">{row?.days || '—'}</td>
                      <td className={`num ${row?.missingDates?.length ? 'is-low' : ''}`}>{row?.missingDates?.length ? row.missingDates.map(shortDate).join(', ') : '0'}</td>
                      <td className="num">{row?.days ? num(row.present) : '—'}</td>
                      <td className="num">{row?.possible ? pct((row.present / row.possible) * 100) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="presence-split">
          <div className="presence-card">
            <h3>{t('pages.presence.offDays')}</h3>
            {days.length ? (
              <table className="presence-table">
                <tbody>
                  {days.map((day) => (
                    <tr key={day.date}>
                      <td>{shortDate(day.date)}</td>
                      <td>{day.reason}</td>
                      <td className="num">
                        <button type="button" className="btn-secondary" disabled={!canEdit || closed} onClick={() => reloadNote(() => api.deleteOffDay(day.date))}>{t('pages.presence.remove')}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p>{t('pages.presence.noOffDays')}</p>}
            <div className="presence-row">
              <label>{t('pages.presence.date')}<input className="input" type="date" value={offDate} disabled={!canEdit || closed} onChange={(event) => setOffDate(event.target.value)} /></label>
              <label>{t('pages.presence.reason')}<input className="input" value={offReason} placeholder={t('pages.presence.reasonPlaceholder')} disabled={!canEdit || closed} onChange={(event) => setOffReason(event.target.value)} /></label>
              <button type="button" className="btn-secondary" disabled={!canEdit || closed} onClick={() => reloadNote(() => api.saveOffDay({ date: offDate, reason: offReason }))}>{t('pages.presence.add')}</button>
            </div>
            <p className="presence-hint">{t('pages.presence.offHint')}</p>
          </div>
          <div className="presence-card">
            <h3>{t('pages.presence.observation')}</h3>
            <textarea className="input" rows={4} value={observation} disabled={!canEdit || closed} onChange={(event) => setObservation(event.target.value)} />
            <div className="presence-row">
              <button type="button" className="btn-primary" disabled={!canEdit || closed || !ready} onClick={() => reloadNote(() => api.savePresenceMonth(monthKey, { observation, closed: true }))}>{t('pages.presence.close')}</button>
              <button type="button" className="btn-secondary" disabled={!canEdit || !closed} onClick={() => reloadNote(() => api.savePresenceMonth(monthKey, { observation, closed: false }))}>{t('pages.presence.reopen')}</button>
            </div>
            <p className="presence-hint">{closed ? t('pages.presence.closedNote') : ready ? t('pages.presence.readyNote') : t('pages.presence.waitNote')}</p>
          </div>
        </div>
      </>
    );
  };

  const history = () => {
    const cell = (row, key) => (key === 'rate' ? pct(row.rate) : num(row[key]));
    if (historyTab === 'class') {
      return (
        <div className="presence-table-wrap">
          <table className="presence-table" id="presence-table">
            <thead>
              <tr>
                <th>{t('ui.class')}</th>
                <th className="num">{t('pages.presence.enrolled')}</th>
                <th className="num">{t('pages.presence.days')}</th>
                <th className="num">{t('pages.presence.present')}</th>
                <th className="num">{t('pages.presence.dailyAverage')}</th>
                <th className="num">{t('pages.presence.rate')}</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((item) => {
                const row = aggregate(summaries, [item.id], months);
                return (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td className="num">{num(row.enrolled)}</td>
                    <td className="num">{num(row.days)}</td>
                    <td className="num">{num(row.present)}</td>
                    <td className="num">{num(row.average)}</td>
                    <td className="num">{pct(row.rate)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }
    if (historyTab === 'compare') {
      const left = aggregate(summaries, scopedIds, [compareA]);
      const right = aggregate(summaries, scopedIds, [compareB]);
      const rows = [
        ['days', t('pages.presence.schoolDays')],
        ['enrolled', t('pages.presence.enrolled')],
        ['possible', t('pages.presence.possible')],
        ['present', t('pages.presence.present')],
        ['average', t('pages.presence.dailyAverage')],
        ['rate', t('pages.presence.rate')],
      ];
      return (
        <>
          <div className="presence-filters print:hidden">
            <label>{t('pages.presence.month1')}
              <select className="input" value={compareA} onChange={(event) => setCompareA(event.target.value)}>
                {months.map((key) => <option key={key} value={key}>{labelMonth(key)}</option>)}
              </select>
            </label>
            <label>{t('pages.presence.month2')}
              <select className="input" value={compareB} onChange={(event) => setCompareB(event.target.value)}>
                {months.map((key) => <option key={key} value={key}>{labelMonth(key)}</option>)}
              </select>
            </label>
          </div>
          <div className="presence-table-wrap">
            <table className="presence-table" id="presence-table">
              <thead>
                <tr><th /><th className="num">{labelMonth(compareA)}</th><th className="num">{labelMonth(compareB)}</th><th className="num">{t('pages.presence.gap')}</th></tr>
              </thead>
              <tbody>
                {rows.map(([key, label]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    <td className="num">{left.days ? cell(left, key) : '—'}</td>
                    <td className="num">{right.days ? cell(right, key) : '—'}</td>
                    <td className="num"><b>{left.days && right.days ? cell({ [key]: right[key] - left[key], rate: right.rate - left.rate }, key) : '—'}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    }
    return (
      <div className="presence-table-wrap">
        <table className="presence-table" id="presence-table">
          <thead>
            <tr>
              <th>{t('pages.presence.month')}</th>
              <th>{t('pages.presence.status')}</th>
              <th className="num">{t('pages.presence.enrolled')}</th>
              <th className="num">{t('pages.presence.days')}</th>
              <th className="num">{t('pages.presence.present')}</th>
              <th className="num">{t('pages.presence.dailyAverage')}</th>
              <th className="num">{t('pages.presence.rate')}</th>
            </tr>
          </thead>
          <tbody>
            {months.map((key) => {
              const row = aggregate(summaries, scopedIds, [key]);
              return (
                <tr key={key}>
                  <td>{labelMonth(key)}</td>
                  <td>{badge(monthStatus(key, scopedIds, summaries, closes, report.currentMonthKey))}</td>
                  <td className="num">{row.days ? num(row.enrolled) : '—'}</td>
                  <td className="num">{row.days || '—'}</td>
                  <td className="num">{row.days ? num(row.present) : '—'}</td>
                  <td className="num">{row.days ? num(row.average) : '—'}</td>
                  <td className="num">{row.possible ? pct(row.rate) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const exportCsv = () => {
    const table = document.getElementById('presence-table');
    if (!table) return;
    const lines = [...table.rows].map((row) => [...row.cells].map((cell) => `"${cell.innerText.replace(/"/g, '""').trim()}"`).join(';'));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([`\ufeff${lines.join('\n')}`], { type: 'text/csv' }));
    link.download = `presence-${tab}.csv`;
    link.click();
  };

  return (
    <div className="presence-page">
      <PageHeader title={t('pages.presence.title')} description={t('pages.presence.description')} />
      {error && <p className="presence-warn">{error}</p>}
      {note && <p className="presence-info">{note}</p>}
      <div className="presence-tabs print:hidden">
        {TABS.map((item) => (
          <button key={item} type="button" className={tab === item ? 'is-on' : ''} onClick={() => setTab(item)}>
            {t(`pages.presence.${item === 'individual' ? 'individual' : item === 'monthly' ? 'monthly' : item === 'calendar' ? 'calendar' : item === 'history' ? 'history' : 'dash'}`)}
          </button>
        ))}
      </div>
      {loading || !report ? (
        <div className="card empty-state"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : (
        <>
          {tab !== 'calendar' && filters(tab === 'individual', tab === 'individual')}
          {tab === 'history' && (
            <div className="presence-tabs print:hidden">
              {[['month', 'byMonth'], ['class', 'byClass'], ['compare', 'compare']].map(([id, key]) => (
                <button key={id} type="button" className={historyTab === id ? 'is-on' : ''} onClick={() => setHistoryTab(id)}>{t(`pages.presence.${key}`)}</button>
              ))}
            </div>
          )}
          {tab === 'dash' && dash()}
          {tab === 'individual' && individual()}
          {tab === 'monthly' && monthly()}
          {tab === 'calendar' && calendar()}
          {tab === 'history' && history()}
          {tab !== 'dash' && tab !== 'calendar' && (
            <div className="presence-row print:hidden">
              <button type="button" className="btn-secondary" onClick={exportCsv}>{t('pages.presence.export')}</button>
              <button type="button" className="btn-primary" onClick={() => window.print()}>{t('pages.presence.print')}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
