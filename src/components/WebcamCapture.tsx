import { useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RefreshCw, Check, X } from 'lucide-react';

interface WebcamCaptureProps {
  onCapture: (imageData: string) => void;
  onCancel?: () => void;
  onRetake?: () => void;
  capturedImage?: string | null;
  isProcessing?: boolean;
}

export function WebcamCapture({ onCapture, onCancel, onRetake, capturedImage, isProcessing }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsStreaming(true);
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please ensure camera permissions are granted.');
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
    }
  }, []);

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Mirror the image for natural selfie view
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0);

        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        onCapture(imageData);
        stopCamera();
      }
    }
  }, [onCapture, stopCamera]);

  const handleRetake = useCallback(() => {
    if (onRetake) {
      onRetake();
    }
    startCamera();
  }, [onRetake, startCamera]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-muted shadow-lg">
        {capturedImage ? (
          <img
            src={capturedImage}
            alt="Captured"
            className="w-full aspect-[4/3] object-cover"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full aspect-[4/3] object-cover ${isStreaming ? 'block' : 'hidden'}`}
              style={{ transform: 'scaleX(-1)' }}
            />
            {!isStreaming && (
              <div className="flex aspect-[4/3] items-center justify-center bg-muted">
                <div className="text-center">
                  <Camera className="mx-auto h-16 w-16 text-muted-foreground/50" />
                  <p className="mt-4 text-muted-foreground">Click to start camera</p>
                </div>
              </div>
            )}
          </>
        )}

        {isProcessing && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm">
            <div className="text-center">
              <RefreshCw className="mx-auto h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-sm font-medium">Processing face...</p>
            </div>
          </div>
        )}

        {/* Face guide overlay */}
        {isStreaming && !capturedImage && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-64 border-2 border-dashed border-primary/50 rounded-full" />
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <div className="flex gap-3">
        {!isStreaming && !capturedImage && (
          <Button onClick={startCamera} variant="hero" size="lg">
            <Camera className="mr-2 h-5 w-5" />
            Start Camera
          </Button>
        )}

        {isStreaming && !capturedImage && (
          <>
            <Button onClick={capturePhoto} variant="hero" size="lg">
              <Camera className="mr-2 h-5 w-5" />
              Capture Photo
            </Button>
            <Button onClick={stopCamera} variant="outline" size="lg">
              <X className="mr-2 h-5 w-5" />
              Cancel
            </Button>
          </>
        )}

        {capturedImage && !isProcessing && (
          <>
            <Button onClick={handleRetake} variant="outline" size="lg">
              <RefreshCw className="mr-2 h-5 w-5" />
              Retake
            </Button>
            {onCancel && (
              <Button onClick={onCancel} variant="ghost" size="lg">
                Cancel
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
