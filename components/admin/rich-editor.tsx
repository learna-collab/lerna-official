"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import Image from "@tiptap/extension-image";
import { useEffect } from "react";

import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Quote,
  Heading1,
  Heading2,
  Heading3,
  Link as LinkIcon,
  Highlighter,
  Minus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ImageIcon,
} from "lucide-react";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export default function RichEditor({ value, onChange }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
      }),
      Highlight,
      HorizontalRule,
      Image,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],

    content: value || "",

    onUpdate({ editor }) {
      onChange(editor.getHTML());
    },

    editorProps: {
      attributes: {
        class: [
          "tiptap",
          "min-h-[380px]",
          "px-5 py-6",
          "text-base text-gray-800",
          "leading-7",
          "outline-none",

          // Paragraphs
          "[&_p]:m-0",
          "[&_p]:mb-4",
          "[&_p]:leading-7",
          "[&_p:last-child]:mb-0",

          // Headings
          "[&_h1]:mt-8 [&_h1]:mb-4",
          "[&_h1]:text-3xl [&_h1]:font-bold",
          "[&_h1]:leading-tight [&_h1]:tracking-tight",

          "[&_h2]:mt-7 [&_h2]:mb-3",
          "[&_h2]:text-2xl [&_h2]:font-bold",
          "[&_h2]:leading-tight [&_h2]:tracking-tight",

          "[&_h3]:mt-6 [&_h3]:mb-3",
          "[&_h3]:text-xl [&_h3]:font-semibold",
          "[&_h3]:leading-snug",

          // Lists
          "[&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-7",
          "[&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-7",
          "[&_li]:my-1 [&_li]:pl-1",
          "[&_li]:leading-7",
          "[&_li_p]:mb-1",

          // Blockquotes
          "[&_blockquote]:my-6",
          "[&_blockquote]:border-l-4",
          "[&_blockquote]:border-brand-blue",
          "[&_blockquote]:rounded-r-lg",
          "[&_blockquote]:bg-blue-50",
          "[&_blockquote]:px-5 [&_blockquote]:py-4",
          "[&_blockquote]:text-gray-700",
          "[&_blockquote]:italic",
          "[&_blockquote_p]:mb-0",

          // Links
          "[&_a]:text-brand-blue",
          "[&_a]:underline",
          "[&_a]:underline-offset-2",

          // Images
          "[&_img]:my-6",
          "[&_img]:max-w-full",
          "[&_img]:h-auto",
          "[&_img]:rounded-2xl",
          "[&_img]:shadow-md",

          // Horizontal divider
          "[&_hr]:my-8",
          "[&_hr]:border-gray-200",

          // Inline formatting
          "[&_strong]:font-bold",
          "[&_em]:italic",
          "[&_mark]:rounded",
          "[&_mark]:bg-yellow-200",
          "[&_mark]:px-1",

          // Text selection
          "selection:bg-blue-100",
        ].join(" "),
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "");
    }
  }, [value, editor]);

  if (!editor) return null;

  const buttonClass = (active: boolean) =>
    `inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
      active
        ? "bg-brand-blue text-white border-brand-blue shadow-sm"
        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
    }`;

  const addLink = () => {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Enter URL", previousUrl || "https://");

    if (url === null) return;

    if (url === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor.chain().focus().setLink({ href: url }).run();
  };

  const addImage = () => {
    const url = window.prompt("Paste image URL");

    if (!url) return;

    editor.chain().focus().setImage({ src: url }).run();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* TOOLBAR */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-gray-200 bg-gray-50/95 px-3 py-3 backdrop-blur">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={buttonClass(editor.isActive("bold"))}
          title="Bold"
          aria-label="Bold"
        >
          <Bold size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={buttonClass(editor.isActive("italic"))}
          title="Italic"
          aria-label="Italic"
        >
          <Italic size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={buttonClass(editor.isActive("underline"))}
          title="Underline"
          aria-label="Underline"
        >
          <UnderlineIcon size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={buttonClass(editor.isActive("highlight"))}
          title="Highlight"
          aria-label="Highlight"
        >
          <Highlighter size={16} />
        </button>

        <div className="mx-1 h-6 w-px bg-gray-300" />

        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
          className={buttonClass(editor.isActive("heading", { level: 1 }))}
          title="Heading 1"
          aria-label="Heading 1"
        >
          <Heading1 size={16} />
        </button>

        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={buttonClass(editor.isActive("heading", { level: 2 }))}
          title="Heading 2"
          aria-label="Heading 2"
        >
          <Heading2 size={16} />
        </button>

        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className={buttonClass(editor.isActive("heading", { level: 3 }))}
          title="Heading 3"
          aria-label="Heading 3"
        >
          <Heading3 size={16} />
        </button>

        <div className="mx-1 h-6 w-px bg-gray-300" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={buttonClass(editor.isActive("bulletList"))}
          title="Bullet List"
          aria-label="Bullet List"
        >
          <List size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={buttonClass(editor.isActive("orderedList"))}
          title="Numbered List"
          aria-label="Numbered List"
        >
          <ListOrdered size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={buttonClass(editor.isActive("blockquote"))}
          title="Quote"
          aria-label="Quote"
        >
          <Quote size={16} />
        </button>

        <div className="mx-1 h-6 w-px bg-gray-300" />

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={buttonClass(editor.isActive({ textAlign: "left" }))}
          title="Align Left"
          aria-label="Align Left"
        >
          <AlignLeft size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={buttonClass(editor.isActive({ textAlign: "center" }))}
          title="Align Center"
          aria-label="Align Center"
        >
          <AlignCenter size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={buttonClass(editor.isActive({ textAlign: "right" }))}
          title="Align Right"
          aria-label="Align Right"
        >
          <AlignRight size={16} />
        </button>

        <div className="mx-1 h-6 w-px bg-gray-300" />

        <button
          type="button"
          onClick={addLink}
          className={buttonClass(editor.isActive("link"))}
          title="Insert Link"
          aria-label="Insert Link"
        >
          <LinkIcon size={16} />
        </button>

        <button
          type="button"
          onClick={addImage}
          className={buttonClass(false)}
          title="Insert Image"
          aria-label="Insert Image"
        >
          <ImageIcon size={16} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={buttonClass(false)}
          title="Divider"
          aria-label="Insert Divider"
        >
          <Minus size={16} />
        </button>
      </div>

      {/* EDITOR */}
      <div className="bg-white">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
