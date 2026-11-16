import { useState } from 'react';
import { MessageSquare, Loader2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const API_URL = 'https://scabpro.com/api';
const REVIEWER_ROLES = {
  supervisor: 'Супервайзер',
  coordinator: 'Координатор проекта',
  equipment_engineer: 'Инженер по оборудованию',
  tech_control: 'Специалист по техническому контролю',
};

function parseComments(raw) {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return raw;
}

// Окно "Комментарий проверяющего": видно всем, если есть комментарии.
// Проверяющие (супервайзер / координатор / инженер по оборудованию) могут написать свой комментарий на отправленном отчёте.
export default function ReviewerComments({ trip, user, tripId, isNew, onChange }) {
  const comments = parseComments(trip.reviewer_comments);
  const myRole = user && REVIEWER_ROLES[user.role] ? user.role : null;
  const canEdit = !!myRole && !isNew && !!trip.email_sent;
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const entries = Object.keys(REVIEWER_ROLES).filter(r => comments[r] && comments[r].text);
  if (entries.length === 0 && !canEdit) return null;

  const ownText = (myRole && comments[myRole] && comments[myRole].text) || '';
  const value = editing !== null ? editing : ownText;

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/trip-logs/${tripId}/reviewer-comment`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({ text: editing }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Ошибка сохранения');
      onChange(parseComments(data.reviewer_comments));
      setEditing(null);
      toast.success(editing && editing.trim() ? 'Комментарий сохранён' : 'Комментарий удалён');
    } catch (err) {
      toast.error('Ошибка: ' + (err.message || 'не удалось сохранить'));
    }
    setSaving(false);
  };

  return (
    <div className="mx-4 mt-3 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2">
      <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-400">
        <MessageSquare className="w-4 h-4" />
        Комментарий проверяющего
      </div>
      {entries.map(r => (
        <div key={r} className="text-sm">
          <div className="text-xs text-muted-foreground">
            {REVIEWER_ROLES[r]}{comments[r].author ? ` — ${comments[r].author}` : ''}
            {comments[r].at ? `, ${new Date(comments[r].at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}
          </div>
          <div className="whitespace-pre-wrap">{comments[r].text}</div>
        </div>
      ))}
      {canEdit && (
        <div className="space-y-2 pt-1">
          <Textarea
            value={value}
            onChange={e => setEditing(e.target.value)}
            placeholder="Ваш комментарий к отчёту..."
            rows={3}
          />
          <Button size="sm" onClick={save} disabled={saving || editing === null || editing === ownText}>
            {saving && <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />}
            Сохранить комментарий
          </Button>
        </div>
      )}
    </div>
  );
}
