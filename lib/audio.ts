import { EdgeTTS } from "node-edge-tts";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

export async function generateAudio(text: string): Promise<string> {
    const filePath = path.join(process.cwd(), "public", "temp", `${randomUUID()}.mp3`);

    // Ensure temp dir exists
    const tempDir = path.dirname(filePath);
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }

    const tts = new EdgeTTS({
        voice: "en-US-ChristopherNeural",
        outputFormat: "audio-24khz-48kbitrate-mono-mp3"
    });

    await tts.ttsPromise(text, filePath);

    return filePath;
}
