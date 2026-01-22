import React, { useState, useEffect } from 'react';
import { AppState, JournalEntry, Language } from './types';
import { LiveSession } from './components/LiveSession';
import { DailyView } from './components/DailyView';
import { WeeklyView } from './components/WeeklyView';
import { HistoryList } from './components/HistoryList';
import { generateJournalEntry } from './services/geminiService';
import { Mic, Layout, Calendar, Loader2, PenLine, Check, Globe, Clock, History, Key, ExternalLink } from 'lucide-react';
import { getTexts } from './utils/translations';

export default function App() {
  const [view, setView] = useState<AppState>(AppState.HOME);
  const [currentEntry, setCurrentEntry] = useState<JournalEntry | null>(null);
  const [journalHistory, setJournalHistory] = useState<JournalEntry[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [tempTranscript, setTempTranscript] = useState("");
  const [language, setLanguage] = useState<Language>('en');
  
  // API Key 状态
  const [apiKey, setApiKey] = useState<string>("");
  const [tempApiKey, setTempApiKey] = useState<string>("");
  const [showApiKeySetup, setShowApiKeySetup] = useState(false);

  const t = getTexts(language);

  // 加载保存的 API Key 和历史记录
  useEffect(() => {
    const savedApiKey = localStorage.getItem('era6_api_key');
    if (savedApiKey) {
      setApiKey(savedApiKey);
    } else {
      setShowApiKeySetup(true);
    }
    
    const saved = localStorage.getItem('era6_history');
    if (saved) {
      try {
        setJournalHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  const handleSaveApiKey = () => {
    if (tempApiKey.trim()) {
      localStorage.setItem('era6_api_key', tempApiKey.trim());
      setApiKey(tempApiKey.trim());
      setShowApiKeySetup(false);
      setTempApiKey("");
    }
  };

  const handleClearApiKey = () => {
    localStorage.removeItem('era6_api_key');
    setApiKey("");
    setShowApiKeySetup(true);
  };

  const handleSessionEnd = (transcript: string) => {
    // Instead of generating immediately, go to edit view
    setTempTranscript(transcript);
    setView(AppState.EDIT_TRANSCRIPT);
  };

  const handleGenerateConfirmed = async () => {
    if (!apiKey) {
      setShowApiKeySetup(true);
      return;
    }
    
    setIsGenerating(true);
    
    try {
      const entry = await generateJournalEntry(tempTranscript, language, apiKey);
      setCurrentEntry(entry);
      
      const newHistory = [entry, ...journalHistory];
      setJournalHistory(newHistory);
      localStorage.setItem('era6_history', JSON.stringify(newHistory));
      
      setView(AppState.DAILY_VIEW);
    } catch (error) {
      console.error("Generation failed", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      if (errorMessage.includes("API_KEY") || errorMessage.includes("401") || errorMessage.includes("403")) {
        alert(language === 'zh' ? "API Key 无效，请检查后重新输入。" : "Invalid API Key. Please check and try again.");
        setShowApiKeySetup(true);
      } else {
        alert(language === 'zh' ? "生成失败，请重试。" : "Failed to generate journal. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const renderContent = () => {
    // API Key 设置界面
    if (showApiKeySetup) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 space-y-8 animate-fade-in">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center mx-auto">
              <Key className="w-8 h-8 text-indigo-400" />
            </div>
            <h2 className="text-2xl font-light text-white">
              {language === 'zh' ? '设置 API Key' : 'Setup API Key'}
            </h2>
            <p className="text-zinc-500 max-w-md">
              {language === 'zh' 
                ? '需要 Google Gemini API Key 来生成日记分析。你的 Key 只会保存在本地浏览器中。' 
                : 'A Google Gemini API Key is required to generate journal analysis. Your key is stored locally in your browser only.'}
            </p>
          </div>
          
          <div className="w-full max-w-md space-y-4">
            <input
              type="password"
              value={tempApiKey}
              onChange={(e) => setTempApiKey(e.target.value)}
              placeholder={language === 'zh' ? '输入你的 Gemini API Key' : 'Enter your Gemini API Key'}
              className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-xl text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
              onKeyDown={(e) => e.key === 'Enter' && handleSaveApiKey()}
            />
            
            <button
              onClick={handleSaveApiKey}
              disabled={!tempApiKey.trim()}
              className="w-full py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {language === 'zh' ? '保存并继续' : 'Save & Continue'}
            </button>
            
            {apiKey && (
              <button
                onClick={() => setShowApiKeySetup(false)}
                className="w-full py-3 text-zinc-400 hover:text-white transition-colors"
              >
                {language === 'zh' ? '取消' : 'Cancel'}
              </button>
            )}
          </div>
          
          <a 
            href="https://aistudio.google.com/app/apikey" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            {language === 'zh' ? '获取免费 API Key' : 'Get a free API Key'}
            <ExternalLink size={14} />
          </a>
        </div>
      );
    }

    if (isGenerating) {
      return (
        <div className="flex flex-col items-center justify-center h-full space-y-6">
           <div className="relative">
             <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 animate-pulse rounded-full"></div>
             <Loader2 className="w-16 h-16 animate-spin text-indigo-500 relative z-10" />
           </div>
           <p className="text-zinc-400 animate-pulse text-lg font-light">{t.app.analyzing}</p>
        </div>
      );
    }

    switch (view) {
      case AppState.LIVE_SESSION:
        return (
          <LiveSession 
            onSessionEnd={handleSessionEnd} 
            onCancel={() => setView(AppState.HOME)} 
            language={language}
          />
        );
      case AppState.EDIT_TRANSCRIPT:
        return (
          <div className="flex flex-col items-center h-full p-6 animate-fade-in max-w-4xl mx-auto w-full">
            <div className="w-full space-y-6 mt-6 md:mt-10 h-full flex flex-col">
              <div className="flex justify-between items-end shrink-0">
                <div className="space-y-1">
                  <h2 className="text-3xl font-light text-zinc-100 flex items-center gap-3">
                    <PenLine className="text-indigo-400" />
                    {t.edit.title}
                  </h2>
                  <p className="text-zinc-500">{t.edit.subtitle}</p>
                </div>
              </div>
              
              <div className="relative group flex-1 min-h-[300px]">
                <textarea
                  value={tempTranscript}
                  onChange={(e) => setTempTranscript(e.target.value)}
                  className="w-full h-full bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 text-zinc-300 text-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all resize-none font-sans shadow-inner"
                  placeholder="Transcript..."
                />
                <div className="absolute bottom-4 right-4 text-xs text-zinc-600 pointer-events-none bg-zinc-900/80 px-2 py-1 rounded">
                  {tempTranscript.length} {t.edit.chars}
                </div>
              </div>

              <div className="flex gap-4 justify-end pt-2 pb-6 shrink-0">
                 <button 
                   onClick={() => setView(AppState.HOME)}
                   className="px-6 py-3 text-zinc-400 hover:text-white transition-colors text-sm font-medium"
                 >
                   {t.edit.discard}
                 </button>
                 <button 
                   onClick={handleGenerateConfirmed}
                   className="px-8 py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-200 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-500/10"
                 >
                   <Check size={18} />
                   {t.edit.generate}
                 </button>
              </div>
            </div>
          </div>
        );
      case AppState.DAILY_VIEW:
        return currentEntry ? <DailyView entry={currentEntry} language={language} /> : <div className="p-10 text-center text-zinc-500">No entry selected.</div>;
      case AppState.WEEKLY_VIEW:
        return <WeeklyView entries={journalHistory} language={language} />;
      case AppState.HISTORY_LIST:
        return (
          <HistoryList 
            entries={journalHistory} 
            language={language} 
            onSelect={(entry) => {
              setCurrentEntry(entry);
              setView(AppState.DAILY_VIEW);
            }} 
          />
        );
      case AppState.HOME:
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full p-6 space-y-12">
            <div className="text-center space-y-4">
              <h1 className="text-5xl font-thin tracking-widest text-white">Era6</h1>
              <p className="text-zinc-500 text-lg">{t.app.subtitle}</p>
            </div>
            
            <button 
              onClick={() => setView(AppState.LIVE_SESSION)}
              className="group relative flex items-center justify-center w-24 h-24 rounded-full bg-zinc-800 border border-zinc-700 hover:scale-105 transition-all duration-300 shadow-xl shadow-indigo-500/10 hover:shadow-indigo-500/20"
            >
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Mic className="w-8 h-8 text-indigo-400" />
            </button>

            <div className="grid grid-cols-2 gap-4 w-full max-w-md">
               <button 
                 onClick={() => setView(AppState.HISTORY_LIST)}
                 className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors flex flex-col items-center gap-2 group"
               >
                 <History className="w-6 h-6 text-zinc-400 group-hover:text-zinc-200" />
                 <span className="text-sm text-zinc-300 group-hover:text-zinc-100">{t.app.history}</span>
               </button>
               <button 
                 onClick={() => setView(AppState.WEEKLY_VIEW)}
                 className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors flex flex-col items-center gap-2 group"
               >
                 <Calendar className="w-6 h-6 text-zinc-400 group-hover:text-zinc-200" />
                 <span className="text-sm text-zinc-300 group-hover:text-zinc-100">{t.app.weeklyInsights}</span>
               </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#18181b] text-zinc-100 flex flex-col">
      {/* Top Navigation */}
      <nav className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div 
          className="text-xl font-bold tracking-wider cursor-pointer flex items-center gap-2"
          onClick={() => setView(AppState.HOME)}
        >
          <div className="w-2 h-8 bg-indigo-500 rounded-full"></div>
          Era6
        </div>
        <div className="flex gap-4 items-center">
            {/* API Key 设置按钮 */}
            {apiKey && (
              <button 
                onClick={() => setShowApiKeySetup(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 transition-colors text-xs font-medium text-zinc-300 border border-zinc-700"
                title={language === 'zh' ? '修改 API Key' : 'Change API Key'}
              >
                <Key size={12} />
              </button>
            )}
            
            {/* Language Switcher */}
            <button 
              onClick={() => setLanguage(l => l === 'en' ? 'zh' : 'en')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 transition-colors text-xs font-medium text-zinc-300 border border-zinc-700"
            >
              <Globe size={12} />
              {language === 'en' ? 'EN' : '中文'}
            </button>
            
           <div className="hidden md:flex gap-4 text-sm text-zinc-400 pl-4 border-l border-zinc-700">
               <button onClick={() => setView(AppState.HOME)} className={`hover:text-white transition-colors ${view === AppState.HOME ? 'text-white' : ''}`}>{t.app.home}</button>
               <button onClick={() => setView(AppState.HISTORY_LIST)} className={`hover:text-white transition-colors ${view === AppState.HISTORY_LIST ? 'text-white' : ''}`}>{t.app.history}</button>
               <button onClick={() => setView(AppState.WEEKLY_VIEW)} className={`hover:text-white transition-colors ${view === AppState.WEEKLY_VIEW ? 'text-white' : ''}`}>{t.app.stats}</button>
           </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {renderContent()}
      </main>
    </div>
  );
}