'use client';

import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';

interface ImportExportProps {
  onExport: () => void;
  onImport: (jsonString: string, mode: 'merge' | 'replace') => void;
}

export function ImportExport({ onExport, onImport }: ImportExportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    try {
      const text = await file.text();
      onImport(text, importMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : '파일 읽기에 실패했습니다.');
    }

    // 파일 입력 초기화
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* 내보내기 버튼 */}
      <button
        onClick={onExport}
        className="px-3 py-1 border border-lime-700 text-lime-400 font-mono text-xs hover:bg-lime-900/30 transition-colors flex items-center gap-1"
      >
        <Download size={12} />
        내보내기
      </button>

      {/* 가져오기 모드 선택 */}
      <select
        value={importMode}
        onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
        className="px-2 py-1 bg-black border border-lime-700 text-lime-400 font-mono text-xs focus:outline-none"
      >
        <option value="merge">병합</option>
        <option value="replace">대체</option>
      </select>

      {/* 가져오기 버튼 */}
      <label className="px-3 py-1 border border-lime-700 text-lime-400 font-mono text-xs hover:bg-lime-900/30 transition-colors cursor-pointer flex items-center gap-1">
        <Upload size={12} />
        가져오기
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileSelect}
          className="hidden"
        />
      </label>

      {/* 에러 표시 */}
      {error && (
        <span className="text-red-400 text-xs font-mono">{error}</span>
      )}
    </div>
  );
}
