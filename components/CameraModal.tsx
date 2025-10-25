import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon, CameraIcon, CheckmarkIcon, ResetIcon } from './icons';
import { useModalBackdrop } from './ui';

interface CameraModalProps {
  onClose: () => void;
  onCapture: (file: File) => void;
}

const modalRoot = document.getElementById('modal-root');

const CameraModal: React.FC<CameraModalProps> = ({ onClose, onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useModalBackdrop(onClose);

  const startCamera = useCallback(() => {
    let currentStream: MediaStream | null = null;
    
    // Stop any existing stream before starting a new one
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }

    const initCamera = async () => {
      try {
        setCapturedImage(null);
        setError(null);
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        currentStream = mediaStream;
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setError("Could not access camera. Please check permissions and ensure a camera is available.");
        setStream(null);
      }
    };
    
    initCamera();

    return () => {
      currentStream?.getTracks().forEach(track => track.stop());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cleanup = startCamera();
    return cleanup;
  }, [startCamera]);


  const handleCapture = () => {
    if (videoRef.current && canvasRef.current && stream) {
      setIsCapturing(true);
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;
      
      // The container for the video preview has a 16:9 aspect ratio (`aspect-video` class)
      // and the video is styled with `object-cover`. We need to replicate this behavior on the canvas.
      const previewRatio = 16 / 9;
      const videoRatio = videoWidth / videoHeight;

      // Define a high-resolution output for the canvas that matches the preview aspect ratio
      const outputWidth = 1920;
      const outputHeight = 1080;
      canvas.width = outputWidth;
      canvas.height = outputHeight;

      const context = canvas.getContext('2d');
      if (context) {
        let sx = 0, sy = 0, sWidth = videoWidth, sHeight = videoHeight;

        // The logic here mimics CSS `object-cover`
        if (videoRatio > previewRatio) {
          // Video is wider than the preview container. We need to crop the sides.
          sWidth = videoHeight * previewRatio;
          sx = (videoWidth - sWidth) / 2;
        } else if (videoRatio < previewRatio) {
          // Video is taller than the preview container. We need to crop the top and bottom.
          sHeight = videoWidth / previewRatio;
          sy = (videoHeight - sHeight) / 2;
        }
        
        // Draw the cropped portion of the video onto the canvas, scaling it to fill the canvas.
        context.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, outputWidth, outputHeight);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        setCapturedImage(dataUrl);
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
      setTimeout(() => setIsCapturing(false), 300);
    }
  };
  
  const handleConfirm = () => {
    if (capturedImage) {
        fetch(capturedImage)
            .then(res => res.blob())
            .then(blob => {
                const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
                onCapture(file);
                onClose();
            });
    }
  };
  
  if (!modalRoot) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-brand-bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
      style={{ animationDuration: '300ms' }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div 
        className="relative bg-brand-surface w-full max-w-2xl rounded-2xl shadow-glass border border-brand-border animate-slide-in-up overflow-hidden"
        style={{ animationDuration: '400ms' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-black/50 rounded-full text-white hover:bg-black/80 transition-colors z-20"
          aria-label="Close camera"
        >
          <CloseIcon className="w-5 h-5" />
        </button>

        <div className="relative aspect-video bg-black flex items-center justify-center">
            {isCapturing && <div className="absolute inset-0 bg-white z-20 animate-fade-in" style={{animationDuration: '150ms', animationDirection: 'alternate', animationIterationCount: 2}}></div>}
            <canvas ref={canvasRef} className="hidden" />
            
            {error ? (
                <div className="text-center text-brand-danger p-4">
                    <CameraIcon className="w-12 h-12 mx-auto mb-2" />
                    <p className="font-semibold text-white">Camera Error</p>
                    <p className="text-sm">{error}</p>
                </div>
            ) : capturedImage ? (
                <img src={capturedImage} alt="Captured preview" className="object-contain w-full h-full" />
            ) : (
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            )}
        </div>

        <div className="p-4 bg-brand-bg/50 flex items-center justify-center gap-4">
          {capturedImage ? (
             <>
                <button onClick={startCamera} className="flex items-center gap-2 py-2 px-4 rounded-lg text-brand-text-secondary hover:bg-white/10 transition-colors">
                    <ResetIcon className="w-5 h-5"/> Retake
                </button>
                <button onClick={handleConfirm} className="flex items-center gap-2 py-2 px-6 rounded-lg bg-brand-accent text-slate-900 font-bold hover:bg-cyan-200 transition-colors">
                    <CheckmarkIcon className="w-5 h-5"/> Use Photo
                </button>
             </>
          ) : (
            <button onClick={handleCapture} disabled={!stream || !!error} className="w-16 h-16 rounded-full bg-white/20 border-4 border-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed group transition-transform hover:scale-105">
                <div className="w-12 h-12 rounded-full bg-white group-hover:bg-cyan-200 transition-colors"></div>
            </button>
          )}
        </div>
      </div>
    </div>,
    modalRoot
  );
};

export default CameraModal;
