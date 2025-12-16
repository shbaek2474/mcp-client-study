'use client';

import { Message } from '@/types/chat';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Wrench, CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

export function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  
  // 타이핑 효과는 사용하지 않음 - 모든 메시지를 한번에 표시
  // (스트리밍 중에는 실시간으로 업데이트되므로 별도 처리 불필요)
  const displayText = message.text;

  // 함수 호출 정보가 있는지 확인
  const hasFunctionCalls = message.functionCalls && message.functionCalls.length > 0;
  const hasFunctionResults = message.functionResults && message.functionResults.length > 0;

  return (
    <div className="w-full mb-3 sm:mb-4 font-mono px-2 sm:px-0">
      <div className="flex items-center gap-2 mb-1">
        <span className={cn(
          'text-sm font-bold',
          isUser ? 'text-cyan-400' : 'text-lime-400'
        )}>
          {isUser ? 'C:\\USER>' : 'C:\\AI>'}
        </span>
        <span className="text-[10px] text-zinc-500">
          [{new Date(message.timestamp).toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}]
        </span>
      </div>
      <div
        className={cn(
          'border-l-2 pl-3 py-1',
          isUser ? 'border-cyan-400' : 'border-lime-400'
        )}
      >
        {/* 함수 호출 정보 표시 (AI 메시지만) */}
        {!isUser && hasFunctionCalls && (
          <div className="mb-3 space-y-2">
            {message.functionCalls!.map((call, idx) => {
              const result = message.functionResults?.find((r) => r.name === call.name);
              const isExecuting = !result && isStreaming;
              
              return (
                <div
                  key={idx}
                  className="bg-zinc-900/50 border border-yellow-700/50 p-2 text-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    {isExecuting ? (
                      <Loader2 size={12} className="text-yellow-400 animate-spin" />
                    ) : result?.isError ? (
                      <XCircle size={12} className="text-red-400" />
                    ) : result ? (
                      <CheckCircle size={12} className="text-lime-400" />
                    ) : (
                      <Wrench size={12} className="text-yellow-400" />
                    )}
                    <span className="text-yellow-400 font-bold">
                      [TOOL] {call.name}
                    </span>
                  </div>
                  
                  {/* 함수 인자 */}
                  {Object.keys(call.args).length > 0 && (
                    <div className="ml-4 text-zinc-400 text-[10px]">
                      <div>ARGS:</div>
                      <pre className="mt-1 overflow-x-auto">
                        {JSON.stringify(call.args, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {/* 함수 결과 */}
                  {result && (
                    <div className={cn(
                      'ml-4 mt-2 text-[10px] border-t border-zinc-700 pt-2',
                      result.isError ? 'text-red-400' : 'text-lime-400'
                    )}>
                      <div className="font-bold">
                        {result.isError ? 'ERROR:' : 'RESULT:'}
                      </div>
                      <pre className="mt-1 overflow-x-auto whitespace-pre-wrap">
                        {result.result}
                      </pre>
                    </div>
                  )}
                  
                  {isExecuting && (
                    <div className="ml-4 mt-2 text-yellow-400 text-[10px] animate-pulse">
                      실행 중...
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 메시지 텍스트 */}
        {displayText && (
          <div className={cn(
            'text-sm leading-relaxed prose prose-invert max-w-none',
            isUser ? 'text-cyan-300' : 'text-lime-300',
            'dos-markdown'
          )}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }: any) => <p className="whitespace-pre-wrap my-1">{children}</p>,
                code: ({ inline, children, ...props }: any) => {
                  if (inline) {
                    return (
                      <code className="bg-zinc-900 border border-lime-700 px-1 py-0.5 text-lime-400" {...props}>
                        {children}
                      </code>
                    );
                  }
                  return (
                    <code className="block bg-zinc-950 border border-lime-700 p-2 my-2 text-lime-400 overflow-x-auto" {...props}>
                      {children}
                    </code>
                  );
                },
                pre: ({ children }: any) => <>{children}</>,
                h1: ({ children }: any) => <h1 className="text-lg font-bold text-lime-400 mb-2 border-b border-lime-700">{children}</h1>,
                h2: ({ children }: any) => <h2 className="text-base font-bold text-lime-400 mb-1">{children}</h2>,
                h3: ({ children }: any) => <h3 className="text-sm font-bold text-lime-400 mb-1">{children}</h3>,
                ul: ({ children }: any) => <ul className="list-none pl-3 my-2 space-y-1">{children}</ul>,
                ol: ({ children }: any) => <ol className="list-decimal pl-5 my-2 space-y-1">{children}</ol>,
                li: ({ children }: any) => <li className="before:content-['▸'] before:mr-2 before:text-lime-400">{children}</li>,
                blockquote: ({ children }: any) => (
                  <blockquote className="border-l-2 border-lime-700 pl-3 my-2 text-lime-500 italic">
                    {children}
                  </blockquote>
                ),
                a: ({ children, href }: any) => (
                  <a href={href} className="text-cyan-400 underline hover:text-cyan-300" target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                ),
                strong: ({ children }: any) => <strong className="font-bold text-lime-300">{children}</strong>,
                em: ({ children }: any) => <em className="italic text-lime-300">{children}</em>,
                table: ({ children }: any) => (
                  <table className="border-collapse border border-lime-700 my-2 w-full">
                    {children}
                  </table>
                ),
                th: ({ children }: any) => (
                  <th className="border border-lime-700 px-2 py-1 bg-zinc-900 text-lime-400 font-bold">
                    {children}
                  </th>
                ),
                td: ({ children }: any) => (
                  <td className="border border-lime-700 px-2 py-1">
                    {children}
                  </td>
                ),
              }}
            >
              {displayText}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

