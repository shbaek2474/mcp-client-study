'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { MCPServerConfig } from '@/lib/mcp/types';

interface ServerFormProps {
  onSubmit: (server: Omit<MCPServerConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export function ServerForm({ onSubmit }: ServerFormProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'stdio' | 'streamable-http'>('stdio');
  const [command, setCommand] = useState('');
  const [args, setArgs] = useState('');
  const [env, setEnv] = useState('');
  const [url, setUrl] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const server: Omit<MCPServerConfig, 'id' | 'createdAt' | 'updatedAt'> = {
      name,
      type,
    };

    if (type === 'stdio') {
      server.command = command;
      server.args = args ? args.split(' ').filter(Boolean) : [];
      if (env) {
        try {
          server.env = JSON.parse(env);
        } catch {
          server.env = {};
        }
      }
    } else {
      server.url = url;
    }

    onSubmit(server);

    // 폼 초기화
    setName('');
    setCommand('');
    setArgs('');
    setEnv('');
    setUrl('');
    setIsExpanded(false);
  };

  const isValid = name && (type === 'stdio' ? command : url);

  return (
    <div className="border border-lime-700 bg-black">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-2 flex items-center justify-between text-lime-400 hover:bg-lime-900/20 transition-colors font-mono text-sm"
      >
        <span className="flex items-center gap-2">
          <Plus size={16} />
          새 MCP 서버 등록
        </span>
        <span>{isExpanded ? '[-]' : '[+]'}</span>
      </button>

      {isExpanded && (
        <form onSubmit={handleSubmit} className="p-4 border-t border-lime-700 space-y-4">
          {/* 서버 이름 */}
          <div>
            <label className="block text-lime-400 text-xs mb-1 font-mono">
              서버 이름 *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My MCP Server"
              className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500"
            />
          </div>

          {/* 전송 타입 */}
          <div>
            <label className="block text-lime-400 text-xs mb-1 font-mono">
              전송 타입 *
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-lime-400 font-mono text-sm cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="stdio"
                  checked={type === 'stdio'}
                  onChange={() => setType('stdio')}
                  className="accent-lime-500"
                />
                STDIO
              </label>
              <label className="flex items-center gap-2 text-lime-400 font-mono text-sm cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="streamable-http"
                  checked={type === 'streamable-http'}
                  onChange={() => setType('streamable-http')}
                  className="accent-lime-500"
                />
                Streamable HTTP
              </label>
            </div>
          </div>

          {/* STDIO 설정 */}
          {type === 'stdio' && (
            <>
              <div>
                <label className="block text-lime-400 text-xs mb-1 font-mono">
                  명령어 *
                </label>
                <input
                  type="text"
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="node, npx, python 등"
                  className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500"
                />
              </div>
              <div>
                <label className="block text-lime-400 text-xs mb-1 font-mono">
                  인자 (공백으로 구분)
                </label>
                <input
                  type="text"
                  value={args}
                  onChange={(e) => setArgs(e.target.value)}
                  placeholder="server.js --port 3000"
                  className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500"
                />
              </div>
              <div>
                <label className="block text-lime-400 text-xs mb-1 font-mono">
                  환경 변수 (JSON)
                </label>
                <input
                  type="text"
                  value={env}
                  onChange={(e) => setEnv(e.target.value)}
                  placeholder='{"API_KEY": "xxx"}'
                  className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500"
                />
              </div>
            </>
          )}

          {/* HTTP 설정 */}
          {type === 'streamable-http' && (
            <div>
              <label className="block text-lime-400 text-xs mb-1 font-mono">
                서버 URL *
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="http://localhost:3000/mcp"
                className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500"
              />
            </div>
          )}

          {/* 제출 버튼 */}
          <button
            type="submit"
            disabled={!isValid}
            className="w-full px-4 py-2 border border-lime-700 text-lime-400 font-mono text-sm hover:bg-lime-900/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            [ADD] 서버 등록
          </button>
        </form>
      )}
    </div>
  );
}
