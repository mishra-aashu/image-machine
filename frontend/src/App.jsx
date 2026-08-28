import React, { useState, useEffect } from 'react';
import { Database, Search, Filter, Image as ImageIcon, Flame } from 'lucide-react';
import UploadZone from './components/UploadZone';
import ImageGrid from './components/ImageGrid';
import CodeViewerModal from './components/CodeViewerModal';

export default function App() {
  const [images, setImages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selectedImage, setSelectedImage] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Toast notifier helper
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    // Remove toast after 3 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  };

  // Fetch images from backend
  const fetchImages = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/images');
      if (!response.ok) {
        throw new Error('Failed to fetch images');
      }
      const data = await response.json();
      setImages(data);
    } catch (err) {
      console.error(err);
      addToast('Could not fetch images. Express server may be offline.', 'error');
    }
  };

  useEffect(() => {
    fetchImages();
  }, []);

  // Delete image
  const handleDeleteImage = async (id) => {
    if (!window.confirm('Are you sure you want to delete this image code from the database?')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5001/api/images/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Delete request failed');
      }

      setImages((prev) => prev.filter((img) => img.id !== id));
      addToast('Image code deleted from database!', 'success');
      
      if (selectedImage && selectedImage.id === id) {
        setSelectedImage(null);
      }
    } catch (err) {
      console.error(err);
      addToast('Failed to delete image.', 'error');
    }
  };

  // Handle local state update after rename
  const handleUpdateName = (id, newName) => {
    setImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, name: newName } : img))
    );
  };

  // Handle adding new image to list
  const handleUploadSuccess = (newImage) => {
    setImages((prev) => [newImage, ...prev]);
  };

  // Format total DB size
  const getTotalSize = () => {
    const totalBytes = images.reduce((acc, img) => acc + img.size, 0);
    if (totalBytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(totalBytes) / Math.log(k));
    return parseFloat((totalBytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Filter and search logic
  const filteredImages = images.filter((img) => {
    const matchesSearch = img.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterType === 'all') return matchesSearch;
    if (filterType === 'png') return matchesSearch && img.type.includes('png');
    if (filterType === 'jpg') return matchesSearch && (img.type.includes('jpeg') || img.type.includes('jpg'));
    if (filterType === 'svg') return matchesSearch && img.type.includes('svg');
    if (filterType === 'webp') return matchesSearch && img.type.includes('webp');
    if (filterType === 'gif') return matchesSearch && img.type.includes('gif');
    
    return matchesSearch;
  });

  return (
    <div className="app-wrapper">
      {/* Premium Glassmorphic Header */}
      <header className="glass-panel app-header">
        <div className="brand-section">
          <div className="brand-icon">
            <Flame size={24} />
          </div>
          <div>
            <h1 className="brand-title">IMAGE CODE VAULT</h1>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              TURSO CLOUD SQLITE STORAGE
            </span>
          </div>
        </div>
        
        <div className="stats-container">
          <div className="stat-item">
            <span className="stat-label">Total Code Records</span>
            <span className="stat-value">{images.length}</span>
          </div>
          <div className="stat-item" style={{ borderLeft: '1px solid var(--panel-border)', paddingLeft: '1.5rem' }}>
            <span className="stat-label">Virtual Database Size</span>
            <span className="stat-value">{getTotalSize()}</span>
          </div>
        </div>
      </header>

      {/* Main Grid: Upload & Controls */}
      <main className="upload-grid">
        <UploadZone onUploadSuccess={handleUploadSuccess} addToast={addToast} />
        
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700 }}>Database Integration</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            This application converts your images into raw Base64 data strings. They are uploaded as clean, high-density text files and saved directly into the database as <code>TEXT</code> columns. When loading, the app injects the code block directly back into image sources.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
            <Database size={20} style={{ color: 'var(--accent-cyan)' }} />
            <div style={{ fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 600 }}>Active Storage Node</div>
              <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all', marginTop: '0.1rem' }}>
                image-aashu212.aws-ap-northeast-1.turso.io
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Filter and Search Controls */}
      <section className="glass-panel controls-bar">
        <div className="search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search saved image names..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginRight: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Filter size={14} /> Format:
          </span>
          {['all', 'png', 'jpg', 'svg', 'webp', 'gif'].map((type) => (
            <button
              key={type}
              className={`filter-btn ${filterType === type ? 'active' : ''}`}
              onClick={() => setFilterType(type)}
            >
              {type.toUpperCase()}
            </button>
          ))}
        </div>
      </section>

      {/* Gallery Section */}
      <section className="gallery-section">
        <div className="gallery-title">
          <ImageIcon size={20} style={{ color: 'var(--accent-blue)' }} />
          <h2>Stored Code Vault</h2>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            ({filteredImages.length} visible)
          </span>
        </div>
        
        <ImageGrid
          images={filteredImages}
          onDelete={handleDeleteImage}
          onUpdateName={handleUpdateName}
          onViewCode={setSelectedImage}
          addToast={addToast}
        />
      </section>

      {/* Modal Render */}
      {selectedImage && (
        <CodeViewerModal
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
          addToast={addToast}
        />
      )}

      {/* Toast Notification Container */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          >
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
