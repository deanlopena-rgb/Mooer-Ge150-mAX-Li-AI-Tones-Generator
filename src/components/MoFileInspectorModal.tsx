import React, { useMemo, useState } from 'react';
import { Check, Copy, FileCode2, Trash2, Upload, X } from 'lucide-react';

interface MoFileInspectorModalProps {
  onClose: () => void;
}

interface LoadedBinaryFile {
  name: string;
  size: number;
  bytes: Uint8Array;
}

function toHexByte(n: number): string {
  return n.toString(16).padStart(2, '0').toUpperCase();
}

function isPrintableAscii(n: number): boolean {
  return n >= 32 && n <= 126;
}

function extractAsciiStrings(bytes: Uint8Array, minLen = 4): Array<{ offset: number; text: string }> {
  const results: Array<{ offset: number; text: string }> = [];
  let start = -1;
  let current = '';

  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (isPrintableAscii(b)) {
      if (start === -1) start = i;
      current += String.fromCharCode(b);
    } else {
      if (current.length >= minLen) {
        results.push({ offset: start, text: current.trim() });
      }
      start = -1;
      current = '';
    }
  }
  if (current.length >= minLen) {
    results.push({ offset: start, text: current.trim() });
  }
  return results.filter((r) => r.text.length >= minLen).slice(0, 60);
}

function formatHexRows(bytes: Uint8Array, maxBytes = 512): string[] {
  const limit = Math.min(bytes.length, maxBytes);
  const rows: string[] = [];
  for (let i = 0; i < limit; i += 16) {
    const addr = i.toString(16).padStart(4, '0').toUpperCase();
    const hexParts: string[] = [];
    let ascii = '';
    for (let j = 0; j < 16; j++) {
      if (i + j < limit) {
        const val = bytes[i + j];
        hexParts.push(toHexByte(val));
        ascii += isPrintableAscii(val) ? String.fromCharCode(val) : '.';
      } else {
        hexParts.push('  ');
        ascii += ' ';
      }
    }
    rows.push(`${addr}  ${hexParts.slice(0, 8).join(' ')}  ${hexParts.slice(8).join(' ')}  |${ascii}|`);
  }
  return rows;
}

export const MoFileInspectorModal: React.FC<MoFileInspectorModalProps> = ({ onClose }) => {
  const [fileA, setFileA] = useState<LoadedBinaryFile | null>(null);
  const [fileB, setFileB] = useState<LoadedBinaryFile | null>(null);
  const [copied, setCopied] = useState(false);

  const readBinaryFile = async (file: File | null, target: 'A' | 'B') => {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const loaded: LoadedBinaryFile = {
      name: file.name,
      size: file.size,
      bytes: new Uint8Array(buffer),
    };
    if (target === 'A') setFileA(loaded);
    else setFileB(loaded);
  };

  const stringsA = useMemo(() => (fileA ? extractAsciiStrings(fileA.bytes) : []), [fileA]);
  const hexRowsA = useMemo(() => (fileA ? formatHexRows(fileA.bytes, 512) : []), [fileA]);

  const diffs = useMemo(() => {
    if (!fileA || !fileB) return [];
    const maxLen = Math.max(fileA.bytes.length, fileB.bytes.length);
    const out: Array<{ offset: number; a: number | null; b: number | null }> = [];
    for (let i = 0; i < maxLen; i++) {
      const a = i < fileA.bytes.length ? fileA.bytes[i] : null;
      const b = i < fileB.bytes.length ? fileB.bytes[i] : null;
      if (a !== b) {
        out.push({ offset: i, a, b });
        if (out.length >= 200) break;
      }
    }
    return out;
  }, [fileA, fileB]);

  const buildReport = () => {
    if (!fileA) return '';
    const lines: string[] = [
      `MOOER FILE REPORT`,
      `File A: ${fileA.name} (${fileA.size} bytes)`,
      `Strings A (first 25):`,
      ...stringsA.slice(0, 25).map((s) => `  0x${s.offset.toString(16).padStart(4, '0').toUpperCase()}: "${s.text}"`),
      '',
      `Hex Dump A (first ${Math.min(fileA.size, 512)} bytes):`,
      ...hexRowsA,
    ];

    if (fileB) {
      lines.push(
        '',
        `File B: ${fileB.name} (${fileB.size} bytes)`,
        `Changed byte offsets (${diffs.length}${diffs.length === 200 ? '+' : ''}):`,
        ...diffs.map(
          (d) =>
            `  0x${d.offset.toString(16).padStart(4, '0').toUpperCase()} (${d.offset}): A=${
              d.a !== null ? `0x${toHexByte(d.a)} (${d.a})` : 'EOF'
            } -> B=${d.b !== null ? `0x${toHexByte(d.b)} (${d.b})` : 'EOF'}`
        )
      );
    }
    return lines.join('\n');
  };

  const handleCopyReport = async () => {
    const text = buildReport();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mooer Preset File Inspector"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#222328] border border-[#3f424b] rounded-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[#2a2b31] border-b border-[#383a42]">
          <div className="flex items-center gap-2.5">
            <FileCode2 className="w-4 h-4 text-[#9bc708]" />
            <div>
              <h2 className="text-sm font-display font-bold tracking-[0.04em] text-[#f0f1f4] uppercase">
                Mooer .mo / Backup File Inspector
              </h2>
              <p className="text-[11px] text-[#9fa3ae]">
                Reads files locally in your browser so you can copy the hex layout & diff offsets into chat.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!fileA}
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#9bc708] hover:bg-[#addc0e] disabled:opacity-45 text-[#141517] text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Report' : 'Copy Report'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="p-1.5 rounded text-[#9fa3ae] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* File Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Slot A */}
            <div className="bg-[#18191d] border border-[#34363e] rounded p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-display font-bold uppercase tracking-[0.04em] text-[#e6e7ec]">
                  File A (Preset or Backup)
                </span>
                {fileA && (
                  <button
                    type="button"
                    onClick={() => setFileA(null)}
                    aria-label="Clear File A"
                    className="p-1 rounded text-[#8d919c] hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {!fileA ? (
                <label className="flex flex-col items-center justify-center py-5 px-3 rounded border border-dashed border-[#494c57] hover:border-[#9bc708] text-center cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-[#9bc708] mb-1.5" />
                  <span className="text-xs text-[#dcdfe6]">Choose any .mo or backup file</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => void readBinaryFile(e.target.files?.[0] ?? null, 'A')}
                  />
                </label>
              ) : (
                <div className="text-xs font-mono text-[#cfd3dc] space-y-1">
                  <div className="text-[#9bc708] font-semibold truncate">{fileA.name}</div>
                  <div className="text-[#9599a4] tabular-nums">{fileA.size.toLocaleString()} bytes</div>
                </div>
              )}
            </div>

            {/* Slot B (Optional Compare) */}
            <div className="bg-[#18191d] border border-[#34363e] rounded p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-display font-bold uppercase tracking-[0.04em] text-[#e6e7ec]">
                  File B (Optional Compare)
                </span>
                {fileB && (
                  <button
                    type="button"
                    onClick={() => setFileB(null)}
                    aria-label="Clear File B"
                    className="p-1 rounded text-[#8d919c] hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {!fileB ? (
                <label className="flex flex-col items-center justify-center py-5 px-3 rounded border border-dashed border-[#494c57] hover:border-[#9bc708] text-center cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-[#8a8e99] mb-1.5" />
                  <span className="text-xs text-[#b7bac4]">Second .mo file with 1 knob changed</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => void readBinaryFile(e.target.files?.[0] ?? null, 'B')}
                  />
                </label>
              ) : (
                <div className="text-xs font-mono text-[#cfd3dc] space-y-1">
                  <div className="text-[#9bc708] font-semibold truncate">{fileB.name}</div>
                  <div className="text-[#9599a4] tabular-nums">{fileB.size.toLocaleString()} bytes</div>
                </div>
              )}
            </div>
          </div>

          {/* Diff Output if Both Loaded */}
          {fileA && fileB && (
            <div className="bg-[#17181c] border border-[#34363d] rounded overflow-hidden">
              <div className="px-3.5 py-2 bg-[#25272d] border-b border-[#34363d] text-xs font-display font-bold uppercase text-[#e6e7ec]">
                Byte Differences ({diffs.length}
                {diffs.length === 200 ? '+' : ''} offsets changed)
              </div>
              <div className="max-h-44 overflow-y-auto p-3 font-mono text-[11px] text-[#cfd3dc] space-y-1 tabular-nums">
                {diffs.length === 0 ? (
                  <div className="text-[#8e929d]">Files are byte-for-byte identical.</div>
                ) : (
                  diffs.map((d) => (
                    <div key={d.offset} className="flex items-center gap-3">
                      <span className="text-[#9bc708] w-24 shrink-0">
                        0x{d.offset.toString(16).padStart(4, '0').toUpperCase()} ({d.offset})
                      </span>
                      <span>
                        A: {d.a !== null ? `0x${toHexByte(d.a)} (${d.a})` : 'EOF'}
                      </span>
                      <span className="text-[#787c88]">→</span>
                      <span>
                        B: {d.b !== null ? `0x${toHexByte(d.b)} (${d.b})` : 'EOF'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Detected ASCII Strings */}
          {fileA && (
            <div className="bg-[#17181c] border border-[#34363d] rounded overflow-hidden">
              <div className="px-3.5 py-2 bg-[#25272d] border-b border-[#34363d] text-xs font-display font-bold uppercase text-[#e6e7ec]">
                Detected Text Strings ({stringsA.length})
              </div>
              <div className="max-h-36 overflow-y-auto p-3 font-mono text-[11px] text-[#cfd3dc] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                {stringsA.length === 0 ? (
                  <span className="text-[#8e929d]">No readable ASCII strings found.</span>
                ) : (
                  stringsA.map((s) => (
                    <div key={`${s.offset}-${s.text}`} className="truncate">
                      <span className="text-[#8c909c] mr-2">
                        0x{s.offset.toString(16).padStart(4, '0').toUpperCase()}
                      </span>
                      <span className="text-[#e6e8ed]">{s.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Hex Header Dump */}
          {fileA && (
            <div className="bg-[#17181c] border border-[#34363d] rounded overflow-hidden">
              <div className="px-3.5 py-2 bg-[#25272d] border-b border-[#34363d] text-xs font-display font-bold uppercase text-[#e6e7ec]">
                Header Hex Dump (first {Math.min(fileA.size, 512)} bytes)
              </div>
              <pre className="p-3 overflow-x-auto max-h-60 overflow-y-auto text-[11px] leading-relaxed font-mono text-[#c5c9d2] tabular-nums">
                {hexRowsA.join('\n')}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
