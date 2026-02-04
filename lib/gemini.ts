import axios from "axios";

export interface Scene {
  narrative: string;
  imagePrompt: string;
  duration: number;
}

export async function generateScript(campaign: string, duration: number): Promise<Scene[]> {
  const sceneCount = Math.floor(duration / 5); // Approx 5s per scene

  const systemPrompt = `You are a professional video marketing expert. Create a video script for a marketing campaign described as: "${campaign}".
    The video must be exactly ${duration} seconds long.
    Break it down into exactly ${sceneCount} scenes.
    
    Return ONLY a JSON array with the following structure for each scene:
    [
      {
        "narrative": "Voiceover text for this scene (engaging, punchy, max 10 words)",
        "imagePrompt": "Detailed AI image generation prompt describing the visual, style, lighting (e.g., cinematic, 8k, photorealistic)",
        "duration": 5
      }
    ]
    Ensure the total duration sums up to ${duration}.
    Do NOT include any markdown formatting, backticks, or explanations. Just the raw JSON array.`;

  try {
    // Pollinations Text API (Free, Limitless)
    // Uses OpenAI/Claude models under the hood for free
    const response = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(systemPrompt)}?model=openai`);

    let text = response.data;

    // Clean up if the model adds markdown despite instructions
    if (typeof text !== 'string') text = JSON.stringify(text); // Handle if it returns object directly
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    // Sometimes Pollinations returns the prompt too, so we try to find the array
    const arrayStart = text.indexOf('[');
    const arrayEnd = text.lastIndexOf(']');
    if (arrayStart !== -1 && arrayEnd !== -1) {
      text = text.substring(arrayStart, arrayEnd + 1);
    }

    return JSON.parse(text) as Scene[];
  } catch (error) {
    console.error("Pollinations Script generation failed:", error);

    // Fallback template if AI fails
    const fallbackScenes: Scene[] = [];
    for (let i = 0; i < sceneCount; i++) {
      fallbackScenes.push({
        narrative: `Discover the power of this new campaign. Scene ${i + 1} showcases excellence.`,
        imagePrompt: `Cinematic shot of ${campaign}, high quality, professional lighting, scene ${i + 1}`,
        duration: 5
      });
    }
    return fallbackScenes;
  }
}
