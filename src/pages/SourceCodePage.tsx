import React, { useEffect, useState } from 'react';
import { Check, Copy, Database, Download, FileCode2 } from 'lucide-react';

interface SourceFile {
  name: string;
  content: string;
}

export function SourceCodePage() {
  const [files, setFiles] = useState<SourceFile[]>([]);
  const [activeFile, setActiveFile] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/source-files')
      .then((res) => res.json())
      .then((data) => {
        const list: SourceFile[] = data.files ?? [];
        setFiles(list);
        if (list.length > 0) {
          const sqlFirst = list.find((f) => f.name === 'database.sql') ?? list[0];
          setActiveFile(sqlFirst.name);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const current = files.find((f) => f.name === activeFile) ?? files[0];

  const handleCopy = async () => {
    if (!current) return;
    await navigator.clipboard.writeText(current.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!current) return;
    const blob = new Blob([current.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = current.name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-700">
          Complete Deliverable Bundle · PHP 8+ &amp; MySQL 8+
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          PHP &amp; MySQL Source Code + Database Script
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Download or copy the complete Apache/PHP + MySQL source implementation alongside the SQL
          database creation script (`database.sql`) for local XAMPP, WAMP, or LAMP deployment.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading PHP &amp; MySQL source files...
        </div>
      ) : files.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No source files found.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* File Tree */}
          <aside className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-3">
            <h2 className="px-2 text-xs font-semibold text-slate-500">Project Files</h2>
            <nav className="mt-2 space-y-1" aria-label="PHP and MySQL source files">
              {files.map((file) => {
                const isActive = file.name === current?.name;
                const isSql = file.name.endsWith('.sql');
                return (
                  <button
                    key={file.name}
                    type="button"
                    onClick={() => setActiveFile(file.name)}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-mono text-xs transition-colors ${
                      isActive
                        ? 'bg-blue-50 font-semibold text-blue-800'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {isSql ? (
                      <Database className="h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                    ) : (
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                    <span className="truncate">{file.name}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Code Viewer */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <span className="font-mono text-sm font-semibold text-slate-900">
                {current?.name}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            </div>
            <pre className="max-h-[680px] overflow-auto bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-100">
              <code>{current?.content}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
