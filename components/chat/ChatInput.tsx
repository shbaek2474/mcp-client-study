'use client';

import { useState, KeyboardEvent } from 'react';
import { Send } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = () => {
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-lime-700 bg-black p-2 sm:p-3">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-2 mb-2 font-mono">
          <span className="text-lime-400 text-xs font-bold">C:\INPUT&gt;</span>
          {/* 힌트 - 모바일에서 축약 */}
          <span className="text-zinc-600 text-[10px] hidden sm:inline">
            [ENTER:SEND | SHIFT+ENTER:NEWLINE]
          </span>
          <span className="text-zinc-600 text-[9px] sm:hidden">
            [ENTER:전송]
          </span>
        </div>
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="TYPE COMMAND..."
            disabled={disabled}
            className="flex-1 resize-none border border-lime-700 bg-black text-lime-300 px-2 sm:px-3 py-2 text-sm font-mono focus:outline-none focus:border-lime-500 disabled:cursor-not-allowed disabled:opacity-50 placeholder-zinc-700"
            rows={1}
            style={{
              minHeight: '40px',
              maxHeight: '200px',
              fontSize: '16px', // iOS Safari 자동 확대 방지 (16px 이상 필요)
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = `${Math.min(target.scrollHeight, 200)}px`;
            }}
          />
          <button
            onClick={handleSubmit}
            disabled={disabled || !input.trim()}
            className="px-3 sm:px-4 py-2 border border-lime-700 text-lime-400 hover:bg-lime-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-mono text-xs font-bold"
            aria-label="메시지 전송"
          >
            <span className="hidden sm:inline">[SEND]</span>
            <span className="sm:hidden">전송</span>
          </button>
        </div>
      </div>
    </div>
  );
}

