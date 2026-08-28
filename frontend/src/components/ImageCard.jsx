import React, { useState } from 'react';
import { Code, Trash2, Download, Copy, Check, Edit3, CheckSquare, XSquare, Link2 } from 'lucide-react';

export default function ImageCard({ image, onDelete, onUpdateName, onViewCode, addToast }) {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(image.name);

  const handleCopyLink = async (e) => {
    e.stopPropagation();
    try {
      const shareableLink = `http://localhost:5001/api/images/${image.id}/view`;
      await navigator.clipboard.writeText(shareableLink);
      setLinkCopied(true);
      addToast('Shareable image URL copied!', 'success');
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      addToast('Failed to copy link.', 'error');
    }
  };


  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateStr) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (e) {
      return 'Unknown date';
    }
  };

  const handleCopyCode = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(image.code);
      setCopied(true);
      addToast('Base64 code copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      addToast('Failed to copy code.', 'error');
    }
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    try {
      const link = document.createElement('a');
      link.href = image.code;
      link.download = image.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('Image downloaded successfully!', 'success');
    } catch (err) {
      addToast('Download failed.', 'error');
    }
  };

  const handleSaveRename = async () => {
    if (!editName.trim()) {
      addToast('Name cannot be empty.', 'error');
      return;
    }
    
    if (editName === image.name) {
      setIsEditing(false);
      return;
    }

    try {
      const response = await fetch(`http://localhost:5001/api/images/${image.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: editName })
      });

      if (!response.ok) {
        throw new Error('Rename failed');
      }

      onUpdateName(image.id, editName);
      setIsEditing(false);
      addToast('Image renamed successfully!', 'success');
    } catch (err) {
      addToast('Failed to rename image.', 'error');
    }
  };

  const handleCancelRename = () => {
    setEditName(image.name);
    setIsEditing(false);
  };

  const getExtension = (name) => {
    return name.split('.').pop().toUpperCase();
  };

  return (
    <div className="image-card">
      <div className="card-image-wrapper" onClick={() => onViewCode(image)}>
        <img className="card-image" src={image.code} alt={image.name} loading="lazy" />
        <span className="card-badge">{getExtension(image.name)}</span>
      </div>

      <div className="card-content">
        <div className="card-title-section">
          {isEditing ? (
            <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', marginBottom: '0.25rem' }}>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="search-input"
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveRename();
                  if (e.key === 'Escape') handleCancelRename();
                }}
              />
              <button onClick={handleSaveRename} className="clear-button" style={{ color: '#10b981' }} title="Save">
                <CheckSquare size={16} />
              </button>
              <button onClick={handleCancelRename} className="clear-button" style={{ color: 'var(--accent-rose)' }} title="Cancel">
                <XSquare size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center' }}>
              <h4 className="card-title" title={image.name}>{image.name}</h4>
              <button 
                onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} 
                className="clear-button" 
                style={{ padding: '0.25rem' }}
                title="Rename"
              >
                <Edit3 size={12} />
              </button>
            </div>
          )}
          <div className="card-meta">
            <span>{formatSize(image.size)}</span>
            <span>•</span>
            <span>{formatDate(image.created_at)}</span>
          </div>
        </div>

        <div className="card-actions">
          <button className="icon-btn icon-btn-accent" onClick={handleCopyCode} title="Copy Base64 Code">
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Base64'}</span>
          </button>
          
          <button className="icon-btn icon-btn-accent" onClick={handleCopyLink} title="Copy Shareable Image Link">
            {linkCopied ? <Check size={14} /> : <Link2 size={14} />}
            <span>{linkCopied ? 'Copied' : 'Link'}</span>
          </button>
          
          <button className="icon-btn" onClick={() => onViewCode(image)} title="View Code Formats">
            <Code size={14} />
            <span>Code</span>
          </button>

          <button className="icon-btn" onClick={handleDownload} title="Download Original File">
            <Download size={14} />
          </button>

          <button className="icon-btn icon-btn-danger" onClick={() => onDelete(image.id)} title="Delete Image">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
