import React from 'react';
import { JournalEntry, Language } from '../types';
import { Battery, Moon, ChevronRight, Calendar } from 'lucide-react';
import { getTexts } from '../utils/translations';

interface HistoryListProps {
  entries: JournalEntry[];
  onSelect: (entry: JournalEntry) => void;
  language: Language;
}

export const HistoryList: React.FC<HistoryListProps> = ({ entries, onSelect, language }) => {
  const t = getTexts(language);

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500 p-10">
        <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mb-4">
          <Calendar size={24} className="opacity-50" />
        </div>
        <p>{t.history.noEntries}</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto w-full animate-fade-in pb-20">
      <div className="mb-8">
        <h2 className="text-3xl font-light text-zinc-100 mb-2">{t.history.title}</h2>
        <p className="text-zinc-500">{t.history.subtitle}</p>
      </div>

      <div className="grid gap-4">
        {entries.map((entry) => (
          <div 
            key={entry.id}
            onClick={() => onSelect(entry)}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl p-5 cursor-pointer transition-all hover:scale-[1.01] hover:shadow-lg group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                 <div className="h-10 w-10 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400 font-mono text-xs text-center leading-tight">
                    {new Date(entry.date).getDate()}<br/>
                    {new Date(entry.date).toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US', { month: 'short' })}
                 </div>
                 <div>
                    <h3 className="text-zinc-200 font-medium">{entry.date}</h3>
                    <p className="text-zinc-500 text-xs truncate max-w-[200px] md:max-w-md">
                        {entry.moodSummary.overall}
                    </p>
                 </div>
              </div>
              <ChevronRight className="text-zinc-600 group-hover:text-indigo-400 transition-colors" />
            </div>

            <div className="flex gap-4">
              <div className="flex items-center gap-1.5 bg-zinc-950/50 px-3 py-1.5 rounded-md border border-zinc-800/50">
                <Battery size={14} className={entry.efficiencyScore > 80 ? 'text-emerald-400' : 'text-yellow-500'} />
                <span className="text-sm font-medium text-zinc-300">{entry.efficiencyScore}%</span>
              </div>
              <div className="flex items-center gap-1.5 bg-zinc-950/50 px-3 py-1.5 rounded-md border border-zinc-800/50">
                <Moon size={14} className="text-indigo-400" />
                <span className="text-sm font-medium text-zinc-300">{entry.sleepDuration}h</span>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-zinc-800/50">
                <p className="text-zinc-400 text-sm line-clamp-2 italic font-light">
                    "{entry.reflection}"
                </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};