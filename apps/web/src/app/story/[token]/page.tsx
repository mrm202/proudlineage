'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { CheckCircle2, Mic, Sparkles, Square, Volume2 } from 'lucide-react';

interface PromptMeta {
  vault_name: string;
  person_name: string;
  prompt_text: string;
  cadence: string;
}

export default function ElderStoryPromptPage() {
  const { token } = useParams<{ token: string }>();
  const [meta, setMeta] = useState<PromptMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speakerName, setSpeakerName] = useState('');
  const [storyText, setStoryText] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordMs, setRecordMs] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startRef = useRef<number>(0);

  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    apiFetch<PromptMeta>(`/v1/story-prompts/${token}`)
      .then((res) => {
        setMeta(res);
        setSpeakerName(res.person_name);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Story link expired or invalid.'));
  }, [token]);

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : undefined;
      const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24_000 });
      chunksRef.current = [];
      startRef.current = Date.now();
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType ?? 'audio/webm' });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        setRecordMs(Math.max(1500, Date.now() - startRef.current));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start(250);
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      setError('Microphone access was blocked. You can still type your story below!');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) {
      setError('Please confirm all speakers present agree to save this family memory.');
      return;
    }
    if (!storyText.trim() && !recordedBlob) {
      setError('Record an audio clip or write a few sentences first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ upload_url: string | null }>(`/v1/story-prompts/${token}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          speaker_name: speakerName.trim() || 'Family Elder',
          story_text: storyText.trim() || undefined,
          include_audio: Boolean(recordedBlob),
          duration_ms: recordedBlob ? recordMs : undefined,
          size_bytes: recordedBlob ? recordedBlob.size : undefined,
          all_party_consent_attested: true,
        }),
      });
      if (recordedBlob && res.upload_url) {
        await fetch(res.upload_url, {
          method: 'PUT',
          headers: { 'Content-Type': 'audio/webm;codecs=opus' },
          body: recordedBlob,
        });
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save story right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-lg p-6 sm:p-10 space-y-6">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" /> Zero-Login Elder Voice Story
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800">{error}</div>
        )}

        {submitted ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 space-y-3 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h1 className="text-2xl font-extrabold text-stone-900">Dhanyawad! Story Saved to Your Family Vault</h1>
            <p className="text-sm text-stone-600">
              Your memory has been added to <strong>{meta?.vault_name}</strong> and linked for your Keepsake Book QR archive.
            </p>
            <Link
              href="/"
              className="inline-block mt-2 px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900"
            >
              Visit ProudLineage
            </Link>
          </div>
        ) : meta ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-2xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white p-6 space-y-2">
              <div className="text-xs font-semibold text-amber-300">
                {meta.vault_name} · Prompt for {meta.person_name}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug">&ldquo;{meta.prompt_text}&rdquo;</h1>
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your Name</label>
              <input
                value={speakerName}
                onChange={(e) => setSpeakerName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-4 py-3 text-base text-stone-900"
              />
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={toggleRecording}
                className={`w-full min-h-[68px] rounded-2xl text-white text-lg font-bold flex items-center justify-center gap-3 cursor-pointer shadow-sm transition-all ${
                  recording ? 'bg-rose-700 animate-pulse' : 'bg-emerald-800 hover:bg-emerald-900'
                }`}
              >
                {recording ? <Square className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                {recording ? 'Tap to Finish Recording' : 'Tap to Speak Your Story'}
              </button>

              {recordedUrl && (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4" /> Listen back before sending
                  </div>
                  <audio controls src={recordedUrl} className="w-full" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                Or write / add details below
              </label>
              <textarea
                rows={4}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="Write a few sentences in Hindi, Hinglish, or English..."
                className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-4 py-3 text-sm text-stone-900"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-stone-600 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Everyone speaking confirms consent to save this story privately inside <strong>{meta.vault_name}</strong>. No voiceprint biometrics are stored.
              </span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-4 rounded-full bg-amber-400 text-stone-950 font-extrabold text-sm hover:bg-amber-300 disabled:opacity-50 cursor-pointer shadow-md"
            >
              {busy ? 'Saving Your Story...' : 'Save Story to Family Book'}
            </button>
          </form>
        ) : !error ? (
          <div className="text-sm text-stone-500">Loading your family story prompt...</div>
        ) : null}
      </div>
    </div>
  );
}
