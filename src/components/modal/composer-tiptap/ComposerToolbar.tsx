import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
  Eraser,
  Undo2,
  Redo2,
  IndentIncrease,
  IndentDecrease,
  Italic as _unused,
  ChevronDown,
} from "lucide-react";
import type { ComposerEditorHandle } from "./ComposerRichTextEditor";

// The handle has no line-height API yet. These optional members let the new
// line-spacing button compile; add real implementations to the handle when ready.
type EditorWithLineHeight = ComposerEditorHandle & {
  getLineHeight?: () => string;
  setLineHeight?: (value: string) => void;
};

const LINE_HEIGHTS = ["1.2", "1.5", "1.8"];

const HEADING_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "H1" },
  { value: 1, label: "H2" },
  { value: 2, label: "H3" },
  { value: 3, label: "H4" },
  { value: 4, label: "H5" },
  { value: 5, label: "H6" },
  { value: 6, label: "H7" },
];

const preventBlur = (event: MouseEvent<HTMLElement>) => {
  const target = event.target as HTMLInputElement;
  if (target.tagName === "INPUT" && target.type === "color") return;
  event.preventDefault();
};

// Module scope on purpose: declaring these inside ComposerToolbar would remount them mid-click.
function Btn({
  onClick,
  active,
  activeClass = "text-green-600",
  idleClass = "text-slate-700",
  title,
  children,
  disabled,
}: {
  onClick: () => void;
  active?: boolean;
  activeClass?: string;
  idleClass?: string;
  title: string;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={preventBlur}
      onClick={onClick}
      title={title}
      className={`flex h-9 min-w-9 shrink-0 items-center justify-center rounded-md px-1 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent ${
        active ? activeClass : idleClass
      }`}
    >
      {children}
    </button>
  );
}

const Divider = ({ tall }: { tall?: boolean }) => (
  <span
    className={`mx-2 w-px shrink-0 bg-slate-200 ${tall ? "h-7" : "h-5"}`}
    aria-hidden
  />
);

const LineSpacingIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-4.5 w-4.5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M7 4v16M4 7l3-3 3 3M4 17l3 3 3-3" />
    <path d="M14 6h7M14 12h7M14 18h7" />
  </svg>
);

export function ComposerToolbar({
  activeEditor,
  disabled,
}: {
  activeEditor: ComposerEditorHandle | null;
  disabled?: boolean;
}) {
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");
  const editor = activeEditor as EditorWithLineHeight | null;
  const isDisabled = disabled || !activeEditor;
  const linkActive = activeEditor?.isLinkActive() ?? false;
  const headingLevel = activeEditor?.getHeadingLevel() ?? 0;

  // Native <select> stays on top (invisible) for behavior; the visible label is custom.
  const selectOverlay =
    "absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed";

  const cycleLineHeight = () => {
    if (!editor?.setLineHeight) return;
    const current = editor.getLineHeight?.() ?? "";
    const next = LINE_HEIGHTS[(LINE_HEIGHTS.indexOf(current) + 1) % LINE_HEIGHTS.length];
    editor.setLineHeight(next);
  };

  const openLinkDialog = () => {
    if (!activeEditor) return;
    const details = activeEditor.getLinkDetails();
    setLinkText(details.text);
    setLinkUrl(details.url);
    setLinkError("");
    setLinkDialogOpen(true);
  };

  const closeLinkDialog = () => {
    setLinkDialogOpen(false);
    setLinkError("");
  };

  const saveLink = () => {
    const text = linkText.trim();
    const enteredUrl = linkUrl.trim();
    if (!text || !enteredUrl) {
      setLinkError("Enter both link text and a URL.");
      return;
    }

    const url = /^[a-z][a-z\d+.-]*:/i.test(enteredUrl)
      ? enteredUrl
      : `https://${enteredUrl}`;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      setLinkError("Enter a valid URL.");
      return;
    }
    if (!["http:", "https:", "mailto:", "tel:"].includes(parsedUrl.protocol)) {
      setLinkError("Use an http, https, mailto, or tel URL.");
      return;
    }

    activeEditor?.setLink(url, text);
    closeLinkDialog();
  };

  useEffect(() => {
    if (!linkDialogOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLinkDialogOpen(false);
        setLinkError("");
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [linkDialogOpen]);

  const QUICK_COLORS = [
  { name: "Black", hex: "#000000" },
  { name: "Blue", hex: "#2f6fdc" },
  { name: "Red", hex: "#ef4444" },
  ] as const;
  
  return (
    <div className={`rounded-2xl bg-white pb-4 pt-4 px-0 ${isDisabled ? "opacity-60" : ""}`}>
      <p className="mb-3 text-[15px] font-normal text-slate-400">Formatting</p>

      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        <Btn disabled={isDisabled} onClick={() => activeEditor?.undo()} title="Undo" idleClass="text-slate-500">
          <Undo2 className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.redo()} title="Redo" idleClass="text-slate-500">
          <Redo2 className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Divider />

        {/* Heading: shows H with subscript level */}
        <div className="relative flex h-9 w-7 shrink-0 items-center justify-between rounded-md text-slate-800 hover:bg-slate-100">
          <span className="text-[13px] leading-none">
            {headingLevel === 0 ? (
              "H"
            ) : (
              <>
                H<sub className="text-[9px]">{headingLevel}</sub>
              </>
            )}
          </span>
          <ChevronDown className="h-3 w-3 shrink-0 text-slate-500" strokeWidth={1.75} />
          <select
            disabled={isDisabled}
            value={headingLevel}
            onChange={(e) => activeEditor?.setHeading(Number(e.target.value) as 0 | 1 | 2 | 3 | 4 | 5 | 6)}
            className={selectOverlay}
            title="Text style"
          >
            {HEADING_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <Divider />

        {/* B / I / U as text glyphs */}
        <Btn
          disabled={isDisabled}
          onClick={() => activeEditor?.toggleBold()}
          active={activeEditor?.isActive("bold")}
          activeClass="text-slate-900"
          idleClass="text-slate-800"
          title="Bold"
        >
          <span className="text-[13px] font-bold">B</span>
        </Btn>
        <Btn
          disabled={isDisabled}
          onClick={() => activeEditor?.toggleItalic()}
          active={activeEditor?.isActive("italic")}
          activeClass="text-slate-900"
          idleClass="text-slate-500"
          title="Italic"
        >
          <span className="font-serif text-[13px] italic">I</span>
        </Btn>
        <Btn
          disabled={isDisabled}
          onClick={() => activeEditor?.toggleUnderline()}
          active={activeEditor?.isActive("underline")}
          activeClass="text-slate-900"
          idleClass="text-slate-500"
          title="Underline"
        >
          <span className="text-[13px]  underline underline-offset-2">U</span>
        </Btn>
        <Divider />

        {/* Text color: locked while inside a link */}
        <div className="flex shrink-0 items-center gap-1">
            {QUICK_COLORS.map(({ name, hex }) => (
              <button
                key={name}
                type="button"
                disabled={isDisabled || linkActive}
                onMouseDown={preventBlur}
                onClick={() => activeEditor?.setColor(hex)}
                title={
                  linkActive
                    ? "Links are always blue and can't be recolored"
                    : `Text color: ${name}`
                }
                style={{ backgroundColor: hex }}
                className="h-4 w-4 cursor-pointer rounded-sm border border-slate-300/60 transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
              />
            ))}
          <label
            className={`flex h-8 items-center gap-0.5 rounded-md px-1 hover:bg-slate-100 ${
              isDisabled || linkActive ? "opacity-40" : ""
            }`}
            title={linkActive ? "Links are always blue and can't be recolored" : "Text color"}
          >
            <input
              type="color"
              disabled={isDisabled || linkActive}
              onMouseDown={preventBlur}
              onChange={(e) => activeEditor?.setColor(e.target.value)}
              defaultValue="#2f6fdc"
              className="h-4 w-4 cursor-pointer appearance-none rounded-sm border-0 bg-transparent p-0 disabled:cursor-not-allowed [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0"
            />
            <ChevronDown className="h-3 w-3 text-slate-500" strokeWidth={1.75} />
          </label>
        </div>

        <Btn
          disabled={isDisabled}
          active={linkActive}
          activeClass="bg-blue-100"
          title="Create or edit link"
          onClick={openLinkDialog}
        >
          <LinkIcon className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn
          disabled={isDisabled || !linkActive}
          title="Remove link"
          onClick={() => activeEditor?.unsetLink()}
          idleClass="text-slate-500"
        >
          <Unlink className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.clearFormatting()} title="Clear formatting">
          <Eraser className="h-5 w-5" strokeWidth={1.75} />
        </Btn>

        <Btn disabled={isDisabled} onClick={() => activeEditor?.setAlign("left")} active={activeEditor?.isActive({ textAlign: "left" })} title="Align left">
          <AlignLeft className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.setAlign("center")} active={activeEditor?.isActive({ textAlign: "center" })} title="Align center">
          <AlignCenter className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.setAlign("right")} active={activeEditor?.isActive({ textAlign: "right" })} title="Align right">
          <AlignRight className="h-5 w-5" strokeWidth={1.75} />
        </Btn>

        <Btn disabled={isDisabled} onClick={cycleLineHeight} title="Line spacing">
          <LineSpacingIcon />
        </Btn>

        <Divider tall />

        <Btn disabled={isDisabled} onClick={() => activeEditor?.toggleBulletList()} active={activeEditor?.isActive("bulletList")} title="Bullet list">
          <List className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.toggleOrderedList()} active={activeEditor?.isActive("orderedList")} title="Numbered list">
          <ListOrdered className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.outdent()} title="Decrease indent">
          <IndentDecrease className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
        <Btn disabled={isDisabled} onClick={() => activeEditor?.indent()} title="Increase indent">
          <IndentIncrease className="h-5 w-5" strokeWidth={1.75} />
        </Btn>
      </div>

      {linkDialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeLinkDialog();
        }}>
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="composer-link-dialog-title"
            onSubmit={(event) => {
              event.preventDefault();
              saveLink();
            }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 id="composer-link-dialog-title" className="mb-5 text-lg font-semibold text-slate-900">
              {linkUrl ? "Edit link" : "Create link"}
            </h2>
            <label className="mb-4 block text-sm font-medium text-slate-700">
              Text
              <input
                autoFocus
                type="text"
                value={linkText}
                onChange={(event) => setLinkText(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                placeholder="Text to display"
              />
            </label>
            <label className="mb-4 block text-sm font-medium text-slate-700">
              Absolute URL
              <input
                type="text"
                inputMode="url"
                value={linkUrl}
                onChange={(event) => setLinkUrl(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                placeholder="https://example.com"
              />
            </label>
            {linkError && <p role="alert" className="mb-4 text-sm text-red-600">{linkError}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeLinkDialog}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {linkUrl ? "Save link" : "Create link"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}