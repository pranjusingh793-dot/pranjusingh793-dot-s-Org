import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const summarizeText = async (text: string): Promise<string> => {
  if (!process.env.API_KEY) {
    console.warn("Gemini API Key is missing.");
    return "API Key missing. Please configure your environment.";
  }

  if (!text || text.length < 50) {
    return "Text is too short to summarize.";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an expert note-taker. Summarize the following note into a concise, bulleted list of key points and action items. Use Markdown formatting.
      
      Note Content:
      ${text}`,
      config: {
        temperature: 0.3,
      }
    });

    return response.text || "Could not generate summary.";
  } catch (error) {
    console.error("Error summarizing text:", error);
    return "Failed to generate summary. Please try again.";
  }
};

export const generateOutline = async (text: string): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing.";
  if (!text || text.length < 50) return "Text is too short to generate an outline.";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Create a structured, hierarchical outline for the following text using Markdown bullet points. Focus on the main logical flow and key arguments.
      
      Text:
      ${text}`,
    });
    return response.text || "Could not generate outline.";
  } catch (error) {
    console.error("Outline Error:", error);
    return "Failed to generate outline.";
  }
};

export const generateTitle = async (text: string): Promise<string> => {
  if (!process.env.API_KEY) return "Untitled Note";
  try {
    // Use Flash Lite for fast title generation
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: `Generate a short, relevant title (max 6 words) for this note. Do not use quotes.
      
      Note: ${text.substring(0, 500)}`,
    });
    return response.text?.trim() || "Untitled Note";
  } catch (error) {
    return "Untitled Note";
  }
};

export const continueWriting = async (currentText: string): Promise<string> => {
  if (!process.env.API_KEY) return "";
  
  try {
    const context = currentText.slice(-1000);
    
    // Use Flash Lite for low-latency writing assistance
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: `You are a helpful writing assistant. Continue the following text naturally. Maintain the tone and style. Do not repeat the last sentence. Keep it under 150 words.
      
      Current Text:
      ${context}`,
    });

    return response.text || "";
  } catch (error) {
    console.error("Error continuing text:", error);
    return "";
  }
};

export const analyzeImage = async (base64Image: string): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing.";

  try {
    // Remove data URL prefix if present for the API call
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: "Analyze this image in detail. If it contains text, provide a transcription. If it contains objects, scenes, or diagrams, describe them clearly and explain their context. Structure the output with Markdown."
          }
        ]
      }
    });

    return response.text || "";
  } catch (error) {
    console.error("Analysis Error:", error);
    return "Failed to analyze image.";
  }
};

export const generateResume = async (data: any): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing.";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Create a professional, modern resume in Markdown format based on the following data. 
      Structure it with a Header (Name, Role), Professional Summary (rewrite this to be punchy and professional), Experience, Skills, and Education.
      Use standard Markdown headers (#, ##) and bullet points. Make it look ATS-friendly but elegant.
      
      User Data:
      ${JSON.stringify(data)}`,
    });

    return response.text || "Failed to generate resume.";
  } catch (error) {
    console.error("Resume Generation Error:", error);
    return "Failed to generate resume.";
  }
};

export const speakText = async (text: string): Promise<ArrayBuffer | null> => {
  if (!process.env.API_KEY || !text) return null;
  try {
    // Truncate to reasonable length for TTS demo
    const safeText = text.substring(0, 2000);
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: { parts: [{ text: safeText }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
       const binaryString = atob(base64Audio);
       const len = binaryString.length;
       const bytes = new Uint8Array(len);
       for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
       }
       return bytes.buffer;
    }
    return null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};