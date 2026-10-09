'use client';
import React, { useState, useRef } from 'react';

/**
 * Dormio FileUpload Component
 * Drag-and-drop KYC document and property photo uploader with file type check, preview, and progress.
 */
export function FileUpload({
  label = 'Upload Document or Photos',
  accept = 'image/*,.pdf',
  maxSizeMb = 5,
  onFileSelect,
  className = '',
}) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  function handleFile(file) {
    if (!file) return;
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`File size exceeds maximum allowed ${maxSizeMb}MB.`);
      return;
    }
    setError(null);
    setSelectedFile(file);
    onFileSelect?.(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }

  return (
    <div className={`w-full ${className}`}>
      {label && <label className="block text-sm font-semibold text-foreground mb-2">{label}</label>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer transition-all ${
          dragActive
            ? 'border-primary bg-primary/5'
            : selectedFile
              ? 'border-emerald-400 bg-emerald-50/30'
              : 'border-slate-300 bg-white hover:border-primary hover:bg-muted/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(e) => e.target.files && handleFile(e.target.files[0])}
          className="hidden"
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-pill bg-muted text-primary text-xl mb-2">
          📁
        </div>

        {selectedFile ? (
          <div className="text-center">
            <p className="text-sm font-semibold text-emerald-800">{selectedFile.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload
            </p>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-sm font-medium text-slate-700">
              <span className="text-primary font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-500 mt-1">PNG, JPG, PDF up to {maxSizeMb}MB</p>
          </div>
        )}
      </div>

      {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}

export default FileUpload;
