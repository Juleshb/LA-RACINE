import { useEffect, useMemo, useState } from 'react';
import { Loader2, Mail, X } from 'lucide-react';
import Modal from '../form/Modal';
import { api } from '../../lib/api';
import { useTranslation } from '../../context/LanguageContext';

const ROLE_KEY = {
  father: 'pages.bulletin.emailFather',
  mother: 'pages.bulletin.emailMother',
  portal: 'pages.bulletin.emailPortal',
};

export default function BulletinParentEmailModal({
  classId,
  className,
  studentId,
  studentLabel,
  term,
  termLabel,
  periodScope,
  onClose,
  onResult,
}) {
  const { t } = useTranslation();
  const [scope, setScope] = useState(studentId ? 'student' : 'class');
  const [pickParents, setPickParents] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [selected, setSelected] = useState(() => new Set());
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!classId) return undefined;
    let cancelled = false;
    setLoadingContacts(true);
    setError('');
    api.getBulletinParentContacts(classId)
      .then((data) => {
        if (cancelled) return;
        const list = data.contacts || [];
        setContacts(list);
        setSelected(new Set(list.map((row) => row.key)));
      })
      .catch((err) => {
        if (!cancelled) {
          setContacts([]);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingContacts(false);
      });
    return () => { cancelled = true; };
  }, [classId]);

  const visibleContacts = useMemo(() => {
    if (scope === 'student' && studentId) {
      return contacts.filter((row) => row.studentId === studentId);
    }
    return contacts;
  }, [contacts, scope, studentId]);

  const selectedCount = useMemo(
    () => visibleContacts.filter((row) => selected.has(row.key)).length,
    [visibleContacts, selected],
  );

  const toggle = (key) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSend = async () => {
    if (scope === 'student' && !studentId) {
      setError(t('pages.bulletin.emailNeedStudent'));
      return;
    }
    if (pickParents && selectedCount === 0) {
      setError(t('pages.bulletin.emailNeedParent'));
      return;
    }
    setSending(true);
    setError('');
    try {
      const payload = {
        classId,
        term,
        periodScope: term === 'Annuel' ? 'full' : periodScope,
      };
      if (scope === 'student') payload.studentId = studentId;
      if (pickParents) {
        payload.recipients = visibleContacts
          .filter((row) => selected.has(row.key))
          .map((row) => ({ studentId: row.studentId, email: row.email }));
      }
      const result = await api.emailBulletinParents(payload);
      const email = result.email || {};
      const parts = [t('pages.bulletin.emailSentCount', { count: email.sent || 0 })];
      if (email.failed) parts.push(t('pages.bulletin.emailFailedCount', { count: email.failed }));
      if (email.studentsWithoutEmail) {
        parts.push(t('pages.bulletin.emailNoAddressCount', { count: email.studentsWithoutEmail }));
      }
      onResult(parts.join(' · '));
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open onClose={onClose} size="lg">
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t('pages.bulletin.emailTitle')}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {className} · {termLabel}. {t('pages.bulletin.emailHint')}
            </p>
          </div>
          <button type="button" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" onClick={onClose} aria-label={t('ui.close')}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <div className="mb-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-slate-700">{t('pages.bulletin.emailWho')}</legend>
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="radio"
              name="bulletin-email-scope"
              checked={scope === 'student'}
              disabled={!studentId}
              onChange={() => setScope('student')}
            />
            {studentId
              ? t('pages.bulletin.emailThisStudent', { name: studentLabel })
              : t('pages.bulletin.emailNeedStudent')}
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="radio"
              name="bulletin-email-scope"
              checked={scope === 'class'}
              onChange={() => setScope('class')}
            />
            {t('pages.bulletin.emailWholeClass')}
          </label>
        </fieldset>

        <label className="mt-4 flex items-center gap-2 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={pickParents}
            onChange={(e) => setPickParents(e.target.checked)}
          />
          {t('pages.bulletin.emailPickParents')}
        </label>

        {pickParents && (
          <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-slate-200">
            <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-3 py-2 text-xs text-slate-500">
              <span>{t('pages.bulletin.emailSelectedCount', { count: selectedCount })}</span>
              <button
                type="button"
                className="font-medium text-sky-700"
                onClick={() => {
                  const keys = visibleContacts.map((row) => row.key);
                  const allOn = keys.length > 0 && keys.every((key) => selected.has(key));
                  setSelected((prev) => {
                    const next = new Set(prev);
                    keys.forEach((key) => {
                      if (allOn) next.delete(key);
                      else next.add(key);
                    });
                    return next;
                  });
                }}
              >
                {selectedCount === visibleContacts.length && visibleContacts.length
                  ? t('pages.bulletin.emailClear')
                  : t('pages.bulletin.emailSelectAll')}
              </button>
            </div>
            {loadingContacts && (
              <p className="flex items-center gap-2 px-3 py-4 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> {t('pages.bulletin.emailLoading')}
              </p>
            )}
            {!loadingContacts && visibleContacts.length === 0 && (
              <p className="px-3 py-4 text-sm text-slate-500">{t('pages.bulletin.emailNoParents')}</p>
            )}
            {!loadingContacts && visibleContacts.map((row) => (
              <label key={row.key} className="flex items-start gap-2 border-b border-slate-50 px-3 py-2 text-sm last:border-0">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={selected.has(row.key)}
                  onChange={() => toggle(row.key)}
                />
                <span>
                  <span className="font-medium text-slate-900">{row.name || t(ROLE_KEY[row.role] || 'pages.bulletin.emailPortal')}</span>
                  <span className="text-slate-500"> · {t(ROLE_KEY[row.role] || 'pages.bulletin.emailPortal')} · {row.studentName}</span>
                  <span className="block text-xs text-slate-400">{row.email}</span>
                </span>
              </label>
            ))}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={sending}>{t('ui.cancel')}</button>
          <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={handleSend} disabled={sending || !classId}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            {t('pages.bulletin.emailSend')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
