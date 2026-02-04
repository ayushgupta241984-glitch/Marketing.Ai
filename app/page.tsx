"use client";

import { useState } from "react";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";

export default function Home() {
  const [campaign, setCampaign] = useState("");
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!campaign) return;

    setLoading(true);
    setProgress(0);
    setVideoUrl(null);

    try {
      // Start generation
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaign, duration }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start generation");

      const jobId = data.id;

      // Poll status
      const interval = setInterval(async () => {
        const pollRes = await fetch(`/api/generate?id=${jobId}`);
        const job = await pollRes.json();

        if (job.status === 'failed') {
          clearInterval(interval);
          setLoading(false);
          alert(`Error: ${job.error}`);
        } else if (job.status === 'completed') {
          clearInterval(interval);
          setProgress(100);
          setVideoUrl(job.url);
          setLoading(false);
        } else {
          setProgress(job.progress);
        }
      }, 2000); // Check every 2s

    } catch (error) {
      console.error(error);
      setLoading(false);
      alert("Something went wrong. Check console.");
    }
  };

  return (
    <main>
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>

      <div className="container text-center">
        {/* Header */}
        <div className="badge">
          <Sparkles size={16} />
          <span>Zero-Cost AI Engine</span>
        </div>

        <h1 className="title">
          Create <span className="text-gradient">Viral Marketing</span> Videos
        </h1>

        <p className="subtitle">
          Generate 90-second cinematic videos for your business instantly.
          No credit card. No limits. Pure AI magic.
        </p>

        {/* Generator Card */}
        <div className="glass-panel">
          <div className="input-group">
            <label className="label">Campaign Description</label>
            <textarea
              className="input-field"
              rows={4}
              style={{ resize: "none" }}
              placeholder="Describe your marketing campaign (e.g., 'A futuristic sneaker commercial showcasing speed and comfort in a neon city...')"
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
            />
          </div>

          <div className="input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="label" style={{ marginBottom: 0 }}>Video Duration</span>
              <span style={{ color: '#d946ef', fontWeight: 600 }}>{duration}s</span>
            </div>
            <input
              type="range"
              min="15"
              max="90"
              step="5"
              className="slider"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || !campaign}
            className="btn-primary"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                <span>Generating Magic... {progress}%</span>
              </>
            ) : (
              <>
                <Sparkles size={20} />
                <span>Generate Video</span>
              </>
            )}
          </button>
        </div>

        {/* Results Section */}
        {videoUrl && (
          <div className="glass-panel" style={{ marginTop: '2rem' }}>
            <h3 className="label" style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'white' }}>Your Video is Ready</h3>
            <div className="video-container">
              <video src={videoUrl} controls preload="metadata"></video>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
