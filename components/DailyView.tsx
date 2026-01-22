import React, { useRef, useState } from 'react';
import { JournalEntry, Language } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Clock, Moon, Battery, Brain, Lightbulb, FileText, Download, Loader2, Smile } from 'lucide-react';
import html2canvas from 'html2canvas';
import { getTexts } from '../utils/translations';

interface DailyViewProps {
  entry: JournalEntry;
  language: Language;
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#71717a'];

export const DailyView: React.FC<DailyViewProps> = ({ entry, language }) => {
  const chartData = Object.entries(entry.timeDistribution).map(([name, value]) => ({ name, value }));
  const contentRef = useRef<HTMLDivElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const t = getTexts(language);

  const handleScreenshot = async () => {
    if (!contentRef.current) return;
    setIsCapturing(true);

    try {
      // Small delay to ensure UI is stable
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(contentRef.current, {
        backgroundColor: '#18181b', // Force dark background
        scale: 2, // High resolution
        useCORS: true,
        logging: false,
      });

      const image = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.href = image;
      link.download = `Era6_Journal_${entry.date.replace(/\//g, '-')}.png`;
      link.click();
    } catch (err) {
      console.error("Screenshot failed", err);
      alert("Failed to create image.");
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div className="relative h-full flex flex-col">
       {/* Floating Action Button for Screenshot */}
       <div className="absolute top-0 right-6 z-10">
          <button 
            onClick={handleScreenshot}
            disabled={isCapturing}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-lg transition-all text-sm font-medium disabled:opacity-50"
          >
            {isCapturing ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {isCapturing ? t.daily.saving : t.daily.saveImage}
          </button>
       </div>

      <div className="overflow-y-auto max-h-screen pb-20 custom-scrollbar">
        {/* Capture Area Wrapper */}
        <div ref={contentRef} className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 bg-[#18181b] min-h-screen">
          
          {/* Header Stats */}
          <div className="lg:col-span-3 mb-2">
            <h2 className="text-2xl font-light text-zinc-100 mb-1">{t.daily.title}</h2>
            <p className="text-zinc-500 text-sm mb-6">{entry.date}</p>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              {/* Efficiency Card */}
              <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 flex flex-col items-center justify-center min-h-[140px]">
                <span className="text-zinc-500 text-xs font-medium uppercase tracking-widest mb-3">{t.daily.efficiency}</span>
                <div className="flex items-center gap-3 text-3xl font-bold text-emerald-400">
                  <Battery size={28} className="fill-emerald-400/20" />
                  {entry.efficiencyScore}%
                </div>
              </div>

              {/* Sleep Card */}
              <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 flex flex-col items-center justify-center min-h-[140px]">
                <span className="text-zinc-500 text-xs font-medium uppercase tracking-widest mb-3">{t.daily.sleep}</span>
                <div className="flex items-center gap-3 text-3xl font-bold text-indigo-400">
                  <Moon size={28} className="fill-indigo-400/20" />
                  {entry.sleepDuration}h
                </div>
              </div>

              {/* Mood Overview Card */}
              <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 col-span-1 md:col-span-2 flex flex-col items-center min-h-[140px]">
                <span className="text-zinc-500 text-xs font-medium uppercase tracking-widest mb-4">{t.daily.mood}</span>
                <div className="flex flex-row items-center gap-6 w-full px-2 flex-1">
                    {entry.moodScore !== undefined && (
                        <div className="text-5xl font-black text-pink-500 shrink-0 tabular-nums tracking-tight">
                            {entry.moodScore}
                        </div>
                    )}
                    <div className="hidden sm:block w-px bg-zinc-800 h-12 shrink-0"></div>
                    <p className="text-zinc-200 text-sm leading-relaxed text-left flex-1">
                        {entry.moodSummary.overall}
                    </p>
                </div>
              </div>

            </div>
          </div>

          {/* Main Content: Timeline & Reflection */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
              <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Clock className="text-indigo-500" /> {t.daily.timeline}
              </h3>
              <div className="relative border-l border-zinc-700 ml-3 space-y-8">
                {entry.timeline.map((event, idx) => (
                  <div key={idx} className="relative pl-8">
                    <div className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-zinc-600 border border-zinc-900"></div>
                    <span className="text-xs font-mono text-zinc-500 mb-1 block">{event.time}</span>
                    <h4 className="text-zinc-200 font-medium">{event.activity}</h4>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] bg-zinc-800 text-zinc-400">
                      {event.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Brain className="text-pink-500" /> {t.daily.reflection}
              </h3>
              <div className="space-y-4">
                <div className="bg-zinc-950/50 p-4 rounded-lg">
                    <p className="text-sm text-zinc-400 mb-1">{t.daily.dailyReflection}</p>
                    <p className="text-zinc-200 leading-relaxed">{entry.reflection}</p>
                </div>
                <div className="bg-indigo-900/10 border border-indigo-500/20 p-4 rounded-lg">
                    <p className="text-sm text-indigo-400 mb-1">{t.daily.learnedToday}</p>
                    <p className="text-indigo-100 font-medium">{entry.learnedToday}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar: Distribution & Improvements */}
          <div className="space-y-6">
            <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 min-h-[300px]">
              <h3 className="text-lg font-semibold mb-4">{t.daily.timeDist}</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                      itemStyle={{ color: '#f4f4f5' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Lightbulb className="text-yellow-500" /> {t.daily.suggestions}
              </h3>
              <ul className="space-y-3">
                {entry.improvementSuggestions.map((suggestion, idx) => (
                  <li key={idx} className="flex gap-3 text-sm text-zinc-300">
                    <span className="text-zinc-600 font-bold">{idx + 1}.</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          </div>

           {/* Original Transcript Section (Moved to Bottom) */}
           <div className="lg:col-span-3 bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <FileText className="text-zinc-400" /> {t.daily.originalLog}
              </h3>
              <div className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50">
                <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                  {entry.transcript}
                </p>
              </div>
            </div>
            
             <div className="lg:col-span-3 text-center pt-8 opacity-30">
                <p className="text-xs text-zinc-500">{t.daily.generatedBy}</p>
            </div>
        </div>
      </div>
    </div>
  );
};