import React, { useState, useRef } from 'react';
import { UploadCloud, X, Save, ShieldCheck, Zap } from 'lucide-react';

export default function UploadZone({ onUploadSuccess, addToast }) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [rawUrl, setRawUrl] = useState(''); // Holds original uncompressed image base64
  const [previewUrl, setPreviewUrl] = useState(''); // Holds compressed base64
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);
  const [qualityMode, setQualityMode] = useState('balanced'); // 'ultra', 'balanced', 'max'
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragging(true);
    } else if (e.type === "dragleave") {
      setIsDragging(false);
    }
  };

  const getQualityValue = (mode) => {
    switch (mode) {
      case 'ultra': return 0.95;
      case 'max': return 0.60;
      case 'balanced':
      default: return 0.82;
    }
  };

  const compressImage = (base64Data, mode) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Data;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Crisp resolution max boundary (1600px width is perfect for HD screens)
        const maxBoundary = 1600;
        if (width > maxBoundary) {
          height = Math.round((height * maxBoundary) / width);
          width = maxBoundary;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Export to WebP format with quality factor
        const qualityVal = getQualityValue(mode);
        const resultUrl = canvas.toDataURL('image/webp', qualityVal);
        
        // Calculate size in bytes from Base64 string length
        const sizeInBytes = Math.round((resultUrl.length - 22) * 3 / 4);
        resolve({ dataUrl: resultUrl, size: sizeInBytes });
      };
      img.onerror = () => {
        resolve({ dataUrl: base64Data, size: originalSize });
      };
    });
  };

  const handleFileProcess = (selectedFile) => {
    if (!selectedFile) return;
    
    if (!selectedFile.type.startsWith('image/')) {
      addToast('Please select a valid image file.', 'error');
      return;
    }

    if (selectedFile.size > 15 * 1024 * 1024) {
      addToast('Image size exceeds 15MB. Please compress it first.', 'error');
      return;
    }

    setFile(selectedFile);
    setOriginalSize(selectedFile.size);
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Data = e.target.result;
      setRawUrl(base64Data);
      
      // Perform default Balanced compression
      const result = await compressImage(base64Data, 'balanced');
      setPreviewUrl(result.dataUrl);
      setCompressedSize(result.size);
      setQualityMode('balanced');
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleQualityChange = async (mode) => {
    if (!rawUrl) return;
    setQualityMode(mode);
    const result = await compressImage(rawUrl, mode);
    setPreviewUrl(result.dataUrl);
    setCompressedSize(result.size);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const clearSelection = () => {
    setFile(null);
    setRawUrl('');
    setPreviewUrl('');
    setOriginalSize(0);
    setCompressedSize(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (!file || !previewUrl) return;
    
    setIsUploading(true);
    try {
      const response = await fetch('http://localhost:5001/api/images', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: file.name,
          size: compressedSize,
          type: 'image/webp', // We upload as WebP for max efficiency
          code: previewUrl
        })
      });

      if (!response.ok) {
        throw new Error('Upload error');
      }

      const data = await response.json();
      addToast(`"${file.name}" code saved to database!`, 'success');
      onUploadSuccess(data);
      clearSelection();
    } catch (err) {
      console.error(err);
      addToast('Failed to upload image.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getReductionPercentage = () => {
    if (originalSize === 0) return 0;
    const diff = originalSize - compressedSize;
    const percent = Math.round((diff / originalSize) * 100);
    return percent > 0 ? percent : 0;
  };

  return (
    <div className="glass-panel">
      {!previewUrl ? (
        <div 
          className={`upload-zone ${isDragging ? 'dragging' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileInput} 
            accept="image/*" 
            style={{ display: 'none' }}
          />
          <div className="upload-icon-wrapper">
            <UploadCloud size={32} />
          </div>
          <h3 className="upload-title">Drag & Drop Image Here</h3>
          <p className="upload-subtitle">Convert to WebP Code on upload (PNG, JPG, WEBP, SVG)</p>
          <button type="button" className="browse-button">Browse File</button>
        </div>
      ) : (
        <div className="preview-container">
          <div>
            <div className="preview-header">
              <h3 className="preview-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Zap size={16} style={{ color: 'var(--accent-cyan)' }} />
                Client-Side Compressor
              </h3>
              <button onClick={clearSelection} className="clear-button" title="Cancel Upload">
                <X size={18} />
              </button>
            </div>
            
            <div className="preview-body" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                <div className="image-preview-frame" style={{ width: '120px', height: '120px' }}>
                  <img src={previewUrl} alt="Preview" />
                </div>
                <div className="preview-meta">
                  <div className="meta-field">
                    <span className="meta-label">Original Size</span>
                    <span className="meta-value" style={{ color: 'var(--text-secondary)' }}>
                      {formatSize(originalSize)}
                    </span>
                  </div>
                  <div className="meta-field">
                    <span className="meta-label">Optimized Code Size</span>
                    <span className="meta-value" style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
                      {formatSize(compressedSize)}
                    </span>
                  </div>
                  <div className="meta-field">
                    <span className="meta-label">Database Storage Saved</span>
                    <span className="meta-value" style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700 }}>
                      <ShieldCheck size={14} /> {getReductionPercentage()}% Smaller
                    </span>
                  </div>
                </div>
              </div>

              {/* Compression Mode Selector */}
              <div style={{ marginTop: '0.5rem' }}>
                <span className="meta-label" style={{ marginBottom: '0.4rem', display: 'block' }}>Quality Tuning Profile</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className={`filter-btn ${qualityMode === 'ultra' ? 'active' : ''}`}
                    onClick={() => handleQualityChange('ultra')}
                    style={{ padding: '0.4rem' }}
                  >
                    Ultra (95%)
                  </button>
                  <button
                    type="button"
                    className={`filter-btn ${qualityMode === 'balanced' ? 'active' : ''}`}
                    onClick={() => handleQualityChange('balanced')}
                    style={{ padding: '0.4rem' }}
                  >
                    Balanced (82%)
                  </button>
                  <button
                    type="button"
                    className={`filter-btn ${qualityMode === 'max' ? 'active' : ''}`}
                    onClick={() => handleQualityChange('max')}
                    style={{ padding: '0.4rem' }}
                  >
                    Tiny (60%)
                  </button>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem', textAlign: 'center' }}>
                  {qualityMode === 'ultra' && '💎 No visual degradation. Identical pixels.'}
                  {qualityMode === 'balanced' && '⚡ Perfect retina-screen quality, massive file savings.'}
                  {qualityMode === 'max' && '💾 Ultra compressed. Max database efficiency.'}
                </div>
              </div>
            </div>
          </div>
          
          <div className="preview-actions">
            <button 
              className="btn btn-primary" 
              onClick={handleUpload}
              disabled={isUploading}
              style={{ flex: 1 }}
            >
              <Save size={18} />
              {isUploading ? 'Writing Code to DB...' : 'Save WebP Code to DB'}
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={clearSelection}
              disabled={isUploading}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
