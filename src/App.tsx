import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ExternalLink,
  FolderArchive,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { ArchiveView } from './components/ArchiveView';
import { ClockCalendarWidget } from './components/ClockCalendarWidget';
import { GamesView } from './components/GamesView';
import { LoginScreen } from './components/LoginScreen';
import { NotesPanel } from './components/NotesPanel';
import { StudentTrackerView } from './components/StudentTrackerView';
import {
  ArchiveImage,
  NavSection,
  StudentSheetData,
  TeacherGame,
  TeacherLinks,
  TeacherNote,
} from './types';
import {
  DEFAULT_STUDENT_DATA,
  deleteArchiveImage,
  fetchInitialStudentData,
  formatLocalDateKey,
  getAuthState,
  loadArchiveImages,
  loadGames,
  loadLinks,
  loadNotes,
  normalizeExternalUrl,
  saveArchiveImage,
  saveGames,
  saveLinks,
  saveNotes,
  saveStudentData,
  setAuthState,
} from './utils/storage';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => getAuthState());
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatLocalDateKey(new Date())
  );
  const [notes, setNotes] = useState<TeacherNote[]>(() => loadNotes());
  const [studentData, setStudentData] = useState<StudentSheetData>(DEFAULT_STUDENT_DATA);
  const [archiveImages, setArchiveImages] = useState<ArchiveImage[]>([]);
  const [games, setGames] = useState<TeacherGame[]>(() => loadGames());
  const [links, setLinks] = useState<TeacherLinks>(() => loadLinks());
  const [headerTime, setHeaderTime] = useState<string>(() =>
    new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  );

  // Load initial CSV student data & IndexedDB archive images after auth
  useEffect(() => {
    if (!isAuthenticated) return;

    fetchInitialStudentData().then((loaded) => {
      setStudentData(loaded);
    });

    loadArchiveImages().then((imgs) => {
      setArchiveImages(imgs);
    });
  }, [isAuthenticated]);

  // Keep header clock updated
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeaderTime(
        new Date().toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLoginSuccess = () => {
    setAuthState(true);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setAuthState(false);
    setIsAuthenticated(false);
    setActiveSection('overview');
  };

  const handleAddNote = (
    draft: Omit<TeacherNote, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const now = Date.now();
    const newNote: TeacherNote = {
      ...draft,
      id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now,
      updatedAt: now,
    };
    const next = [newNote, ...notes];
    setNotes(next);
    saveNotes(next);
  };

  const handleUpdateNote = (
    id: string,
    updates: Partial<Omit<TeacherNote, 'id' | 'createdAt'>>
  ) => {
    const next = notes.map((note) =>
      note.id === id ? { ...note, ...updates, updatedAt: Date.now() } : note
    );
    setNotes(next);
    saveNotes(next);
  };

  const handleDeleteNote = (id: string) => {
    const next = notes.filter((note) => note.id !== id);
    setNotes(next);
    saveNotes(next);
  };

  const handleStudentDataChange = (next: StudentSheetData) => {
    setStudentData(next);
    saveStudentData(next);
  };

  const handleAddArchiveImages = async (newImages: ArchiveImage[]) => {
    for (const img of newImages) {
      try {
        await saveArchiveImage(img);
      } catch {
        // Fallback already in state
      }
    }
    setArchiveImages((prev) => [...newImages, ...prev]);
  };

  const handleDeleteArchiveImage = async (id: string) => {
    try {
      await deleteArchiveImage(id);
    } catch {
      // Ignore DB error
    }
    setArchiveImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleSaveStudentTrackerUrl = (url: string) => {
    const next = { ...links, studentTrackerUrl: url };
    setLinks(next);
    saveLinks(next);
  };

  const handleSaveArchiveFolderUrl = (url: string) => {
    const next = { ...links, archiveFolderUrl: url };
    setLinks(next);
    saveLinks(next);
  };

  const handleAddGame = (draft: Omit<TeacherGame, 'id' | 'addedAt'>) => {
    const newGame: TeacherGame = {
      ...draft,
      id: `game-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      addedAt: Date.now(),
    };
    const next = [...games, newGame];
    setGames(next);
    saveGames(next);
  };

  const handleDeleteGame = (id: string) => {
    const next = games.filter((g) => g.id !== id);
    setGames(next);
    saveGames(next);
  };

  const noteCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const note of notes) {
      if (note.date) {
        counts[note.date] = (counts[note.date] || 0) + 1;
      }
    }
    return counts;
  }, [notes]);

  if (!isAuthenticated) {
    return <LoginScreen onSuccess={handleLoginSuccess} />;
  }

  const sectionMeta: Record<NavSection, { title: string; subtitle: string }> = {
    overview: {
      title: 'Genel Bakış',
      subtitle: 'Saat, takvim, ders notları ve hızlı erişim alanı',
    },
    students: {
      title: 'Öğrenci Takip',
      subtitle: 'Sınıf değerlendirme çizelgesi ve harici takip bağlantısı',
    },
    archive: {
      title: 'Arşivim',
      subtitle: 'Yapay Zeka Paylaşımlarım ve görsel klasörü',
    },
    games: {
      title: 'Oyunlarım',
      subtitle: 'Dersler için hazırlanan etkileşimli eğitim oyunları',
    },
    notes: {
      title: 'Takvim ve Notlar',
      subtitle: 'Tarihe bağlı ders notları, ödevler ve hatırlatmalar',
    },
  };

  const studentLinkUrl = normalizeExternalUrl(links.studentTrackerUrl);
  const archiveLinkUrl = normalizeExternalUrl(links.archiveFolderUrl);

  const handleNavSelect = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[268px] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6">
          {/* Brand Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="font-display text-base font-semibold text-slate-900 whitespace-nowrap truncate">
                Burak Öğretmen
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Menüyü kapat"
              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-md lg:hidden cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Sidebar Navigation */}
          <nav aria-label="Ana menü" className="space-y-1.5">
            <button
              type="button"
              onClick={() => handleNavSelect('overview')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeSection === 'overview'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Genel Bakış</span>
            </button>

            {/* Student Tracking Prominent Left Button */}
            <div className="pt-2">
              <div className="px-3.5 pb-1.5 text-xs font-medium text-slate-400">
                Sınıf ve Dosyalar
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleNavSelect('students')}
                  className={`flex-1 flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeSection === 'students'
                      ? 'bg-blue-900 text-white'
                      : 'bg-blue-50 text-blue-950 hover:bg-blue-100'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Öğrenci Takip</span>
                </button>
                {studentLinkUrl && (
                  <a
                    href={studentLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Öğrenci Takip Harici Linkini Aç"
                    aria-label="Öğrenci Takip Harici Linkini Aç"
                    className="p-2.5 text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>

            {/* Archive Prominent Left Button */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleNavSelect('archive')}
                className={`flex-1 flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeSection === 'archive'
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FolderArchive className="w-4 h-4 shrink-0" />
                <span>Arşivim</span>
              </button>
              {archiveLinkUrl && (
                <a
                  href={archiveLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Arşiv Klasör Linkini Aç"
                  aria-label="Arşiv Klasör Linkini Aç"
                  className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            {/* Games Prominent Left Button */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleNavSelect('games')}
                className={`flex-1 flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeSection === 'games'
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span>Oyunlarım</span>
              </button>
              {games[0]?.url && (
                <a
                  href={games[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${games[0].title} — Aç`}
                  aria-label={`${games[0].title} — Aç`}
                  className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNavSelect('notes')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeSection === 'notes'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span>Takvim ve Notlar</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="px-2 flex items-center justify-between text-xs text-slate-500">
            <span>Aktif Hesap</span>
            <span className="font-medium text-slate-800">Burak</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menüyü aç"
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg lg:hidden shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-semibold text-slate-900 truncate">
                {sectionMeta[activeSection].title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {sectionMeta[activeSection].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline font-mono tabular-nums text-sm font-medium text-slate-600 whitespace-nowrap">
              {headerTime}
            </span>
            <button
              type="button"
              onClick={() => handleNavSelect('notes')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Not</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* Primary 2-Column Split: Clock/Calendar + Notes */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-5">
                  <ClockCalendarWidget
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    noteCountsByDate={noteCountsByDate}
                    compact
                  />
                </div>
                <div className="xl:col-span-7">
                  <NotesPanel
                    notes={notes}
                    selectedDate={selectedDate}
                    onAddNote={handleAddNote}
                    onUpdateNote={handleUpdateNote}
                    onDeleteNote={handleDeleteNote}
                    compact
                  />
                </div>
              </div>

              {/* Secondary Quick Access Row: Student Tracker + Archive + Games */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Student Tracker Summary */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        Öğrenci Takip
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {studentData.rows.length} öğrenci
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      Kayıtlı öğrenciler:{' '}
                      <span className="text-slate-800 font-medium">
                        {studentData.rows.map((r) => r.name).join(', ')}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => handleNavSelect('students')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Çizelgeyi Aç</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {studentLinkUrl && (
                      <a
                        href={studentLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Harici Linki Aç</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Archive Summary */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        Arşivim — Yapay Zeka Paylaşımlarım
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {archiveImages.length} görsel
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      Oluşturduğunuz görselleri saklayın veya harici arşiv klasörünüze doğrudan erişin.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => handleNavSelect('archive')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Arşivi Görüntüle</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {archiveLinkUrl && (
                      <a
                        href={archiveLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Klasör Linkini Aç</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Games Summary */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        Oyunlarım
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {games.length} oyun
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      Son eklenen:{' '}
                      <span className="text-slate-800 font-medium">
                        {games[games.length - 1]?.title || 'Henüz oyun yok'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => handleNavSelect('games')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Oyunları Aç</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {games[0]?.url && (
                      <a
                        href={games[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>İlk Oyunu Başlat</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'students' && (
            <StudentTrackerView
              data={studentData}
              onChangeData={handleStudentDataChange}
              externalUrl={links.studentTrackerUrl}
              onSaveExternalUrl={handleSaveStudentTrackerUrl}
            />
          )}

          {activeSection === 'archive' && (
            <ArchiveView
              images={archiveImages}
              onAddImages={handleAddArchiveImages}
              onDeleteImage={handleDeleteArchiveImage}
              externalFolderUrl={links.archiveFolderUrl}
              onSaveExternalFolderUrl={handleSaveArchiveFolderUrl}
            />
          )}

          {activeSection === 'games' && (
            <GamesView
              games={games}
              onAddGame={handleAddGame}
              onDeleteGame={handleDeleteGame}
            />
          )}

          {activeSection === 'notes' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <ClockCalendarWidget
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  noteCountsByDate={noteCountsByDate}
                />
              </div>
              <div className="xl:col-span-7">
                <NotesPanel
                  notes={notes}
                  selectedDate={selectedDate}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
