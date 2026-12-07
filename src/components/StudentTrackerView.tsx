import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Link2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { StudentSheetData } from '../types';
import {
  normalizeExternalUrl,
  parseStudentCsv,
  STUDENT_CSV_ASSET_PATH,
} from '../utils/storage';

interface StudentTrackerViewProps {
  data: StudentSheetData;
  onChangeData: (next: StudentSheetData) => void;
  externalUrl: string;
  onSaveExternalUrl: (url: string) => void;
}

export const StudentTrackerView: React.FC<StudentTrackerViewProps> = ({
  data,
  onChangeData,
  externalUrl,
  onSaveExternalUrl,
}) => {
  const [search, setSearch] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newColumnLabel, setNewColumnLabel] = useState('');
  const [editingLink, setEditingLink] = useState(!externalUrl);
  const [linkDraft, setLinkDraft] = useState(externalUrl);
  const [linkSavedFeedback, setLinkSavedFeedback] = useState(false);

  const normalizedExternalUrl = normalizeExternalUrl(externalUrl);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.rows;
    return data.rows.filter((row) => row.name.toLowerCase().includes(q));
  }, [data.rows, search]);

  const handleCellChange = (rowId: string, col: string, value: string) => {
    onChangeData({
      ...data,
      rows: data.rows.map((row) =>
        row.id === rowId
          ? { ...row, cells: { ...row.cells, [col]: value } }
          : row
      ),
    });
  };

  const handleQuickMarkCycle = (rowId: string, col: string, current: string) => {
    const sequence = ['', '+', '-', 'G'];
    const currentIndex = sequence.indexOf(current);
    const nextVal =
      currentIndex === -1 ? '+' : sequence[(currentIndex + 1) % sequence.length];
    handleCellChange(rowId, col, nextVal);
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newStudentName.trim().toLocaleUpperCase('tr-TR');
    if (!clean) return;
    onChangeData({
      ...data,
      rows: [
        ...data.rows,
        {
          id: `stu-${Date.now()}`,
          name: clean,
          cells: {},
        },
      ],
    });
    setNewStudentName('');
  };

  const handleDeleteStudent = (rowId: string) => {
    onChangeData({
      ...data,
      rows: data.rows.filter((row) => row.id !== rowId),
    });
  };

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newColumnLabel.trim() || String(data.columns.length + 1);
    if (data.columns.includes(label)) return;
    onChangeData({
      ...data,
      columns: [...data.columns, label],
    });
    setNewColumnLabel('');
  };

  const handleResetFromAttachedFile = async () => {
    try {
      const response = await fetch(STUDENT_CSV_ASSET_PATH);
      if (response.ok) {
        const text = await response.text();
        onChangeData(parseStudentCsv(text));
      }
    } catch {
      // Ignore fetch errors
    }
  };

  const handleDownloadCsv = () => {
    const header = ['AD SOYAD', ...data.columns].join(',');
    const lines = data.rows.map((row) => {
      const vals = data.columns.map((col) => {
        const cell = row.cells[col] ?? '';
        return cell.includes(',') ? `"${cell}"` : cell;
      });
      return [row.name, ...vals].join(',');
    });
    const csvContent = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Ogrenci_Takip.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeExternalUrl(linkDraft);
    onSaveExternalUrl(normalized);
    setLinkDraft(normalized);
    setEditingLink(false);
    setLinkSavedFeedback(true);
    window.setTimeout(() => setLinkSavedFeedback(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Link Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Öğrenci Takip Çizelgesi
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Gönderdiğiniz Öğrenci Takip tablosu yüklendi. Hücrelere doğrudan not yazabilir veya hızlı işaret butonlarını kullanabilirsiniz.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {normalizedExternalUrl && (
              <a
                href={normalizedExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Takip Linkini Aç</span>
              </a>
            )}

            <a
              href={STUDENT_CSV_ASSET_PATH}
              download="Ogrenci_Takip.csv"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Orijinal Dosya</span>
            </a>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Güncel CSV İndir</span>
            </button>

            <button
              type="button"
              onClick={() => setEditingLink((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
              <span>{normalizedExternalUrl ? 'Linki Düzenle' : 'Harici Link Ekle'}</span>
            </button>
          </div>
        </div>

        {/* External URL Bar */}
        {editingLink && (
          <form
            onSubmit={handleSaveUrl}
            className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="flex-1">
              <label htmlFor="student-external-link" className="sr-only">
                Harici Öğrenci Takip Bağlantısı (Google Sheets / Drive)
              </label>
              <input
                id="student-external-link"
                type="url"
                value={linkDraft}
                onChange={(e) => setLinkDraft(e.target.value)}
                placeholder="Google E-Tablolar veya Drive bağlantınızı buraya yapıştırın (https://...)"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Bağlantıyı Kaydet</span>
              </button>
              {normalizedExternalUrl && (
                <button
                  type="button"
                  onClick={() => setEditingLink(false)}
                  className="px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Kapat
                </button>
              )}
            </div>
          </form>
        )}

        {linkSavedFeedback && (
          <p className="mt-3 text-xs font-medium text-emerald-700">
            Takip bağlantısı kaydedildi. Artık sol menüden ve yukarıdaki butondan tek tıkla açabilirsiniz.
          </p>
        )}
      </div>

      {/* Controls & Interactive Spreadsheet */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Öğrenci ara..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-800"
              />
            </div>

            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {filteredRows.length} öğrenci · {data.columns.length} değerlendirme sütunu
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form onSubmit={handleAddStudent} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                placeholder="Yeni öğrenci adı"
                className="w-40 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-800"
              />
              <button
                type="submit"
                disabled={!newStudentName.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Öğrenci Ekle</span>
              </button>
            </form>

            <form onSubmit={handleAddColumn} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newColumnLabel}
                onChange={(e) => setNewColumnLabel(e.target.value)}
                placeholder={`Sütun (${data.columns.length + 1})`}
                className="w-28 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-800"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Sütun</span>
              </button>
            </form>

            <button
              type="button"
              onClick={handleResetFromAttachedFile}
              title="Ekli CSV dosyasındaki ilk haline döndür"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Dosyadan Yenile</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="py-3 pl-5 pr-3 text-xs font-semibold text-slate-500 w-12 font-mono tabular-nums">
                  #
                </th>
                <th className="py-3 px-4 text-xs font-semibold text-slate-700 min-w-[180px]">
                  AD SOYAD
                </th>
                {data.columns.map((col) => (
                  <th
                    key={col}
                    className="py-3 px-3 text-center text-xs font-semibold text-slate-700 font-mono tabular-nums min-w-[100px]"
                  >
                    {col}
                  </th>
                ))}
                <th className="py-3 px-4 text-right text-xs font-semibold text-slate-500 min-w-[90px]">
                  Dolu
                </th>
                <th className="py-3 pr-5 pl-2 w-12" aria-label="İşlem" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={data.columns.length + 4}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    Arama kriterine uygun öğrenci bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const filledCount = data.columns.filter(
                    (c) => (row.cells[c] || '').trim().length > 0
                  ).length;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors group">
                      <td className="py-2.5 pl-5 pr-3 text-xs font-mono tabular-nums text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 text-sm font-medium text-slate-900">
                        {row.name}
                      </td>
                      {data.columns.map((col) => {
                        const val = row.cells[col] ?? '';
                        const isPlus = val === '+';
                        const isMinus = val === '-';
                        const isAbsent = val.toUpperCase() === 'G';

                        return (
                          <td key={col} className="py-2 px-2">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={val}
                                onChange={(e) => handleCellChange(row.id, col, e.target.value)}
                                placeholder="—"
                                aria-label={`${row.name} ${col}. sütun`}
                                className={`w-full px-2 py-1.5 text-center text-sm font-mono tabular-nums rounded-md border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-800 ${
                                  isPlus
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold'
                                    : isMinus
                                    ? 'bg-amber-50 border-amber-200 text-amber-800 font-semibold'
                                    : isAbsent
                                    ? 'bg-red-50 border-red-200 text-red-700 font-semibold'
                                    : 'bg-white border-slate-200 text-slate-900'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => handleQuickMarkCycle(row.id, col, val)}
                                title="Hızlı işaretle (+ / - / G / Temizle)"
                                aria-label="Hızlı işaretle"
                                className="px-1.5 py-1.5 text-xs font-mono text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer shrink-0"
                              >
                                •
                              </button>
                            </div>
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-4 text-right text-xs font-mono tabular-nums text-slate-600">
                        {filledCount}/{data.columns.length}
                      </td>
                      <td className="py-2.5 pr-5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteStudent(row.id)}
                          aria-label={`${row.name} kaydını sil`}
                          title="Öğrenciyi sil"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span>Hızlı işaret rehberi:</span>
          <span className="font-mono text-emerald-700 font-medium">+ Tamam / Katıldı</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-amber-700 font-medium">- Eksik</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-red-700 font-medium">G Gelmedi</span>
          <span aria-hidden="true">·</span>
          <span>veya doğrudan puan yazabilirsiniz.</span>
        </div>
      </div>
    </div>
  );
};
