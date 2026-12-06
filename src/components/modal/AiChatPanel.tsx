import { useEffect, useRef, useState } from "react";
import { lookupService, type LookupItem } from "../../services/lookupService";
import aiWriterBlue from "../../assets/aiWriterBlue.png";

// Chat-styled shell for the A.I Writer and (UI only for now) A.I Images.
//
// Restyle only: "A.I Writer" mode still drives the existing highlight ->
// partlyRewrite -> "AI Rewritten Text" approve/copy flow through the same
// props the old floating popup used (prompt / onPromptChange / onGenerate).
// The chat bubbles are a visual log of what was sent, not a conversation
// backend. "A.I Images" has no functionality yet -- it only echoes the prompt.

type Mode = "writer" | "images";
type Message = { id: number; from: "user" | "ai"; text: string; time: string };

interface Props {
  selectedWriterId: number | null;
  onSelectWriter: (value: number | null) => void;
  prompt: string;
  onPromptChange: (value: string) => void;
  onGenerate: () => void;
  isRewriting?: boolean;
  userInitial?: string;
}

const MODE_LABEL: Record<Mode, string> = { writer: "A.I Writer", images: "A.I Images" };
const MODE_PLACEHOLDER: Record<Mode, string> = {
  writer: "Enter A Prompt Here",
  images: "Generate a banner image for...",
};

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function AiChatPanel({
  selectedWriterId,
  onSelectWriter,
  prompt,
  onPromptChange,
  onGenerate,
  isRewriting,
  userInitial = "U",
}: Props) {
  const [mode, setMode] = useState<Mode>("writer");
  const [messages, setMessages] = useState<Message[]>([]);
  const [writerOptions, setWriterOptions] = useState<LookupItem[]>([]);
  const [imagePrompt, setImagePrompt] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  // Same dropdown source the old popup used.
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const options = await lookupService.getAIWriterDropdowns();
        if (!isMounted) return;
        setWriterOptions(options);
        if (options.length > 0 && (selectedWriterId === null || !options.some((o) => o.id === selectedWriterId))) {
          onSelectWriter(options[0].id);
        }
      } catch (error) {
        console.error("Failed to load AI writer dropdown options:", error);
        if (isMounted) setWriterOptions([]);
      }
    };
    void load();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const value = mode === "writer" ? prompt : imagePrompt;
  const setValue = mode === "writer" ? onPromptChange : setImagePrompt;

  const push = (from: Message["from"], text: string) => {
    idRef.current += 1;
    setMessages((current) => [...current, { id: idRef.current, from, text, time: nowLabel() }]);
  };

  const handleSend = () => {
    const text = value.trim();
    if (!text || isRewriting) return;
    push("user", text);
    if (mode === "writer") {
      onGenerate();
    } else {
      // UI only: no image generation backend yet.
      push("ai", "Image generation is coming soon.");
      setImagePrompt("");
    }
  };

  return (
    <div className="flex min-h-72 flex-1 flex-col rounded-2xl bg-gray-50 p-3">
      <div className="flex-1 space-y-3 overflow-y-auto px-1 py-2">
        {messages.length === 0 && (
          <p className="pt-6 text-center text-xs text-gray-400">
            {mode === "writer"
              ? "Highlight text in the email, then send it here to rewrite it."
              : "Describe the image you want. Generation isn't available yet."}
          </p>
        )}
        {messages.map((message) =>
          message.from === "user" ? (
            <div key={message.id} className="flex flex-col items-end">
              <div className="flex items-end gap-2">
                <div className="max-w-[80%] rounded-xl bg-white px-3 py-2 text-xs leading-5 text-gray-700 shadow-sm">
                  {message.text}
                </div>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-white">
                  {userInitial}
                </div>
              </div>
              <span className="mt-1 text-[10px] text-gray-400">You · {message.time}</span>
            </div>
          ) : (
            <div key={message.id} className="flex flex-col items-start">
              <div className="flex items-end gap-2">
                <img src={aiWriterBlue} alt="" className="h-7 w-7 shrink-0 rounded-full bg-white p-1" />
                <div className="max-w-[80%] rounded-xl bg-cyan-100 px-3 py-2 text-xs leading-5 text-gray-700">
                  {message.text}
                </div>
              </div>
              <span className="mt-1 text-[10px] text-gray-400">Just now · AI Newsletter</span>
            </div>
          )
        )}
        <div ref={endRef} />
      </div>

      <div className="mt-2">
        <div className="relative mb-2 inline-block">
          <select
            value={mode}
            onChange={(event) => setMode(event.target.value as Mode)}
            className="appearance-none rounded-lg border border-blue-200 bg-white py-1.5 pl-3 pr-7 text-xs font-medium text-blue-600 focus:outline-none"
          >
            {(Object.keys(MODE_LABEL) as Mode[]).map((key) => (
              <option key={key} value={key}>{MODE_LABEL[key]}</option>
            ))}
          </select>
          <svg className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {mode === "writer" && writerOptions.length > 1 && (
          <select
            value={selectedWriterId ?? ""}
            onChange={(event) => onSelectWriter(Number(event.target.value))}
            className="mb-2 ml-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 focus:outline-none"
          >
            {writerOptions.map((option) => (
              <option key={option.id} value={option.id}>{option.name}</option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2 shadow-sm">
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSend();
            }}
            placeholder={MODE_PLACEHOLDER[mode]}
            className="min-w-0 flex-1 bg-transparent text-sm text-gray-700 placeholder-gray-400 focus:outline-none"
          />
          <button type="button" title="Voice input (coming soon)" className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 14a3 3 0 003-3V6a3 3 0 10-6 0v5a3 3 0 003 3zm6-3a6 6 0 01-12 0m6 6v3" />
            </svg>
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()} // don't steal focus/selection from the editor
            onClick={handleSend}
            disabled={isRewriting}
            title="Send"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-200 transition-colors hover:bg-blue-300 disabled:opacity-60"
          >
            <img src={aiWriterBlue} className="h-5 w-5" alt="" />
          </button>
        </div>
      </div>
    </div>
  );
}