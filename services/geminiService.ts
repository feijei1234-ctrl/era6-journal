import { GoogleGenAI, Type } from "@google/genai";
import { JournalEntry, Language } from "../types";

export const generateJournalEntry = async (transcript: string, language: Language, apiKey: string): Promise<JournalEntry> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const langInstruction = language === 'zh' 
    ? "OUTPUT MUST BE IN SIMPLIFIED CHINESE (简体中文), especially for reflection, suggestions, mood, and learnedToday." 
    : "OUTPUT MUST BE IN ENGLISH.";

  const prompt = `
    Analyze the following interview transcript where a user describes their day.
    Construct a structured daily journal entry based on their narrative.
    
    Transcript:
    ${transcript}

    Requirements:
    1. Sleep Duration: Extract the exact number of hours slept last night if explicitly mentioned (e.g., "I slept 6 hours"). If not mentioned, estimate based on wake-up time vs bedtime context, or use 7.0 as a fallback if completely unknown.
    2. Mood Score: Evaluate the user's overall mood on a scale of 0-100 (0=Miserable, 50=Neutral, 100=Ecstatic).
    3. Create a timeline of events.
    4. Categorize time spent into: Study, Work, Entertainment, Rest, Exercise, Other. (Values should represent percentages 0-100 or hours, just be consistent, prefer hours).
    5. Analyze mood description.
    6. Evaluate efficiency (0-100).
    7. Provide constructive improvement suggestions.
    8. Extract "What they learned today".
    
    ${langInstruction}
    Return strictly JSON.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sleepDuration: { type: Type.NUMBER, description: "Hours of sleep" },
          moodScore: { type: Type.NUMBER, description: "Mood score 0-100" },
          timeline: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING },
                activity: { type: Type.STRING },
                category: { type: Type.STRING, enum: ['Study', 'Work', 'Entertainment', 'Rest', 'Exercise', 'Other'] }
              }
            }
          },
          timeDistribution: {
            type: Type.OBJECT,
            properties: {
              Study: { type: Type.NUMBER },
              Work: { type: Type.NUMBER },
              Entertainment: { type: Type.NUMBER },
              Rest: { type: Type.NUMBER },
              Exercise: { type: Type.NUMBER },
              Other: { type: Type.NUMBER },
            }
          },
          moodSummary: {
            type: Type.OBJECT,
            properties: {
              overall: { type: Type.STRING },
              morning: { type: Type.STRING },
              afternoon: { type: Type.STRING },
              evening: { type: Type.STRING },
            }
          },
          reflection: { type: Type.STRING },
          efficiencyScore: { type: Type.NUMBER },
          improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          learnedToday: { type: Type.STRING }
        }
      }
    }
  });

  if (!response.text) {
    throw new Error("Failed to generate journal entry");
  }

  const data = JSON.parse(response.text);
  
  // Add metadata
  return {
    ...data,
    id: Date.now().toString(),
    date: new Date().toLocaleDateString(),
    transcript
  };
};