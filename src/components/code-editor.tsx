"use client";

import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { sql } from "@codemirror/lang-sql";
import { oneDark } from "@codemirror/theme-one-dark";
import { useT } from "@/components/i18n-provider";
import { resolveTheme, useTheme } from "@/lib/theme";

export type EditorLanguage = "js" | "jsx" | "sql" | "html";

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  language: EditorLanguage;
  height?: string;
  readOnly?: boolean;
  ariaLabel?: string;
};

export function CodeEditor({
  value,
  onChange,
  language,
  height = "320px",
  readOnly = false,
  ariaLabel,
}: CodeEditorProps) {
  const t = useT();
  const { theme } = useTheme();
  const dark = resolveTheme(theme) === "dark";

  const extensions = useMemo(() => {
    switch (language) {
      case "jsx":
        return [javascript({ jsx: true, typescript: false })];
      case "sql":
        return [sql()];
      case "html":
        return [html()];
      case "js":
      default:
        return [javascript({ jsx: false, typescript: false })];
    }
  }, [language]);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface" aria-label={ariaLabel ?? t("Редактор кода")}>
      <CodeMirror
        value={value}
        onChange={onChange}
        height={height}
        theme={dark ? oneDark : "light"}
        extensions={extensions}
        editable={!readOnly}
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLineGutter: false,
          highlightActiveLine: true,
          autocompletion: false,
          closeBrackets: true,
          bracketMatching: true,
          indentOnInput: true,
          tabSize: 2,
        }}
      />
    </div>
  );
}
