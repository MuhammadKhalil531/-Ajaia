"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import Toolbar from "./Toolbar";

type SaveStatus = "idle" | "saving" | "saved" | "error";

type EditorProps = {
  initialContent: string;
  onSave: (html: string) => Promise<boolean>;
  saveStatus: SaveStatus;
  setSaveStatus: (s: SaveStatus) => void;
};

export default function Editor({ initialContent, onSave, saveStatus, setSaveStatus }: EditorProps) {
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useEditor({
    extensions: [StarterKit],
    content: initialContent,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      setSaveStatus("saving");
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        const ok = await onSave(editor.getHTML());
        setSaveStatus(ok ? "saved" : "error");
        if (!ok) {
          // retry once after 3s
          setTimeout(async () => {
            setSaveStatus("saving");
            const retried = await onSave(editor.getHTML());
            setSaveStatus(retried ? "saved" : "error");
          }, 3000);
        }
      }, 800);
    },
  });

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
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
