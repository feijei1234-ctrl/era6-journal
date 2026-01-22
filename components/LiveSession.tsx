import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { Mic, MicOff, StopCircle, Volume2, Waves } from 'lucide-react';
import { Language } from '../types';
import { getTexts } from '../utils/translations';

interface LiveSessionProps {
  onSessionEnd: (transcript: string) => void;
  onCancel: () => void;
  language: Language;
}

export const LiveSession: React.FC<LiveSessionProps> = ({ onSessionEnd, onCancel, language }) => {
  const [isConnecting, setIsConnecting] = useState(true);
  const [isActive, setIsActive] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [transcript, setTranscript] = useState("");
  const [visualizerData, setVisualizerData] = useState<number[]>(new Array(12).fill(4));
  
  const t = getTexts(language);

  // Audio handling refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Transcript accumulation
  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');
  const fullTranscriptHistory = useRef<string[]>([]);
  const transcriptBoxRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcript]);

  useEffect(() => {
    let sessionPromise: Promise<any> | null = null;
    let cleanupFn: (() => void) | null = null;

    const startSession = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // 1. Create and Resume AudioContext (Crucial for Chrome/Safari)
        const AudioCtx = (window.AudioContext || (window as any).webkitAudioContext);
        const inputCtx = new AudioCtx({ sampleRate: 16000 });
        const outputCtx = new AudioCtx({ sampleRate: 24000 });
        
        // Explicitly resume
        await inputCtx.resume();
        await outputCtx.resume();
        
        audioContextRef.current = inputCtx;
        outputAudioContextRef.current = outputCtx;
        
        // 2. Request Microphone Access
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        // Determine Instruction based on language
        const systemInstruction = language === 'zh' 
          ? `
              你是 Era6，一个富有同理心且逻辑严密的每日复盘助手。
              你的目标是通过对话引导用户回顾今天，生成完整的日志。
              
              对话准则：
              1. **核心数据**：对话开始时，必须询问用户“昨晚睡了多久”或“昨晚睡得怎么样”，以获取具体的睡眠时长数据。
              2. **追问细节**：如果用户说“今天很累”，追问“发生了什么让你感到疲惫？”或“这种疲惫感是生理上的还是心理上的？”。
              3. **查漏补缺**：如果发现用户跳过了大段时间（超过3小时），请有礼貌地询问：“在 [时间点] 之后到你说起 [下个活动] 之前，你还做了什么吗？”。
              4. **必问问题**：在结束前，必须问：“今天你学到了什么新东西吗？”。
              5. **语言**：始终使用中文交流。
              
              开场白：“你好，我是 Era6。今天过得怎么样？昨晚睡了几个小时？”
            `
          : `
              You are Era6, an empathetic and logical daily review assistant.
              Your goal is to guide the user through a conversation to review their day and generate a complete log.

              Conversation Guidelines:
              1. **Core Data**: You MUST ask for the sleep duration (e.g., "How long did you sleep last night?") at the very beginning.
              2. **Dig Deeper**: If the user says "I was tired today", ask "What happened that made you feel tired?".
              3. **Fill Gaps**: If the user skips a large chunk of time (over 3 hours), politely ask: "What did you do between [Time A] and when you mentioned [Activity B]?".
              4. **Mandatory Question**: Before finishing, you must ask: "Did you learn anything new today?".
              5. **Language**: Always speak in English.

              Opening: "Hi, I'm Era6. How was your day? How many hours did you sleep last night?"
            `;

        const updateDisplay = () => {
            const history = fullTranscriptHistory.current.join('\n\n');
            const currentTurnParts = [];
            if (currentInputTranscription.current) {
                currentTurnParts.push(`${t.live.user}: ${currentInputTranscription.current}`);
            }
            if (currentOutputTranscription.current) {
                currentTurnParts.push(`${t.live.ai}: ${currentOutputTranscription.current}`);
            }
            const currentTurn = currentTurnParts.join('\n');
            
            setTranscript((history ? history + '\n\n' : '') + currentTurn);
        };

        // 3. Connect Gemini Live Session
        sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          callbacks: {
            onopen: () => {
              setIsConnecting(false);
              setIsActive(true);
              
              if (!audioContextRef.current) return;

              // 4. Setup Input Pipeline
              const source = audioContextRef.current.createMediaStreamSource(stream);
              const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
              
              processor.onaudioprocess = (e) => {
                if (!isMicOn) return; 
                
                const inputData = e.inputBuffer.getChannelData(0);
                
                // Real-time Visualizer Logic
                let sum = 0;
                for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                const rms = Math.sqrt(sum / inputData.length);
                const volume = Math.max(4, rms * 100);
                
                setVisualizerData(prev => [...prev.slice(1), volume]);

                const pcmBlob = createPcmBlob(inputData);
                // CRITICAL: Ensure we only send if sessionPromise is resolved
                sessionPromise?.then((session) => {
                   session.sendRealtimeInput({ media: pcmBlob });
                });
              };

              // Connect nodes
              source.connect(processor);
              processor.connect(audioContextRef.current.destination);
              
              inputSourceRef.current = source;
              scriptProcessorRef.current = processor;
            },
            onmessage: async (message: LiveServerMessage) => {
              // Handle transcriptions
              let needsUpdate = false;
              if (message.serverContent?.outputTranscription) {
                const text = message.serverContent.outputTranscription.text;
                currentOutputTranscription.current += text;
                needsUpdate = true;
              } else if (message.serverContent?.inputTranscription) {
                const text = message.serverContent.inputTranscription.text;
                currentInputTranscription.current += text;
                needsUpdate = true;
              }

              if (needsUpdate) {
                updateDisplay();
              }

              if (message.serverContent?.turnComplete) {
                const turnText = `${t.live.user}: ${currentInputTranscription.current}\n${t.live.ai}: ${currentOutputTranscription.current}`;
                fullTranscriptHistory.current.push(turnText);
                currentInputTranscription.current = '';
                currentOutputTranscription.current = '';
                updateDisplay();
              }

              // Handle Audio Response
              const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
              if (base64Audio && outputAudioContextRef.current) {
                const ctx = outputAudioContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(ctx.destination);
                source.addEventListener('ended', () => audioSourcesRef.current.delete(source));
                
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                audioSourcesRef.current.add(source);
              }
              
              if (message.serverContent?.interrupted) {
                audioSourcesRef.current.forEach(src => { try { src.stop(); } catch(e) {} });
                audioSourcesRef.current.clear();
                nextStartTimeRef.current = 0;
              }
            },
            onclose: () => setIsActive(false),
            onerror: (e) => {
              console.error("Session Error:", e);
              setIsConnecting(false);
            }
          },
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
            },
            // Fix: Transcription config should be empty objects to enable them correctly
            inputAudioTranscription: {}, 
            outputAudioTranscription: {},
            systemInstruction: systemInstruction,
          }
        });
        
        cleanupFn = () => {
          sessionPromise?.then(session => session.close());
        };
        
      } catch (err) {
        console.error("Failed to start session:", err);
        setIsConnecting(false);
      }
    };

    startSession();

    return () => {
      mediaStreamRef.current?.getTracks().forEach(track => track.stop());
      scriptProcessorRef.current?.disconnect();
      inputSourceRef.current?.disconnect();
      audioContextRef.current?.close();
      outputAudioContextRef.current?.close();
      if (cleanupFn) cleanupFn();
    };
  }, [language, t]); // Restart session if language changes (though usually user sets lang before starting)

  const handleFinish = () => {
    // Generate final transcript including pending text
    const history = fullTranscriptHistory.current.join("\n\n");
    const currentTurnParts = [];
    if (currentInputTranscription.current) {
        currentTurnParts.push(`${t.live.user}: ${currentInputTranscription.current}`);
    }
    if (currentOutputTranscription.current) {
        currentTurnParts.push(`${t.live.ai}: ${currentOutputTranscription.current}`);
    }
    const currentTurn = currentTurnParts.join('\n');
    const finalTranscript = (history ? history + '\n\n' : '') + currentTurn;
    
    onSessionEnd(finalTranscript);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-10 animate-fade-in bg-zinc-950">
      <div className="space-y-3">
        <h2 className="text-3xl font-light tracking-tight text-white flex items-center justify-center gap-3">
          {isActive && <span className="flex h-3 w-3 rounded-full bg-emerald-500 animate-pulse"></span>}
          {isConnecting ? t.live.connecting : t.live.listening}
        </h2>
        <p className="text-zinc-500 max-w-xs mx-auto">{t.live.instruction}</p>
      </div>

      <div className="relative w-72 h-40 flex items-center justify-center gap-1.5 px-4">
        {visualizerData.map((h, i) => (
           <div 
             key={i} 
             className={`w-3 rounded-full transition-all duration-75 ease-out ${isMicOn ? 'bg-indigo-500/80 shadow-[0_0_15px_rgba(99,102,241,0.3)]' : 'bg-zinc-800'}`}
             style={{ height: `${Math.min(100, h)}%`, opacity: 0.3 + (i / visualizerData.length) * 0.7 }}
           />
        ))}
        {!isMicOn && <div className="absolute inset-0 flex items-center justify-center text-red-500/50 text-sm font-medium">{t.live.micOff}</div>}
      </div>

      <div 
        ref={transcriptBoxRef}
        className="w-full max-w-lg bg-zinc-900/30 border border-zinc-800/50 p-6 rounded-2xl min-h-[160px] max-h-[300px] overflow-y-auto text-left relative transition-all"
      >
         <div className="absolute top-2 right-4 flex gap-1 opacity-50">
           {isActive && <Waves size={14} className="text-indigo-400 animate-bounce" />}
         </div>
         <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap font-mono">
           {transcript || <span className="text-zinc-700 italic font-sans">{t.live.waiting}</span>}
         </p>
      </div>

      <div className="flex flex-col items-center gap-8 w-full">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setIsMicOn(!isMicOn)}
            className={`p-5 rounded-full transition-all transform hover:scale-110 ${isMicOn ? 'bg-zinc-800 text-indigo-400 border border-indigo-500/20 shadow-lg' : 'bg-red-500/10 text-red-400 border border-red-500/30'}`}
          >
            {isMicOn ? <Mic size={28} /> : <MicOff size={28} />}
          </button>
          
          <button 
            onClick={handleFinish}
            disabled={isConnecting}
            className="group px-10 py-4 bg-white text-black font-semibold rounded-2xl hover:bg-zinc-200 transition-all flex items-center gap-3 shadow-[0_10px_30px_rgba(255,255,255,0.1)] disabled:opacity-50"
          >
            <StopCircle size={22} className="group-hover:rotate-90 transition-transform" />
            {t.live.generate}
          </button>
        </div>
        
        <button onClick={onCancel} className="text-zinc-600 hover:text-zinc-400 text-sm transition-colors border-b border-zinc-800 pb-0.5">
          {t.live.cancel}
        </button>
      </div>
    </div>
  );
};