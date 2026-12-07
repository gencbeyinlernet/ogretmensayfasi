import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  FolderOpen,
  ImagePlus,
  Link2,
  Maximize2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ArchiveCategory, ArchiveImage } from '../types';
import { normalizeExternalUrl } from '../utils/storage';

interface ArchiveViewProps {
  images: ArchiveImage[];
  onAddImages: (newImages: ArchiveImage[]) => void;
  onDeleteImage: (id: string) => void;
  externalFolderUrl: string;
  onSaveExternalFolderUrl: (url: string) => void;
}

const ARCHIVE_CATEGORIES: ArchiveCategory[] = [
  'Yapay Zeka',
  'Ders Materyali',
  'Etkinlik',
  'Diğer',
];

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  images,
  onAddImages,
  onDeleteImage,
  externalFolderUrl,
  onSaveExternalFolderUrl,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ArchiveCategory | 'Tümü'>('Tümü');
  const [uploadCategory, setUploadCategory] = useState<ArchiveCategory>('Yapay Zeka');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [editingLink, setEditingLink] = useState(!externalFolderUrl);
  const [linkDraft, setLinkDraft] = useState(externalFolderUrl);
  const [linkSaved, setLinkSaved] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<ArchiveImage | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const normalizedFolderUrl = normalizeExternalUrl(externalFolderUrl);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const imageFiles = Array.from(fileList).filter((file) =>
      file.type.startsWith('image/')
    );
    if (imageFiles.length === 0) return;

    const readPromises = imageFiles.map(
      (file) =>
        new Promise<ArchiveImage>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
            resolve({
              id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              title: cleanTitle || 'Görsel',
              category: uploadCategory,
              dataUrl: String(reader.result || ''),
              fileName: file.name,
              sizeBytes: file.size,
              addedAt: Date.now(),
            });
          };
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        })
    );

    const created = await Promise.all(readPromises);
    onAddImages(created);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    await processFiles(e.dataTransfer.files);
  };

  const handleSaveFolderUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeExternalUrl(linkDraft);
    onSaveExternalFolderUrl(normalized);
    setLinkDraft(normalized);
    setEditingLink(false);
    setLinkSaved(true);
    window.setTimeout(() => setLinkSaved(false), 2000);
  };

  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return images.filter((img) => {
      if (selectedCategory !== 'Tümü' && img.category !== selectedCategory) return false;
      if (q) {
        return (
          img.title.toLowerCase().includes(q) ||
          img.fileName.toLowerCase().includes(q) ||
          img.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [images, selectedCategory, searchQuery]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Header & Folder Link Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Arşivim — Yapay Zeka Paylaşımlarım
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Oluşturduğunuz görselleri burada arşivleyin veya harici klasör bağlantınızı bağlayıp tek tıkla açın.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {normalizedFolderUrl && (
              <a
                href={normalizedFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Arşiv Klasörünü Aç</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setEditingLink((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
              <span>{normalizedFolderUrl ? 'Klasör Linkini Düzenle' : 'Klasör Linki Bağla'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Görsel Ekle</span>
            </button>
          </div>
        </div>

        {editingLink && (
          <form
            onSubmit={handleSaveFolderUrl}
            className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="flex-1">
              <label htmlFor="archive-folder-link" className="sr-only">
                Yapay Zeka Paylaşımlarım Klasör Bağlantısı
              </label>
              <input
                id="archive-folder-link"
                type="url"
                value={linkDraft}
                onChange={(e) => setLinkDraft(e.target.value)}
                placeholder="Yapay Zeka Paylaşımlarım Drive / klasör bağlantısını yapıştırın (https://...)"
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
              {normalizedFolderUrl && (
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

        {linkSaved && (
          <p className="mt-3 text-xs font-medium text-emerald-700">
            Arşiv klasör bağlantısı kaydedildi.
          </p>
        )}
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`bg-white border-2 border-dashed rounded-xl p-6 transition-colors flex flex-col sm:flex-row items-center justify-between gap-4 ${
          isDragging ? 'border-blue-700 bg-blue-50/40' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">
              Görselleri buraya sürükleyip bırakın veya bilgisayarınızdan seçin
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              PNG, JPG, WEBP ve SVG görseller tarayıcı arşivinizde kalıcı olarak saklanır.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as ArchiveCategory)}
            aria-label="Yüklenecek görsel kategorisi"
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
          >
            {ARCHIVE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Dosya Seç
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              processFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Filter & Gallery */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Arşivde görsel ara..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-800"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['Tümü', ...ARCHIVE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredImages.length === 0 ? (
          <div className="py-14 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">Arşivinizde henüz görsel yok</p>
            <p className="text-xs text-slate-500 mt-1">
              Oluşturduğunuz ders görsellerini yukarıdan yükleyebilir veya klasör linkinizi bağlayabilirsiniz.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredImages.map((img) => (
              <div
                key={img.id}
                className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden group">
                  <img
                    src={img.dataUrl}
                    alt={img.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxImage(img)}
                    aria-label={`${img.title} görselini büyüt`}
                    className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {img.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <span>{img.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatFileSize(img.sizeBytes)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={img.dataUrl}
                      download={img.fileName}
                      aria-label={`${img.title} indir`}
                      title="İndir"
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteImage(img.id)}
                      aria-label={`${img.title} sil`}
                      title="Sil"
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {lightboxImage.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {lightboxImage.category} · {formatFileSize(lightboxImage.sizeBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Önizlemeyi kapat"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-100 max-h-[75vh] flex items-center justify-center p-4">
              <img
                src={lightboxImage.dataUrl}
                alt={lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[68vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
