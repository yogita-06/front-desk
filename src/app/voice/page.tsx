"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Volume2,
} from "lucide-react";
import { ReceptionistOrb } from "@/components/three/ReceptionistOrb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TranscriptEntry {
  id: string;
  speaker: "You" | "Aria (AI)";
  text: string;
  time: string;
}

export default function VoiceAiPage() {
  const [callActive, setCallActive] = useState(false);
  const [orbMode, setOrbMode] = useState<"idle" | "listening" | "speaking">("idle");
  const [durationSec, setDurationSec] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [speechSupported] = useState(() =>
    typeof window !== "undefined"
      ? "SpeechRecognition" in window || "webkitSpeechRecognition" in window
      : true
  );
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const sessionTokenRef = useRef("voice-session");

  useEffect(() => {
    if (!callActive) return;
    const interval = setInterval(() => setDurationSec((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [callActive]);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const speakText = (text: string) => {
    try {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      setOrbMode("speaking");
      utter.onend = () => {
        setOrbMode(callActive ? "listening" : "idle");
      };
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors in restricted environments
    }
  };

  const startBrowserVoice = () => {
    sessionTokenRef.current = `voice-${Date.now()}`;
    setCallActive(true);
    setDurationSec(0);
    setOrbMode("listening");

    const greeting =
      "Hello, this is Aria with ComfortPro Home Services. How can I help you today?";
    setTranscript([
      {
        id: `ai-init-${Date.now()}`,
        speaker: "Aria (AI)",
        text: greeting,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    speakText(greeting);

    if (!speechSupported) return;

    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SpeechRec as any)();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = async (event: any) => {
      const last = event.results[event.results.length - 1];
      if (!last?.isFinal) return;
      const userText = String(last[0].transcript).trim();
      if (!userText) return;

      setTranscript((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          speaker: "You",
          text: userText,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessSlug: "comfortpro-home-services",
          sessionToken: sessionTokenRef.current,
          channel: "voice_ai",
          message: userText,
        }),
      });
      const json = await res.json();
      const reply = json.reply || "Could you repeat that?";
      setTranscript((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          speaker: "Aria (AI)",
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      speakText(reply);
    };

    try {
      rec.onerror = () => {
        // Gracefully keep browser session active for manual/fallback interaction
      };
      rec.start();
      recognitionRef.current = rec;
    } catch {
      recognitionRef.current = null;
    }
  };

  const endCall = () => {
    setCallActive(false);
    setOrbMode("idle");
    recognitionRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="min-h-screen bg-[#050816] text-slate-50 flex flex-col">
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to HomeServe AI
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="default">Browser Web Speech Active</Badge>
          <Badge variant="neutral">PSTN Telephony (Vapi/Retell/Twilio): Not Connected</Badge>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 flex flex-col items-center text-center space-y-6">
          <ReceptionistOrb mode={orbMode} className="h-64 w-64 sm:h-72 sm:w-72" />

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2 text-sm font-medium">
              {orbMode === "listening" && (
                <span className="inline-flex items-center gap-1.5 text-cyan-400">
                  <Radio className="h-4 w-4 animate-pulse" /> Listening...
                </span>
              )}
              {orbMode === "speaking" && (
                <span className="inline-flex items-center gap-1.5 text-violet-400">
                  <Volume2 className="h-4 w-4 animate-pulse" /> Aria is speaking...
                </span>
              )}
              {orbMode === "idle" && (
                <span className="text-slate-400">Ready for browser voice session</span>
              )}
            </div>
            <div className="font-mono text-2xl font-bold">
              {formatDuration(durationSec)}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!callActive ? (
              <Button variant="gradient" size="lg" onClick={startBrowserVoice}>
                <Mic className="h-4 w-4" /> Start Browser Voice Session
              </Button>
            ) : (
              <Button variant="destructive" size="lg" onClick={endCall}>
                <PhoneOff className="h-4 w-4" /> End Call
              </Button>
            )}
          </div>

          {!speechSupported && (
            <p className="text-xs text-amber-400 flex items-center gap-1.5">
              <MicOff className="h-3.5 w-3.5" />
              Your browser does not support Web Speech Recognition. Try Chrome or Edge.
            </p>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0B1021] p-5 h-[420px] flex flex-col">
          <h2 className="text-sm font-semibold border-b border-slate-800 pb-3 mb-3">
            Live Transcription
          </h2>
          <div className="flex-1 overflow-y-auto space-y-3 text-sm">
            {transcript.length === 0 ? (
              <p className="text-xs text-slate-500">
                Click &ldquo;Start Browser Voice Session&rdquo; and speak naturally—for
                example: &ldquo;I need AC repair tomorrow in 78704.&rdquo;
              </p>
            ) : (
              transcript.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-[#131B36] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold text-blue-400">
                      {entry.speaker}
                    </span>
                    <span>{entry.time}</span>
                  </div>
                  <p className="text-xs leading-relaxed">{entry.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
