const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_KEY;

export async function analyzeFoodImage(base64Image) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 sec timeout

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Analyze this food image. Return ONLY this JSON:{"foodName":"food name","calories":0,"protein":0,"carbs":0,"fat":0,"confidence":"high"}Use real numbers. No extra text.`,
                },
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: base64Image,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 150,
          },
        }),
      }
    );

    clearTimeout(timeoutId);

    const apiData = await response.json();

    if (!response.ok) {
      return { success: false, error: apiData.error?.message || 'API Error' };
    }

    const text = apiData.candidates[0].content.parts[0].text;
    
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
        return { success: false, error: 'Could not find JSON in response.' };
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(match[0]);
    } catch (e) {
      return { success: false, error: 'Failed to read AI data.' };
    }

    return { success: true, data: parsedResult };

  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, error: 'Request timed out. Please try again.' };
    }
    return { success: false, error: 'Network error. Please check your connection.' };
  }
}