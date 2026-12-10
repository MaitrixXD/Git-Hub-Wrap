"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type AudioAPI = { enabled: boolean; muted: boolean; enable: () => void; toggleMute: () => void; cue: (name: "swell" | "impact" | "tick" | "chord") => void; settle: () => void };
const AudioContextValue = createContext<AudioAPI>({ enabled: false, muted: true, enable: () => {}, toggleMute: () => {}, cue: () => {}, settle: () => {} });

export function StoryAudioProvider({ children }: { children: ReactNode }) {
  const engine = useRef<{ context: AudioContext; master: GainNode; filter: BiquadFilterNode; padGain: GainNode } | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);

  const enable = useCallback(async () => {
    try {
      if (!engine.current) {
        const Context = window.AudioContext;
        const context = new Context();
        const master = context.createGain();
        master.gain.value = mutedRef.current ? 0 : 0.1;
        master.connect(context.destination);
        const pad = context.createOscillator();
        const filter = context.createBiquadFilter();
        const padGain = context.createGain();
        pad.type = "sine"; pad.frequency.value = 55; filter.type = "lowpass"; filter.frequency.value = 120;
        padGain.gain.value = 0.025; pad.connect(filter); filter.connect(padGain); padGain.connect(master); pad.start();
        const pulse = context.createOscillator(); const pulseGain = context.createGain(); const pulseLfo = context.createOscillator(); const pulseDepth = context.createGain();
        pulse.type = "sine"; pulse.frequency.value = 82; pulseGain.gain.value = 0.0025; pulseLfo.type = "sine"; pulseLfo.frequency.value = 0.12; pulseDepth.gain.value = 0.0018;
        pulseLfo.connect(pulseDepth); pulseDepth.connect(pulseGain.gain); pulse.connect(pulseGain); pulseGain.connect(master); pulse.start(); pulseLfo.start();
        engine.current = { context, master, filter, padGain };
      }
      await engine.current.context.resume();
      setEnabled(true);
      window.dispatchEvent(new Event("story-audio-enabled"));
    } catch { setEnabled(false); }
  }, []);

  useEffect(() => {
    const onGesture = () => { void enable(); };
    window.addEventListener("pointerdown", onGesture, { once: true, capture: true });
    window.addEventListener("keydown", onGesture, { once: true, capture: true });
    try { mutedRef.current = localStorage.getItem("codewrapped-muted") === "true"; setMuted(mutedRef.current); } catch { /* audio remains available */ }
    return () => { window.removeEventListener("pointerdown", onGesture, true); window.removeEventListener("keydown", onGesture, true); };
  }, [enable]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current; mutedRef.current = next; setMuted(next);
    try { localStorage.setItem("codewrapped-muted", String(next)); } catch { /* preference stays in memory */ }
    const audio = engine.current;
    if (audio) {
      const now = audio.context.currentTime;
      audio.master.gain.cancelScheduledValues(now);
      audio.master.gain.setTargetAtTime(next ? 0 : 0.1, now, 0.18);
    }
    if (!next) void enable();
  }, [enable]);

  const cue = useCallback((name: "swell" | "impact" | "tick" | "chord") => {
    const audio = engine.current;
    if (!audio || mutedRef.current || audio.context.state !== "running") return;
    try {
      const { context, master } = audio; const now = context.currentTime;
      if (name === "swell") { audio.filter.frequency.cancelScheduledValues(now); audio.filter.frequency.setTargetAtTime(720, now, 0.8); audio.padGain.gain.setTargetAtTime(0.045, now, 0.8); }
      const osc = context.createOscillator(); const gain = context.createGain();
      osc.connect(gain); gain.connect(master);
      const shapes = { swell: [48, 0.055, 0.9], impact: [42, 0.12, 0.42], tick: [1150, 0.018, 0.035], chord: [196, 0.07, 1.25] } as const;
      const [frequency, volume, duration] = shapes[name];
      osc.type = name === "tick" ? "sine" : "triangle"; osc.frequency.setValueAtTime(frequency, now);
      if (name === "chord") osc.frequency.exponentialRampToValueAtTime(392, now + duration);
      gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(volume, now + 0.025); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.start(now); osc.stop(now + duration + 0.03);
    } catch { /* all sound is optional */ }
  }, []);

  const settle = useCallback(() => {
    const audio = engine.current; if (!audio || mutedRef.current) return;
    try { const now=audio.context.currentTime; audio.filter.frequency.setTargetAtTime(150,now,.7); audio.padGain.gain.setTargetAtTime(.018,now,.7); } catch { /* keep the existing ambience */ }
  }, []);

  return <AudioContextValue.Provider value={{ enabled, muted, enable, toggleMute, cue, settle }}>{children}</AudioContextValue.Provider>;
}

export function useStoryAudio() { return useContext(AudioContextValue); }

export function StorySoundControl() {
  const { enabled, muted, enable, toggleMute } = useStoryAudio();
  return <>
    {!enabled && <button className="story-sound-hint" type="button" onClick={enable}>Tap to enable sound</button>}
    <button className="story-sound-toggle" type="button" aria-label={muted ? "Unmute intro sound" : "Mute intro sound"} aria-pressed={!muted} onClick={toggleMute}>
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M3 8v4h3l4 3V5L6 8H3Z"/><path className={muted ? "is-muted" : ""} d={muted ? "m13 8 4 4m0-4-4 4" : "M13 7a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"}/></svg>
    </button>
  </>;
}
