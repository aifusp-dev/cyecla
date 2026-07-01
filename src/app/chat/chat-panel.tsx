"use client";

import { useEffect, useRef, useState } from "react";

type Message = { id: string; role: "user" | "model"; content: string };

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  onresult: ((event: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

export function ChatPanel({ initialMessages }: { initialMessages: Message[] }) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SpeechRecognitionCtor) setMicSupported(true);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function startListening() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "es-ES";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  async function handleSend() {
    const question = input.trim();
    if (!question || pending) return;

    setError(null);
    setInput("");
    setMessages((prev) => [...prev, { id: `tmp-${Date.now()}`, role: "user", content: question }]);
    setPending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al consultar la IA.");

      setMessages((prev) => [...prev, { id: `tmp-${Date.now()}-a`, role: "model", content: data.answer }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al consultar la IA.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-[60vh] border border-neutral-800 rounded-lg overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-neutral-500 text-center pt-10">
            Pregunta algo sobre tus datos, ej. &ldquo;¿Cuánto sumamos en Importe para Talleres Martinez?&rdquo;
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
              m.role === "user" ? "ml-auto bg-white text-black" : "bg-neutral-900 text-neutral-100"
            }`}
          >
            {m.content}
          </div>
        ))}
        {pending && <div className="text-sm text-neutral-500">Pensando...</div>}
        {error && <div className="text-sm text-red-400">{error}</div>}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-neutral-800 p-3 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          placeholder="Escribe tu pregunta..."
          className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500"
        />
        {micSupported && (
          <button
            type="button"
            onClick={startListening}
            disabled={listening}
            className={`rounded-lg px-3 py-2 text-sm ${
              listening ? "bg-red-500/20 text-red-300" : "bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
            }`}
            aria-label="Hablar"
          >
            🎤
          </button>
        )}
        <button
          type="button"
          onClick={handleSend}
          disabled={pending || !input.trim()}
          className="bg-white text-black text-sm font-semibold rounded-lg px-4 py-2 hover:opacity-90 disabled:opacity-50"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
