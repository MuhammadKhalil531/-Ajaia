"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import Toolbar from "./Toolbar";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type EditorProps = {
  initialContent: string;
  onSave: (html: string) => Promise<"ok" | "error" | "revoked">;
  saveStatus: SaveStatus;
  setSaveStatus: (s: SaveStatus) => void;
  onAccessRevoked: () => void;
};

export default function Editor({ initialContent, onSave, saveStatus, setSaveStatus, onAccessRevoked }: EditorProps) {
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // track the latest unsaved HTML so we can flush it on unmount
  const pendingHtmlRef = useRef<string | null>(null);

  const editor = useEditor({
    extensions: [StarterKit],
    content: initialContent,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      pendingHtmlRef.current = html;
      setSaveStatus("saving");
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (retryRef.current) clearTimeout(retryRef.current);
      debounceRef.current = setTimeout(async () => {
        pendingHtmlRef.current = null;
        const result = await onSave(html);
        if (result === "revoked") {
          onAccessRevoked();
          return;
        }
        setSaveStatus(result === "ok" ? "saved" : "error");
        if (result === "error") {
          // retry once after 3s; if it comes back revoked, surface the banner
          retryRef.current = setTimeout(async () => {
            setSaveStatus("saving");
            const retried = await onSave(html);
            if (retried === "revoked") {
              onAccessRevoked();
            } else {
              setSaveStatus(retried === "ok" ? "saved" : "error");
            }
          }, 3000);
        }
      }, 800);
    },
  });

  useEffect(() => {
    function flushOnUnload() {
      // best-effort beacon flush; fires synchronously before page unload
      if (pendingHtmlRef.current !== null) {
        onSave(pendingHtmlRef.current);
      }
    }
    window.addEventListener("beforeunload", flushOnUnload);
    return () => {
      window.removeEventListener("beforeunload", flushOnUnload);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (retryRef.current) clearTimeout(retryRef.current);
      // flush if unmounting mid-debounce (SPA navigation)
      if (pendingHtmlRef.current !== null) {
        onSave(pendingHtmlRef.current);
      }
    };
    // onSave is stable (useCallback in EditorShell), so this is safe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!editor) return null;

  return (
    <div>
      {/* Sticky toolbar */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-2 flex items-center justify-between">
        <Toolbar editor={editor} />
        <span className="text-xs text-gray-400 ml-4 shrink-0">
          {saveStatus === "saving" && "Saving…"}
          {saveStatus === "saved" && "Saved"}
          {saveStatus === "error" && (
            <span className="text-red-500">Couldn&apos;t save — retrying</span>
          )}
        </span>
      </div>

      <EditorContent editor={editor} className="px-6" />
    </div>
  );
}
