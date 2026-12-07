export type NavSection = 'overview' | 'students' | 'archive' | 'games' | 'notes';

export type NoteCategory = 'Ders Notu' | 'Toplantı' | 'Ödev' | 'Hatırlatma';

export interface TeacherNote {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  date: string; // YYYY-MM-DD
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StudentRow {
  id: string;
  name: string;
  cells: Record<string, string>;
}

export interface StudentSheetData {
  columns: string[];
  rows: StudentRow[];
}

export type ArchiveCategory = 'Ders Materyali' | 'Yapay Zeka' | 'Etkinlik' | 'Diğer';

export interface ArchiveImage {
  id: string;
  title: string;
  category: ArchiveCategory;
  dataUrl: string;
  fileName: string;
  sizeBytes: number;
  addedAt: number;
}

export interface TeacherLinks {
  studentTrackerUrl: string;
  archiveFolderUrl: string;
}

export interface TeacherGame {
  id: string;
  title: string;
  url: string;
  subject: string;
  description?: string;
  addedAt: number;
  isDefault?: boolean;
}
