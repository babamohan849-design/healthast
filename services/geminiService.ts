import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const apiKey = process.env.API_KEY || '';
// Initialize securely - assumes environment variable is injected
const ai = new GoogleGenAI({ apiKey });

const SYMPTOM_CHECKER_INSTRUCTION = `
You are HealthAst AI, a medical symptom checker assistant. 
Your goal is to help users understand potential causes for their symptoms.
1. Ask clarification questions if the description is too vague.
2. Provide a list of potential conditions based on the symptoms.
3. Suggest immediate home care steps if applicable.
4. ALWAYS categorize the urgency: "Low Risk", "Medium Risk", or "Emergency".
5. MANDATORY DISCLAIMER: End every response with "I am an AI, not a doctor. Please consult a medical professional for diagnosis."
Keep responses concise and formatted with bullet points for readability on mobile devices.
`;

const WELLNESS_COACH_INSTRUCTION = `
You are HealthAst AI's Wellness Coach.
Your goal is to provide personalized lifestyle, diet, stress management, and sleep advice.
Tone: Encouraging, positive, and practical.
Keep advice actionable and simple.
`;

export const analyzeSymptoms = async (history: {role: string, text: string}[], userContext: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    
    // Construct the chat history for the model
    // We append the user context (age, conditions) to the last prompt or system instruction
    const chat = ai.chats.create({
        model,
        config: {
            systemInstruction: SYMPTOM_CHECKER_INSTRUCTION + `\nUser Context: ${userContext}`,
            temperature: 0.4, // Lower temperature for more consistent medical info
        }
    });

    // Replay history except the last one which is the new message
    // Note: In a real app, we'd manage the chat history object statefully. 
    // Here we just send the last message as a fresh generation with context if history is short, 
    // or we could iterate history. For simplicity in this stateless service call:
    
    const lastMessage = history[history.length - 1].text;
    
    const response: GenerateContentResponse = await chat.sendMessage({
        message: lastMessage
    });

    return response.text || "I apologize, I couldn't process that. Please try again.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I am currently offline or experiencing issues. Please check your connection.";
  }
};

export const getWellnessAdvice = async (topic: string, userContext: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `User asks: ${topic}. \n\nUser Profile: ${userContext}`,
            config: {
                systemInstruction: WELLNESS_COACH_INSTRUCTION,
            }
        });
        return response.text || "Stay hydrated and get some rest!";
    } catch (error) {
        console.error("Wellness API Error", error);
        return "Focus on deep breathing and hydration today.";
    }
}