import React from 'react';
import { JournalEntry, Language } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { getTexts } from '../utils/translations';
import { BarChart3 } from 'lucide-react';

interface WeeklyViewProps {
  entries: JournalEntry[];
  language: Language;
}

export const WeeklyView: React.FC<WeeklyViewProps> = ({ entries, language }) => {
  const t = getTexts(language);

  // Filter last 7 entries and reverse so oldest is first for the chart (left to right time)
  // Assuming entries are stored newest first in App.tsx
  const relevantEntries = entries.slice(0, 7).reverse();
  
  const data = relevantEntries.map(e => ({
    name: e.date.includes('/') ? e.date.split('/').slice(0,2).join('/') : e.date.slice(0, 5), // Simple date format
    efficiency: e.efficiencyScore,
    sleep: e.sleepDuration,
    moodScore: e.moodScore !== undefined ? e.moodScore : null // Use null for missing data to show breaks
  }));

  // Empty State Check
  if (data.length === 0) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-4 p-6 text-center animate-fade-in">
              <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center shadow-inner">
                  <BarChart3 size={32} className="opacity-40" />
              </div>
              <div className="max-w-xs">
                 <h3 className="text-zinc-300 font-medium mb-1">{t.weekly.title}</h3>
                 <p className="text-sm">{t.weekly.noData}</p>
              </div>
          </div>
      );
  }

  const avgEfficiency = Math.round(data.reduce((acc, curr) => acc + curr.efficiency, 0) / data.length);
  const avgSleep = (data.reduce((acc, curr) => acc + curr.sleep, 0) / data.length).toFixed(1);

  return (
    <div className="p-6 space-y-8 max-h-screen overflow-y-auto pb-20 animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-light text-zinc-100">{t.weekly.title}</h2>
          <p className="text-zinc-500">{t.weekly.subtitle}</p>
        </div>
        <div className="flex gap-4">
            <div className="text-right">
                <p className="text-xs text-zinc-500 uppercase">{t.weekly.avgEfficiency}</p>
                <p className="text-2xl font-bold text-emerald-400">{avgEfficiency}%</p>
            </div>
            <div className="text-right">
                <p className="text-xs text-zinc-500 uppercase">{t.weekly.avgSleep}</p>
                <p className="text-2xl font-bold text-indigo-400">{avgSleep}h</p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Efficiency Chart */}
        <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
          <h3 className="text-lg font-semibold mb-4 text-zinc-300">{t.weekly.efficiencyTrend}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#52525b" fontSize={12} tickLine={false} />
                <YAxis stroke="#52525b" fontSize={12} tickLine={false} domain={[0, 100]} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }}
                   itemStyle={{ color: '#f4f4f5' }}
                />
                <Line type="monotone" dataKey="efficiency" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill:'#10b981'}} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sleep Chart */}
        <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
          <h3 className="text-lg font-semibold mb-4 text-zinc-300">{t.weekly.sleepDuration}</h3>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#52525b" fontSize={12} tickLine={false} />
                <YAxis stroke="#52525b" fontSize={12} tickLine={false} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }}
                   itemStyle={{ color: '#f4f4f5' }}
                   cursor={{fill: '#27272a'}}
                />
                <Bar dataKey="sleep" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

         {/* Mood Chart */}
         <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 md:col-span-2">
          <h3 className="text-lg font-semibold mb-4 text-zinc-300">{t.weekly.moodFluctuation}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" stroke="#52525b" fontSize={12} tickLine={false} />
                <YAxis stroke="#52525b" fontSize={12} tickLine={false} domain={[0, 100]} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }}
                   itemStyle={{ color: '#f4f4f5' }}
                />
                <Line type="monotone" dataKey="moodScore" stroke="#ec4899" strokeWidth={3} dot={{r: 4, fill:'#ec4899'}} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};