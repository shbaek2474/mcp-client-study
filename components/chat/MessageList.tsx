'use client';

import { useEffect, useRef } from 'react';
import { Message } from '@/types/chat';
import { MessageBubble } from './MessageBubble';

interface MessageListProps {
  messages: Message[];
  isStreaming?: boolean;
}

export function MessageList({ messages, isStreaming }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 새 메시지가 추가될 때마다 스크롤을 맨 아래로 이동
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="h-full overflow-y-auto px-4 py-6 bg-black">
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center font-mono">
          <pre className="text-lime-400 text-xs mb-6 whitespace-pre">
{`╔═══════════════════════════════════════╗
║                                       ║
║   ░█████╗░██╗  ░█████╗░██╗░░██╗░█████╗░████████╗  ║
║   ██╔══██╗██║  ██╔══██╗██║░░██║██╔══██╗╚══██╔══╝  ║
║   ███████║██║  ██║░░╚═╝███████║███████║░░░██║░░░  ║
║   ██╔══██║██║  ██║░░██╗██╔══██║██╔══██║░░░██║░░░  ║
║   ██║░░██║██║  ╚█████╔╝██║░░██║██║░░██║░░░██║░░░  ║
║   ╚═╝░░╚═╝╚═╝  ░╚════╝░╚═╝░░╚═╝╚═╝░░╚═╝░░░╚═╝░░░  ║
║                                       ║
╚═══════════════════════════════════════╝`}
          </pre>
          <div className="text-lime-400 text-sm mb-4 animate-pulse">
            C:\&gt; TYPE MESSAGE TO START_
          </div>
          <p className="text-zinc-500 text-xs max-w-md font-mono">
            MS-DOS Version 6.22 (C) Microsoft Corp 1981-1994
          </p>
        </div>
      ) : (
        <>
          {messages.map((message, index) => {
            // 마지막 메시지이고 AI 메시지이며 스트리밍 중이면 스트리밍 상태 전달
            const isLastMessage = index === messages.length - 1;
            const isStreamingThisMessage = isLastMessage && message.role === 'model' && isStreaming;
            
            return (
              <MessageBubble
                key={`${message.timestamp}-${index}`}
                message={message}
                isStreaming={isStreamingThisMessage}
              />
            );
          })}
          {isStreaming && (
            <div className="w-full mb-4 font-mono">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-bold text-lime-400">C:\AI&gt;</span>
                <span className="text-[10px] text-zinc-500">[PROCESSING]</span>
              </div>
              <div className="border-l-2 border-lime-400 pl-3 py-1">
                <div className="text-sm text-lime-400 animate-pulse">
                  ▒▒▒ LOADING_
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
}

