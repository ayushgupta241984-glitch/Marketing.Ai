import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import axios from "axios";
import fs from "fs";
import path from "path";
import { Scene } from "./gemini";
import { generateAudio } from "./audio";
import { randomUUID } from "crypto";

if (ffmpegPath) {
    ffmpeg.setFfmpegPath(ffmpegPath);
}

const TEMP_DIR = path.join(process.cwd(), "public", "temp");
if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

async function downloadImage(prompt: string, outputPath: string) {
    // Enhance prompt for better results
    const enhancedPrompt = `${prompt}, cinematic lighting, 8k resolution, photorealistic, premium marketing usage`;
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1280&height=720&model=flux&nologo=true`;

    const response = await axios({
        url,
        method: "GET",
        responseType: "stream",
    });

    return new Promise<void>((resolve, reject) => {
        const writer = fs.createWriteStream(outputPath);
        response.data.pipe(writer);
        writer.on("finish", resolve);
        writer.on("error", reject);
    });
}

function createSceneVideo(imagePath: string, audioPath: string, outputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
        // Get audio duration to determine video length
        ffmpeg.ffprobe(audioPath, (err: any, metadata: any) => {
            if (err) {
                reject(err);
                return;
            }
            const duration = metadata.format.duration || 5;

            ffmpeg()
                .input(imagePath)
                .loop(duration) // Loop image for audio duration
                .input(audioPath)
                .videoCodec("libx264")
                .audioCodec("aac")
                .outputOptions([
                    "-t", `${duration}`, // Set output duration
                    "-pix_fmt", "yuv420p", // Standard pixel format for web
                    "-shortest", // Finish when shortest input ends (audio)
                    "-vf", "scale=1280:720,setsar=1:1" // Ensure formatting
                ])
                .save(outputPath)
                .on("end", () => resolve(outputPath))
                .on("error", (e: any) => reject(e));
        });
    });
}

export async function generateFullVideo(scenes: Scene[], onProgress?: (p: number) => void): Promise<string> {
    const clipPaths: string[] = [];

    // 1. Process each scene
    for (let i = 0; i < scenes.length; i++) {
        const scene = scenes[i];
        const id = randomUUID();
        const imagePath = path.join(TEMP_DIR, `${id}.jpg`);
        const audioPath = await generateAudio(scene.narrative);
        const videoPath = path.join(TEMP_DIR, `${id}.mp4`);

        await downloadImage(scene.imagePrompt, imagePath);
        await createSceneVideo(imagePath, audioPath, videoPath);

        clipPaths.push(videoPath);

        if (onProgress) {
            onProgress(((i + 1) / scenes.length) * 80); // 80% progress for creation
        }
    }

    // 2. Concatenate clips
    const finalId = randomUUID();
    const finalPath = path.join(TEMP_DIR, `final-${finalId}.mp4`);

    return new Promise((resolve, reject) => {
        const command = ffmpeg();

        clipPaths.forEach(clip => command.input(clip));

        command
            .on("error", (err: any) => reject(err))
            .on("end", () => {
                if (onProgress) onProgress(100);
                resolve(`/temp/final-${finalId}.mp4`); // Return web-relative path
            })
            .mergeToFile(finalPath, TEMP_DIR);
    });
}
