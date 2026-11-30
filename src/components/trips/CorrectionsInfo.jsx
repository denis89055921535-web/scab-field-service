import { useState } from 'react';
import { History, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { CHECKLIST_SECTIONS } from '@/components/trips/ChecklistSection';

const API_URL = 'https://scabpro.com/api';
const HISTORY_ROLES = ['admin', 'supervisor', 'coordinator', 'equipment_engineer', 'tech_control'];
const ROLE_BY = {
  supervisor: 'супервайзером',
  coordinator: 'координатором проекта',
  equipment_engineer: 'инженером по оборудованию',
  tech_control: 'специалистом по техническому контролю',
  admin: 'администратором',
};
const ROLE_NAME = {
  supervisor: 'Супервайзер',
  coordinator: 'Координатор проекта',
  equipment_engineer: 'Инженер по оборудованию',
  tech_control: 'Специалист по техническому контролю',
  admin: 'Администратор',
};
const FIELD_LABELS = {
  trip_date: 'Дата выезда', employee_name: 'ФИО', position: 'Должность', crew_number: 'Бригада',
  field_name: 'Месторождение', drill_type: 'Тип буровой', work_type: 'Тип работ', crew_status: 'Статус бригады',
  bi_kits_numbers: 'Комплекты БИ', bi_kits_list: 'Комплекты БИ', employees_list: 'Исполнители',
  module_type: 'Тип модуля', cabinet_type: 'Тип шкафа', reason: 'Причина выезда', comment: 'Комментарий',
  notes: 'Заметки', status: 'Статус выезда', partner: 'Партнёр', photos: 'Общий фотоотчёт',
};
const VALUE_LABELS = { yes: 'Да', no: 'Нет' };
const KIND_LABELS = {
  answers: 'ответ', comments: 'комментарий', photos: 'фото', files: 'файл',
  comment: 'комментарий раздела', sectionPhotos: 'фото раздела',
};

function describePath(path) {
  const parts = path.split('.');
  if (parts[0] === 'sections' && parts.length >= 2) {
    const section = CHECKLIST_SECTIONS.find(s => s.key === parts[1]);
    const title = section ? section.title : parts[1];
    const kind = parts[2];
    const fieldKey = parts[3];
    const field = section && fieldKey ? section.fields.find(f => f.key === fieldKey) : null;
    const what = field ? field.label : (fieldKey || '');
    const kindLabel = KIND_LABELS[kind] || kind || '';
    return title + ': ' + (what ? what + ' (' + kindLabel + ')' : kindLabel);
  }
  return FIELD_LABELS[path] || path;
}

function fmt(d) {
  try {
    return new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

function showVal(v) {
  return VALUE_LABELS[v] || v;
}

// Блок "Исправлено ..." (виден всем) + раскрывающаяся история изменений (только проверяющим и админу)
export default function CorrectionsInfo({ trip, user, tripId, isNew }) {
  const corrections = trip.corrections && typeof trip.corrections === 'object' ? trip.corrections : {};
  const keys = Object.keys(corrections);
  const canSeeHistory = !isNew && !!trip.email_sent && !!user && HISTORY_ROLES.includes(user.role);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  if (keys.length === 0) return null;

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/trip-logs/${tripId}/history`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error((data && data.error) || 'Ошибка загрузки истории');
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || 'Ошибка');
    }
    setLoading(false);
  };

  return (
    <div className="mx-4 mt-3 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/30 p-3 space-y-2">
      {keys.map(r => (
        <div key={r} className="text-sm text-sky-800 dark:text-sky-300">
          <span className="font-semibold">Исправлено {ROLE_BY[r] || r}</span>
          {corrections[r] && corrections[r].author ? ` — ${corrections[r].author}` : ''}
          {corrections[r] && corrections[r].at ? `, ${fmt(corrections[r].at)}` : ''}
        </div>
      ))}
      {canSeeHistory && (
        <button type="button" onClick={toggle} className="flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline">
          <History className="w-3.5 h-3.5" />
          История изменений
          {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}
      {canSeeHistory && open && (
        <div className="space-y-2 pt-1">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {error && <p className="text-xs text-red-500">{error}</p>}
          {items && items.length === 0 && <p className="text-xs text-muted-foreground">Записей нет</p>}
          {(items || []).map(it => {
            const entries = Object.entries(it.changes || {});
            return (
              <div key={it.id} className="rounded-md bg-background/60 p-2 text-xs space-y-1">
                <div className="font-medium">{fmt(it.changed_at)} — {it.user_name} ({ROLE_NAME[it.user_role] || it.user_role})</div>
                {entries.slice(0, 15).map(([path, ch]) => (
                  <div key={path} className="text-muted-foreground">
                    {describePath(path)}: <span className="line-through">{showVal(ch.from)}</span> → <span className="text-foreground">{showVal(ch.to)}</span>
                  </div>
                ))}
                {entries.length > 15 && <div className="text-muted-foreground">…и ещё {entries.length - 15}</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
