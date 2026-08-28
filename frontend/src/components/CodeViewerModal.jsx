import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';

export default function CodeViewerModal({ image, onClose, addToast }) {
  const [activeTab, setActiveTab] = useState('raw');
  const [copied, setCopied] = useState(false);

  if (!image) return null;

  const getCodeContent = () => {
    switch (activeTab) {
      case 'html':
        return `<img src="${image.code}" alt="${image.name}" />`;
      case 'css':
        return `.image-bg {\n  background-image: url("${image.code}");\n  background-size: cover;\n  background-position: center;\n}`;
      case 'jsx':
        return `<img src={"${image.code}"} alt="${image.name.replace(/"/g, '&quot;')}" />`;
      case 'link':
        return `http://localhost:5001/api/images/${image.id}/view`;
      case 'raw':
      default:
        return image.code;
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getCodeContent());
      setCopied(true);
      addToast('Copied code format successfully!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      addToast('Failed to copy code.', 'error');
    }
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getLanguageLabel = () => {
    switch (activeTab) {
      case 'html': return 'HTML';
      case 'css': return 'CSS';
      case 'jsx': return 'JSX (React)';
      case 'link': return 'Shareable Link';
      case 'raw':
      default: return 'Base64 Data URI';
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-panel modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Image Database Code</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-layout-split">
            <div className="modal-image-panel">
              <div className="modal-image-frame">
                <img src={image.code} alt={image.name} />
              </div>
              <div className="preview-meta" style={{ width: '100%' }}>
                <div className="meta-field">
                  <span className="meta-label">File Name</span>
                  <span className="meta-value" style={{ maxWidth: '200px' }} title={image.name}>
                    {image.name}
                  </span>
                </div>
                <div className="meta-field">
                  <span className="meta-label">File Size</span>
                  <span className="meta-value">{formatSize(image.size)}</span>
                </div>
                <div className="meta-field">
                  <span className="meta-label">Database ID</span>
                  <span className="meta-value">#{image.id}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div className="code-tabs">
                <button 
                  className={`code-tab ${activeTab === 'link' ? 'active' : ''}`}
                  onClick={() => setActiveTab('link')}
                >
                  Shareable Link
                </button>
                <button 
                  className={`code-tab ${activeTab === 'raw' ? 'active' : ''}`}
                  onClick={() => setActiveTab('raw')}
                >
                  Raw Base64
                </button>
                <button 
                  className={`code-tab ${activeTab === 'html' ? 'active' : ''}`}
                  onClick={() => setActiveTab('html')}
                >
                  HTML Tag
                </button>
                <button 
                  className={`code-tab ${activeTab === 'css' ? 'active' : ''}`}
                  onClick={() => setActiveTab('css')}
                >
                  CSS BG
                </button>
                <button 
                  className={`code-tab ${activeTab === 'jsx' ? 'active' : ''}`}
                  onClick={() => setActiveTab('jsx')}
                >
                  React JSX
                </button>
              </div>

              <div className="code-block-wrapper">
                <div className="code-block-header">
                  <span className="code-lang-label">{getLanguageLabel()}</span>
                  <button 
                    className="btn btn-secondary" 
                    onClick={handleCopy} 
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', borderRadius: '6px' }}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="code-block-content">
                  {getCodeContent()}
                </div>
                {copied && <div className="copy-status-bubble">Copied!</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
