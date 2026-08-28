import React from 'react';
import ImageCard from './ImageCard';
import { Image as ImageIcon } from 'lucide-react';

export default function ImageGrid({ images, onDelete, onUpdateName, onViewCode, addToast }) {
  if (images.length === 0) {
    return (
      <div className="glass-panel empty-state">
        <div className="empty-icon">
          <ImageIcon size={48} />
        </div>
        <h3 className="empty-title">No Images Found</h3>
        <p className="empty-desc">
          Upload an image above to convert it into database code format, or adjust your search filter.
        </p>
      </div>
    );
  }

  return (
    <div className="gallery-grid">
      {images.map((image) => (
        <ImageCard
          key={image.id}
          image={image}
          onDelete={onDelete}
          onUpdateName={onUpdateName}
          onViewCode={onViewCode}
          addToast={addToast}
        />
      ))}
    </div>
  );
}
