import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gamepad2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { TeacherGame } from '../types';
import { normalizeExternalUrl } from '../utils/storage';

interface GamesViewProps {
  games: TeacherGame[];
  onAddGame: (game: Omit<TeacherGame, 'id' | 'addedAt'>) => void;
  onDeleteGame: (id: string) => void;
}

export const GamesView: React.FC<GamesViewProps> = ({
  games,
  onAddGame,
  onDeleteGame,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q)
    );
  }, [games, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const normalizedUrl = normalizeExternalUrl(url);
    if (!cleanTitle || !normalizedUrl) return;

    onAddGame({
      title: cleanTitle,
      url: normalizedUrl,
      subject: subject.trim() || 'Eğitim Oyunu',
      description: description.trim() || undefined,
    });

    setTitle('');
    setUrl('');
    setSubject('');
    setDescription('');
    setShowAddForm(false);
  };

  const handleCopyLink = async (game: TeacherGame) => {
    try {
      await navigator.clipboard.writeText(game.url);
      setCopiedId(game.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Oyunlarım
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Dersleriniz için hazırladığınız eğitim oyunlarına buradan tek tıkla ulaşabilir ve yenilerini ekleyebilirsiniz.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddForm ? 'Formu Kapat' : 'Yeni Oyun Ekle'}</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-5 pt-5 border-t border-slate-100 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Oyun adı (örn. Algoritma Bulmacası)"
                className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800"
              />
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ders / Konu (örn. Programlama)"
                className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800"
              />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Oyun bağlantısı (https://...)"
                className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Kısa açıklama (isteğe bağlı)"
                className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800"
              />
              <button
                type="submit"
                disabled={!title.trim() || !url.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Oyunu Kaydet</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Games List Container */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Oyunlarda ara..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-800"
            />
          </div>

          <span className="text-xs font-mono tabular-nums text-slate-500">
            {filteredGames.length} kayıtlı oyun
          </span>
        </div>

        {filteredGames.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">Eşleşen oyun bulunamadı</p>
            <p className="text-xs text-slate-500 mt-1">
              Arama terimini değiştirebilir veya yeni oyun ekleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredGames.map((game, index) => {
              let hostname = '';
              try {
                hostname = new URL(game.url).hostname;
              } catch {
                hostname = game.url;
              }

              return (
                <div
                  key={game.id}
                  className="border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                          <Gamepad2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                            {game.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
                            <span className="font-mono tabular-nums">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700">{game.subject}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px]">{hostname}</span>
                          </div>
                        </div>
                      </div>

                      {!game.isDefault && (
                        <button
                          type="button"
                          onClick={() => onDeleteGame(game.id)}
                          aria-label={`${game.title} sil`}
                          title="Oyunu sil"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {game.description && (
                      <p className="text-sm text-slate-600 leading-relaxed pt-1">
                        {game.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
                    <a
                      href={game.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Oyunu Aç</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopyLink(game)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === game.id ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-700" />
                          <span className="text-emerald-700">Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Linki Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
