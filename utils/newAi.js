const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_KEY;

// 1. Existing Camera AI
export async function analyzeFoodImage(base64Image) {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Analyze this food image. Return ONLY this JSON:{"foodName":"food name","calories":0,"protein":0,"carbs":0,"fat":0,"confidence":"high"}Use real numbers. No extra text.`,
                },
                {
                  inline_data: { mime_type: 'image/jpeg', data: base64Image },
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 150 },
        }),
      }
    );

    const apiData = await response.json();
    if (!response.ok) return { success: false, error: apiData.error?.message || 'API Error' };

    const text = apiData.candidates[0].content.parts[0].text;
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return { success: false, error: 'Could not find JSON in response.' };

    return { success: true, data: JSON.parse(match[0]) };
  } catch (error) {
    return { success: false, error: 'Network error. Please check your internet.' };
  }
}

// 2. NEW: AI Meal Coach Function
export async function getMealRecommendations(cals, protein, carbs, fat) {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a nutritionist. I have exactly ${cals} calories, ${protein}g protein, ${carbs}g carbs, and ${fat}g fat remaining for today. 
                  Give me 3 realistic, healthy meal or snack ideas that closely fit these remaining macros.
                  Return ONLY a JSON array of 3 objects. Format: [{"foodName": "Meal name", "description": "Short 1 sentence prep desc", "calories": 200, "protein": 15, "carbs": 20, "fat": 5}]
                  Do not include markdown blocks or any other text.`,
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.7, maxOutputTokens: 300 },
        }),
      }
    );

    const apiData = await response.json();
    if (!response.ok) return { success: false };

    const text = apiData.candidates[0].content.parts[0].text;
    const match = text.match(/\[[\s\S]*\]/); // Look for the JSON array
    if (!match) return { success: false };

    return { success: true, data: JSON.parse(match[0]) };
  } catch (error) {
    return { success: false };
  }
}