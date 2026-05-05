/**
 * AI Client — Google Gemini integration
 */

import { GoogleGenerativeAI } from "@google/generative-ai";

let geminiInstance: GoogleGenerativeAI | null = null;

function getGeminiClient(): GoogleGenerativeAI {
  if (!geminiInstance) {
    geminiInstance = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  }
  return geminiInstance;
}

/**
 * Send a structured prompt to Gemini and get JSON response
 */
export async function aiJsonCompletion<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.3,
      maxOutputTokens: 4000,
    },
    systemInstruction: systemPrompt,
  });

  const result = await model.generateContent(userPrompt);
  const text = result.response.text();

  if (!text) {
    throw new Error("No response from Gemini");
  }

  return JSON.parse(text) as T;
}
