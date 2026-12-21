import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Aperture,
  RotateCcw,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ScanSearch,
  SwitchCamera,
} from 'lucide-react';
import type { DetectionRecord, UserProfile } from '../types';
import type { NavPageId } from '../components/Sidebar';
import { api } from '../services/api';
import { DetectionResultPanel } from '../components/DetectionResultPanel';

interface LiveCameraPageProps {
  user: UserProfile;
  onDetectionSaved: () => void;
  onNavigate: (page: NavPageId) => void;
}

export const LiveCameraPage: React.FC<LiveCameraPageProps> = ({
  user,
  onDetectionSaved,
  onNavigate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.35);

  const [startingCamera, setStartingCamera] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionRecord | null>(null);
  const [disclaimer, setDisclaimer] = useState<string>('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async (requestedFacing: 'environment' | 'user' = facingMode) => {
    setError(null);
    setStartingCamera(true);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStartingCamera(false);
      setError(
        'Your browser does not support direct camera access (getUserMedia), or the page is not served in a secure HTTPS context.'
      );
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback if specific facingMode constraint is unavailable on desktop webcams
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      setCameraActive(true);
      setCapturedDataUrl(null);
      setResult(null);

      // Attach stream once video element mounts
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      const domErr = err as DOMException;
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setError(
          'Camera permission was denied. Please allow camera access in your browser site permissions and click Start Camera again.'
        );
      } else if (domErr?.name === 'NotFoundError' || domErr?.name === 'DevicesNotFoundError') {
        setError(
          'No camera device was detected on this machine. Connect a webcam or switch to Option A: Upload Image.'
        );
      } else {
        setError(
          `Unable to access the device camera (${domErr?.message || 'hardware error'}). Please check if another app is using the camera.`
        );
      }
    } finally {
      setStartingCamera(false);
    }
  };

  const handleFlipCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (cameraActive) {
      void startCamera(nextFacing);
    }
  };

  const handleCaptureFrame = () => {
    setError(null);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraActive) {
      setError('Start the camera before capturing an image.');
      return;
    }
    const rawW = video.videoWidth || 1280;
    const rawH = video.videoHeight || 720;
    const scale = Math.min(1, 1280 / Math.max(rawW, rawH));
    const width = Math.max(1, Math.round(rawW * scale));
    const height = Math.max(1, Math.round(rawH * scale));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Could not initialize capture canvas.');
      return;
    }
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    setCapturedDataUrl(dataUrl);
    setResult(null);
  };

  const handleAnalyzeCaptured = async () => {
    if (!capturedDataUrl) {
      setError('Capture a frame from the live camera first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const res = await api.detectLive(capturedDataUrl, confidenceThreshold);
      setResult(res.detection);
      setDisclaimer(res.disclaimer);
      onDetectionSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live detection failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Option Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
            Live Camera Waste Detection
          </h2>
          <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
            Access your real device camera, capture a frame of single or mixed waste, and analyze it
            through the same multi-object ML pipeline.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9F2EC] dark:bg-[#14291F] shrink-0 self-start">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onNavigate('detection');
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#466253] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Option A: Upload Image
          </button>
          <button
            type="button"
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#1E3B2D] text-[#0F2419] dark:text-white shadow-sm whitespace-nowrap"
          >
            Option B: Live Camera
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Camera Viewport & Controls */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
        <canvas ref={canvasRef} className="hidden" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live feed or Captured snapshot */}
          <div className="lg:col-span-8">
            <div className="relative rounded-xl overflow-hidden border border-[#DCE7E0] dark:border-[#1E352A] bg-[#0B1711] aspect-video flex items-center justify-center">
              {capturedDataUrl ? (
                <img
                  src={capturedDataUrl}
                  alt="Captured waste frame from live camera"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-8 max-w-md">
                  <div className="w-14 h-14 rounded-2xl bg-[#153626] text-[#4ADE80] flex items-center justify-center mx-auto mb-4">
                    <Camera className="w-7 h-7" />
                  </div>
                  <p className="font-display text-lg font-semibold text-white">
                    Camera Standby
                  </p>
                  <p className="text-xs text-[#9AC2AB] mt-1.5 leading-relaxed">
                    Click Start Camera to grant browser camera permission and preview your live
                    video stream.
                  </p>
                </div>
              )}
            </div>

            {/* Camera Control Bar */}
            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              {!cameraActive ? (
                <button
                  type="button"
                  disabled={startingCamera}
                  onClick={() => void startCamera(facingMode)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  {startingCamera ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                  <span>{startingCamera ? 'Requesting Camera...' : 'Start Camera'}</span>
                </button>
              ) : (
                <>
                  {!capturedDataUrl ? (
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Aperture className="w-4 h-4" />
                      <span>Capture Image</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCapturedDataUrl(null);
                        setResult(null);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Retake Frame</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <SwitchCamera className="w-4 h-4" />
                    <span>Switch Lens</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-300 dark:border-red-900/70 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <CameraOff className="w-4 h-4" />
                    <span>Stop Camera</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right side: Threshold & Analyze button */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                Capture &amp; Analyze Workflow
              </h3>
              <ol className="mt-2.5 space-y-2 text-xs text-[#4C6658] dark:text-[#96B3A2] list-decimal list-inside">
                <li>Click Start Camera and approve browser access.</li>
                <li>Place one or multiple waste items under clear lighting.</li>
                <li>Click Capture Image to freeze a clean frame.</li>
                <li>Click Analyze Captured Image to segregate all visible waste objects.</li>
              </ol>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label
                  htmlFor="cam-conf-slider"
                  className="font-medium text-[#1C3829] dark:text-[#D5E6DC]"
                >
                  Confidence Threshold
                </label>
                <span className="font-mono-tabular font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  {Math.round(confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                id="cam-conf-slider"
                type="range"
                min={0.2}
                max={0.85}
                step={0.05}
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                className="w-full accent-[#15803D]"
              />
            </div>

            <button
              type="button"
              disabled={!capturedDataUrl || analyzing}
              onClick={handleAnalyzeCaptured}
              className="w-full py-3 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing Capture...</span>
                </>
              ) : (
                <>
                  <ScanSearch className="w-4 h-4" />
                  <span>Analyze Captured Image</span>
                </>
              )}
            </button>

            {result && !analyzing && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Saved to Detection History (Record #{result.id}).</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {result && (
        <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
          <DetectionResultPanel
            detection={result}
            user={user}
            previewOverrideSrc={capturedDataUrl || undefined}
            disclaimer={disclaimer}
          />
        </section>
      )}
    </div>
  );
};
