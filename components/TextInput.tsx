import React, { useRef } from 'react';
import { TAGS } from '../constants';
import { Wand2 } from 'lucide-react';

interface TextInputProps {
  text: string;
  setText: (t: string) => void;
}

const TextInput: React.FC<TextInputProps> = ({ text, setText }) => {
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  const insertTag = (tag: string) => {
    const textarea = textAreaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newText = text.substring(0, start) + ` ${tag} ` + text.substring(end);
    
    setText(newText);
    
    // Restore focus and cursor position (approximate)
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + tag.length + 2;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold">7. Contenido</h3>
        <span className="text-xs text-slate-500">{text.length} caracteres</span>
      </div>

      <div className="flex flex-wrap gap-2 mb-2">
        {TAGS.map((t) => (
          <button
            key={t.tag}
            onClick={() => insertTag(t.tag)}
            className="flex items-center space-x-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full text-xs text-slate-300 transition-colors"
            title={`Insertar ${t.label}`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="relative">
        <textarea
          ref={textAreaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe algo aquí para convertir a voz..."
          className="w-full h-40 bg-slate-900 border-slate-700 text-slate-100 rounded-xl p-4 text-base focus:ring-2 focus:ring-primary focus:border-transparent resize-none leading-relaxed"
        />
        <div className="absolute bottom-4 right-4 text-slate-600 pointer-events-none">
            <Wand2 className="w-5 h-5 opacity-20" />
        </div>
      </div>
    </div>
  );
};

export default TextInput;
