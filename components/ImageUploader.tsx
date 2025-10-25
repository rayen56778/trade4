import React, { useRef, useState, useCallback } from 'react';
import { UploadIcon, CloseIcon, CameraIcon } from './icons';
import CameraModal from './CameraModal';

interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  imageUrl: string | null;
  onClear: () => void;
  onPreviewClick: () => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = React.memo(({ onImageSelect, imageUrl, onClear, onPreviewClick }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    // By resetting the input value, we ensure that selecting the same file again
    // will trigger the `onChange` event, preventing a state bug on re-analysis.
    event.target.value = '';
  };

  const handleClickUpload = () => {
    fileInputRef.current?.click();
  };

  const handleClearClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClear();
  };

  const handleCameraCapture = (file: File) => {
    onImageSelect(file);
    setIsCameraOpen(false);
  };

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageSelect(file);
      // Also reset here to ensure consistency between click-upload and drag-drop.
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onImageSelect]);

  const uploaderClasses = `w-full h-[320px] bg-slate-50 dark:bg-brand-bg-dark/50 border-2 rounded-lg flex items-center justify-center text-center transition-all duration-300 relative overflow-hidden group`;

  return (
    <>
      <div
        className={`${uploaderClasses} ${isDragging ? 'border-dashed border-brand-accent/50 bg-brand-accent/10' : 'border-dashed border-slate-300 dark:border-solid dark:border-brand-border'}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        aria-label="Image uploader"
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/png, image/jpeg, image/gif, image/webp"
        />
        {imageUrl ? (
          <div className="relative w-full h-full cursor-pointer" onClick={onPreviewClick}>
            <img src={imageUrl} alt="Chart preview" className="object-contain w-full h-full" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center text-white font-semibold">
                Click to enlarge
            </div>
            <button
              onClick={handleClearClick}
              className="absolute top-2 right-2 p-1.5 bg-black/70 backdrop-blur-sm rounded-full text-white hover:bg-black/80 transition-colors z-10 opacity-0 group-hover:opacity-100"
              aria-label="Remove image"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4">
              <div 
                  className="w-full flex-1 flex flex-col items-center justify-center cursor-pointer rounded-lg hover:bg-slate-200/50 dark:hover:bg-white/5 transition-colors"
                  onClick={handleClickUpload}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClickUpload(); }}
                  aria-label="Upload chart by clicking"
              >
                  <div className="text-center pointer-events-none">
                      <UploadIcon className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 text-brand-accent transition-transform group-hover:scale-110" />
                      <p className="font-bold text-slate-800 dark:text-brand-text text-base sm:text-lg">Upload Chart</p>
                      <p className="text-sm text-slate-500 dark:text-brand-text-secondary mt-1">Tap here or drag & drop</p>
                  </div>
              </div>
              
              <div className="relative flex items-center justify-center my-3 sm:my-4 w-full max-w-xs">
                  <div className="h-px w-full bg-slate-300 dark:bg-brand-border"></div>
                  <span className="absolute bg-slate-50 dark:bg-brand-bg-dark/50 px-2 text-xs text-slate-500 dark:text-brand-text-secondary backdrop-blur-sm">OR</span>
              </div>

              <button
                  onClick={(e) => {
                      e.stopPropagation();
                      setIsCameraOpen(true);
                  }}
                  role="button"
                  className="flex-shrink-0 w-full max-w-xs flex items-center justify-center gap-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-brand-accent/50 rounded-lg p-3 text-base font-semibold transition-all duration-300 hover:bg-slate-50 dark:hover:bg-brand-accent/10"
              >
                  <CameraIcon className="w-5 h-5 sm:w-6 sm:h-6 text-brand-accent" />
                  <span className="text-slate-700 dark:text-brand-text">Use Camera</span>
              </button>
          </div>
        )}
      </div>
      {isCameraOpen && <CameraModal onClose={() => setIsCameraOpen(false)} onCapture={handleCameraCapture} />}
    </>
  );
});

export default ImageUploader;
