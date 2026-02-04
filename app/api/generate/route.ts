import { NextResponse } from "next/server";
import { generateScript } from "@/lib/gemini";
import { generateFullVideo } from "@/lib/video";
import { randomUUID } from "crypto";

// Simple in-memory job store
// Note: In a serverless production environment (like Vercel), this map would be cleared on cold starts.
// For local development or long-running servers, this works fine.
const jobs = new Map<string, { status: string; progress: number; url?: string; error?: string }>();

export async function POST(req: Request) {
    try {
        const { campaign, duration } = await req.json();

        const id = randomUUID();
        jobs.set(id, { status: "starting", progress: 0 });

        // Start processing in background
        (async () => {
            try {
                console.log(`[Job ${id}] Starting generation for: ${campaign}`);

                jobs.set(id, { status: "scripting", progress: 5 });
                const script = await generateScript(campaign, duration);
                console.log(`[Job ${id}] Script generated with ${script.length} scenes`);

                jobs.set(id, { status: "generating_media", progress: 15 });
                const videoUrl = await generateFullVideo(script, (p) => {
                    // Map 0-100 logic (video gen) to 15-95 global progress
                    const globalProgress = 15 + (p * 0.8);
                    jobs.set(id, { status: "assembling", progress: Math.floor(globalProgress) });
                });

                jobs.set(id, { status: "completed", progress: 100, url: videoUrl });
                console.log(`[Job ${id}] Completed: ${videoUrl}`);
            } catch (error: any) {
                console.error(`[Job ${id}] Failed:`, error);
                jobs.set(id, { status: "failed", progress: 0, error: error.message || "Generation failed" });
            }
        })();

        return NextResponse.json({ id });
    } catch (error) {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id || !jobs.has(id)) {
        return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json(jobs.get(id));
}
