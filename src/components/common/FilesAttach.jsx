import { useState } from 'react';
import { openDocument } from '@/lib/openDocument';
import { Paperclip, FileText, X, Download, Loader2 } from 'lucide-react';
import { attachFiles } from '@/lib/fileService';
import { toast } from 'sonner';

// Прикрепление нескольких файлов (Excel/PDF): список файлов + кнопка добавления
export default function FilesAttach({ files = [], onAdd, onRemoveAt, readOnly, label = 'Прикрепить файлы' }) {
  const [loading, setLoading] = useState(false);

  const handleAttach = async () => {
    setLoading(true);
    try {
      const { added, failed } = await attachFiles();
      if (added.length > 0) {
        onAdd(added.map(r => ({ url: r.url, name: r.name })));
        toast.success(added.length === 1
          ? (added[0].local ? 'Файл сохранён на устройстве' : 'Файл загружен')
          : 'Файлов добавлено: ' + added.length);
      }
      if (failed > 0) toast.error('Не удалось загрузить файлов: ' + failed);
    } catch (err) {
      if (err?.message && !err.message.includes('не выбран')) {
        toast.error('Ошибка файла: ' + err.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2">
      {files.map((file, i) => (
        <div key={i} className="flex items-center gap-2 p-2 border border-border rounded-lg bg-muted/30">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <span className="text-sm truncate flex-1" title={file.name}>{file.name || 'Файл'}</span>
          <button type="button" onClick={() => openDocument(file.url)} className="text-muted-foreground hover:text-primary shrink-0">
            <Download className="w-4 h-4" />
          </button>
          {!readOnly && (
            <button type="button" onClick={() => onRemoveAt(i)} className="text-muted-foreground hover:text-destructive shrink-0">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
      {readOnly && files.length === 0 && (
        <span className="text-xs text-muted-foreground">Файлы не прикреплены</span>
      )}
      {!readOnly && (
        <button
          type="button"
          onClick={handleAttach}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 border-2 border-dashed border-border rounded-lg text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
          {files.length > 0 ? 'Добавить ещё файлы' : label}
        </button>
      )}
    </div>
  );
}
