import {
  ArchiveImage,
  StudentRow,
  StudentSheetData,
  TeacherGame,
  TeacherLinks,
  TeacherNote,
} from '../types';

const AUTH_STORAGE_KEY = 'burak_teacher_auth_v1';
const NOTES_STORAGE_KEY = 'burak_teacher_notes_v1';
const STUDENTS_STORAGE_KEY = 'burak_teacher_students_v1';
const LINKS_STORAGE_KEY = 'burak_teacher_links_v1';
const GAMES_STORAGE_KEY = 'burak_teacher_games_v1';

export const DEFAULT_GAMES: TeacherGame[] = [
  {
    id: 'game-programlama-temelleri',
    title: 'Programlama Temelleri Eğitim Oyunu',
    url: 'https://canvawebsitesi.my.canva.site/programlama-temelleri-e-itim-oyunu',
    subject: 'Programlama Temelleri',
    description: 'Canva üzerinde hazırlanmış etkileşimli Programlama Temelleri eğitim oyunu.',
    addedAt: 1765116000000,
    isDefault: true,
  },
];

export const STUDENT_CSV_ASSET_PATH = './assets/aistudio/__renci_Takip_94d31a30';
export const ARCHIVE_ASSET_PATH = './assets/aistudio/Yapay_Zke_a_Payla__mlar_m_f1945cd6';

export const DEFAULT_STUDENT_DATA: StudentSheetData = {
  columns: ['1', '2', '3', '4', '5'],
  rows: [
    { id: 'stu-1', name: 'AHMET', cells: {} },
    { id: 'stu-2', name: 'MEHMET', cells: {} },
    { id: 'stu-3', name: 'ALİ', cells: {} },
    { id: 'stu-4', name: 'AYSE', cells: {} },
  ],
};

export function validateCredentials(username: string, password: string): boolean {
  return username.trim().toLocaleLowerCase('tr-TR') === 'burak' && password === '12345';
}

export function getAuthState(): boolean {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY) === 'authenticated';
  } catch {
    return false;
  }
}

export function setAuthState(authenticated: boolean): void {
  try {
    if (authenticated) {
      localStorage.setItem(AUTH_STORAGE_KEY, 'authenticated');
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadNotes(): TeacherNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNotes(notes: TeacherNote[]): void {
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLinks(): TeacherLinks {
  try {
    const raw = localStorage.getItem(LINKS_STORAGE_KEY);
    if (!raw) {
      return { studentTrackerUrl: '', archiveFolderUrl: '' };
    }
    const parsed = JSON.parse(raw);
    return {
      studentTrackerUrl: typeof parsed?.studentTrackerUrl === 'string' ? parsed.studentTrackerUrl : '',
      archiveFolderUrl: typeof parsed?.archiveFolderUrl === 'string' ? parsed.archiveFolderUrl : '',
    };
  } catch {
    return { studentTrackerUrl: '', archiveFolderUrl: '' };
  }
}

export function saveLinks(links: TeacherLinks): void {
  try {
    localStorage.setItem(LINKS_STORAGE_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage errors
  }
}

export function parseStudentCsv(csvText: string): StudentSheetData {
  const lines = csvText
    .replace(/\uFEFF/g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return DEFAULT_STUDENT_DATA;
  }

  const headerParts = lines[0].split(',').map((cell) => cell.trim());
  const columns = headerParts.slice(1).filter((col) => col.length > 0);
  const resolvedColumns = columns.length > 0 ? columns : DEFAULT_STUDENT_DATA.columns;

  const rows: StudentRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((cell) => cell.trim());
    const name = parts[0];
    if (!name) continue;
    const cells: Record<string, string> = {};
    resolvedColumns.forEach((col, idx) => {
      const val = parts[idx + 1] ?? '';
      if (val) {
        cells[col] = val;
      }
    });
    rows.push({
      id: `stu-${i}-${name.toLowerCase()}`,
      name,
      cells,
    });
  }

  return rows.length > 0 ? { columns: resolvedColumns, rows } : DEFAULT_STUDENT_DATA;
}

export function loadSavedStudentData(): StudentSheetData | null {
  try {
    const raw = localStorage.getItem(STUDENTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.columns) && Array.isArray(parsed?.rows)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStudentData(data: StudentSheetData): void {
  try {
    localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchInitialStudentData(): Promise<StudentSheetData> {
  const saved = loadSavedStudentData();
  if (saved) return saved;

  try {
    const response = await fetch(STUDENT_CSV_ASSET_PATH);
    if (!response.ok) return DEFAULT_STUDENT_DATA;
    const text = await response.text();
    const parsed = parseStudentCsv(text);
    saveStudentData(parsed);
    return parsed;
  } catch {
    return DEFAULT_STUDENT_DATA;
  }
}

// IndexedDB storage for image archive
const DB_NAME = 'burak_teacher_archive_db';
const DB_VERSION = 1;
const STORE_NAME = 'images';

function openArchiveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadArchiveImages(): Promise<ArchiveImage[]> {
  try {
    const db = await openArchiveDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as ArchiveImage[]) || [];
        items.sort((a, b) => b.addedAt - a.addedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveArchiveImage(image: ArchiveImage): Promise<void> {
  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(image);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function deleteArchiveImage(id: string): Promise<void> {
  const db = await openArchiveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function normalizeExternalUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadGames(): TeacherGame[] {
  try {
    const raw = localStorage.getItem(GAMES_STORAGE_KEY);
    if (!raw) return DEFAULT_GAMES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_GAMES;

    // Ensure all built-in default games remain present
    const existingIds = new Set(parsed.map((g: TeacherGame) => g.id));
    const merged = [...parsed];
    for (const def of DEFAULT_GAMES) {
      if (!existingIds.has(def.id)) {
        merged.unshift(def);
      }
    }
    return merged;
  } catch {
    return DEFAULT_GAMES;
  }
}

export function saveGames(games: TeacherGame[]): void {
  try {
    localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(games));
  } catch {
    // Ignore storage errors
  }
}
