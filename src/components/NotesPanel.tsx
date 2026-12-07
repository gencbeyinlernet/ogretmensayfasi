import React, { useMemo, useState } from 'react';
import { Calendar, Edit3, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import { NoteCategory, TeacherNote } from '../types';

interface NotesPanelProps {
  notes: TeacherNote[];
  selectedDate: string;
  onAddNote: (note: Omit<TeacherNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateNote: (id: string, updates: Partial<Omit<TeacherNote, 'id' | 'createdAt'>>) => void;
  onDeleteNote: (id: string) => void;
  compact?: boolean;
}

const CATEGORIES: NoteCategory[] = ['Ders Notu', 'Toplantı', 'Ödev', 'Hatırlatma'];

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  selectedDate,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  compact = false,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('Ders Notu');
  const [noteDate, setNoteDate] = useState(selectedDate);
  const [filterCategory, setFilterCategory] = useState<NoteCategory | 'Tümü'>('Tümü');
  const [filterBySelectedDate, setFilterBySelectedDate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<NoteCategory>('Ders Notu');
  const [editDate, setEditDate] = useState('');

  // Keep new note date synced when user clicks calendar unless editing
  React.useEffect(() => {
    setNoteDate(selectedDate);
  }, [selectedDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    onAddNote({
      title: title.trim() || 'Başlıksız Not',
      content: content.trim(),
      category,
      date: noteDate || selectedDate,
      pinned: false,
    });
    setTitle('');
    setContent('');
  };

  const startEdit = (note: TeacherNote) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditCategory(note.category);
    setEditDate(note.date);
  };

  const saveEdit = (id: string) => {
    if (!editTitle.trim() && !editContent.trim()) return;
    onUpdateNote(id, {
      title: editTitle.trim() || 'Başlıksız Not',
      content: editContent.trim(),
      category: editCategory,
      date: editDate,
    });
    setEditingId(null);
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((note) => {
        if (filterCategory !== 'Tümü' && note.category !== filterCategory) return false;
        if (filterBySelectedDate && note.date !== selectedDate) return false;
        if (q) {
          return (
            note.title.toLowerCase().includes(q) ||
            note.content.toLowerCase().includes(q) ||
            note.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [notes, filterCategory, filterBySelectedDate, selectedDate, searchQuery]);

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    return new Date(y, m - 1, d).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Ders ve Çalışma Notları
          </h2>
          <p className="text-sm text-slate-500">
            Takvim günlerine bağlı notlar oluşturun ve sabitleyin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFilterBySelectedDate((prev) => !prev)}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
            filterBySelectedDate
              ? 'bg-blue-900 text-white border-blue-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>
            {filterBySelectedDate ? `Seçili Gün: ${formatDisplayDate(selectedDate)}` : 'Tüm Günler'}
          </span>
        </button>
      </div>

      {/* Add Note Form */}
      <form onSubmit={handleSubmit} className="space-y-3 pb-5 border-b border-slate-100">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Not başlığı (örn. 6-A Matematik Hazırlığı)"
            className="sm:col-span-2 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800 transition-colors"
          />
          <input
            type="date"
            value={noteDate}
            onChange={(e) => setNoteDate(e.target.value)}
            aria-label="Not tarihi"
            className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800"
          />
        </div>

        <textarea
          rows={compact ? 2 : 3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Notunuzu buraya yazın..."
          className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800 transition-colors resize-y"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!title.trim() && !content.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>Not Ekle</span>
          </button>
        </div>
      </form>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Notlarda ara..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['Tümü', ...CATEGORIES] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterCategory(tab)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterCategory === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Notes List */}
      <div className={`space-y-3 ${compact ? 'max-h-[340px] overflow-y-auto pr-1' : ''}`}>
        {filteredNotes.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">Henüz gösterilecek not yok</p>
            <p className="text-xs text-slate-500 mt-1">
              Yukarıdaki alandan yeni bir ders notu veya hatırlatma ekleyebilirsiniz.
            </p>
          </div>
        ) : (
          filteredNotes.map((note) => {
            const isEditing = editingId === note.id;

            return (
              <div
                key={note.id}
                className={`p-4 rounded-lg border transition-colors ${
                  note.pinned
                    ? 'bg-blue-50/40 border-blue-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="sm:col-span-2 px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                      />
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-800"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as NoteCategory)}
                        className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>İptal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(note.id)}
                          className="px-3 py-1.5 text-xs font-medium bg-blue-900 text-white rounded-md hover:bg-blue-800 cursor-pointer"
                        >
                          Kaydet
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 break-words">
                          {note.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <span className="font-medium text-slate-700">{note.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatDisplayDate(note.date)}
                          </span>
                          {note.pinned && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-blue-800 font-medium">Sabitlendi</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                          aria-label={note.pinned ? 'Sabitlemeyi kaldır' : 'Notu sabitle'}
                          title={note.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            note.pinned
                              ? 'text-blue-800 bg-blue-100'
                              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(note)}
                          aria-label="Notu düzenle"
                          title="Düzenle"
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label="Notu sil"
                          title="Sil"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {note.content && (
                      <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap leading-relaxed">
                        {note.content}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
