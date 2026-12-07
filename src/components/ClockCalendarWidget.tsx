import React, { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { formatLocalDateKey } from '../utils/storage';

interface ClockCalendarWidgetProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  noteCountsByDate: Record<string, number>;
  compact?: boolean;
}

const WEEKDAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export const ClockCalendarWidget: React.FC<ClockCalendarWidgetProps> = ({
  selectedDate,
  onSelectDate,
  noteCountsByDate,
  compact = false,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayKey = formatLocalDateKey(now);

  const timeFormatted = useMemo(() => {
    return now.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  }, [now]);

  const dateFormatted = useMemo(() => {
    return now.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    });
  }, [now]);

  const monthTitle = useMemo(() => {
    return viewMonth.toLocaleDateString('tr-TR', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewMonth]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalDays = lastDay.getDate();

    const cells: Array<{ dateKey: string | null; dayNumber: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateKey: null, dayNumber: null });
    }
    for (let day = 1; day <= totalDays; day++) {
      const cellDate = new Date(year, month, day);
      cells.push({
        dateKey: formatLocalDateKey(cellDate),
        dayNumber: day,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateKey: null, dayNumber: null });
    }
    return cells;
  }, [viewMonth]);

  const handlePrevMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleGoToday = () => {
    const current = new Date();
    setViewMonth(new Date(current.getFullYear(), current.getMonth(), 1));
    onSelectDate(formatLocalDateKey(current));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-6">
      {/* Live Clock Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <Clock className="w-3.5 h-3.5 text-blue-800" />
            <span>Canlı Saat ve Tarih</span>
          </div>
          <div className="font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            {timeFormatted}
          </div>
          <p className="text-sm text-slate-600 mt-1 capitalize">{dateFormatted}</p>
        </div>

        <button
          type="button"
          onClick={handleGoToday}
          className="self-start sm:self-center px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Bugüne Dön
        </button>
      </div>

      {/* Monthly Calendar Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-slate-500" />
            <h3 className="font-display text-base font-semibold text-slate-900 capitalize">
              {monthTitle}
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Önceki ay"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Sonraki ay"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1.5">
          {WEEKDAYS_TR.map((dayName) => (
            <div
              key={dayName}
              className="text-center text-xs font-medium text-slate-500 py-1.5"
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, index) => {
            if (!cell.dateKey || cell.dayNumber === null) {
              return <div key={`empty-${index}`} className={compact ? 'h-9' : 'h-10'} />;
            }

            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDate;
            const noteCount = noteCountsByDate[cell.dateKey] || 0;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onSelectDate(cell.dateKey!)}
                className={`relative ${
                  compact ? 'h-9' : 'h-10'
                } rounded-lg flex flex-col items-center justify-center text-sm font-mono tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-800 ${
                  isSelected
                    ? 'bg-blue-900 text-white font-semibold'
                    : isToday
                    ? 'bg-blue-50 text-blue-900 font-semibold border border-blue-200'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                aria-label={`${cell.dayNumber} ${monthTitle}${noteCount > 0 ? `, ${noteCount} not` : ''}`}
              >
                <span>{cell.dayNumber}</span>
                {noteCount > 0 && (
                  <span
                    className={`w-4 h-0.5 rounded-full mt-0.5 ${
                      isSelected ? 'bg-blue-200' : 'bg-blue-700'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
