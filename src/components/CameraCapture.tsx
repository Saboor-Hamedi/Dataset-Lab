import { useState, useRef, useEffect } from "react";
import { Camera, RefreshCw, Trash2, Save, Folder, X, Check, AlertCircle } from "lucide-react";
import { DatasetImage } from "../types";

interface CameraCaptureProps {
  categoryId: string;
  onSaveCapturedImages: (newImages: DatasetImage[]) => void;
  onClose: () => void;
  defaultFolder?: string;
  onFolderChange?: (folder: string) => void;
}

export function CameraCapture({ categoryId, onSaveCapturedImages, onClose, defaultFolder, onFolderChange }: CameraCaptureProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [capturedFrames, setCapturedFrames] = useState<Array<{ id: string; url: string; timestamp: string }>>([]);
  const [folderName, setFolderName] = useState<string>("");
  const [flash, setFlash] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Auto-generate high-precision folder name based on defaultFolder or current_date_time on mount
  useEffect(() => {
    if (defaultFolder && defaultFolder !== "all" && defaultFolder !== "unassigned") {
      setFolderName(defaultFolder);
    } else {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const timeStr = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
      setFolderName(`captured/data_capture_${dateStr}_${timeStr}`);
    }
  }, [defaultFolder]);

  // Enumerate cameras and auto-start first camera
  useEffect(() => {
    async function initCamera() {
      try {
        // Request initial permission
        const initialStream = await navigator.mediaDevices.getUserMedia({ video: true });
        initialStream.getTracks().forEach((track) => track.stop());

        // Get devices list
        const mediaDevices = await navigator.mediaDevices.enumerateDevices();
        const videoCameras = mediaDevices.filter((device) => device.kind === "videoinput");
        setDevices(videoCameras);

        if (videoCameras.length > 0) {
          const defaultCam = videoCameras[0].deviceId;
          setSelectedDeviceId(defaultCam);
          await startStream(defaultCam);
        } else {
          setError("No video input devices found on this system.");
        }
      } catch (err: any) {
        console.error("Camera access failed:", err);
        setError("Camera permission denied or camera device is busy. Make sure you allow camera access in your browser settings.");
      }
    }

    initCamera();

    return () => {
      stopStream();
    };
  }, []);

  const startStream = async (deviceId: string) => {
    try {
      setError(null);
      stopStream();

      const constraints: MediaStreamConstraints = {
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(err => {
          console.error("Video play failed:", err);
        });
      }
    } catch (err: any) {
      console.error("Failed to start camera feed:", err);
      setError("Failed to initialize active camera channel.");
    }
  };

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const handleDeviceChange = async (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    await startStream(deviceId);
  };

  const captureFrame = () => {
    if (!videoRef.current) return;

    // Trigger visual capture flash
    setFlash(true);
    setTimeout(() => setFlash(false), 150);

    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Draw frame mirrored if we're using front camera
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/png");
      
      const now = new Date();
      const timeStr = now.toLocaleTimeString();

      setCapturedFrames((prev) => [
        {
          id: `captured_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          url: dataUrl,
          timestamp: now.toISOString(),
        },
        ...prev,
      ]);
    }
  };

  const deleteCapturedFrame = (id: string) => {
    setCapturedFrames((prev) => prev.filter((f) => f.id !== id));
  };

  const saveToDataset = () => {
    if (capturedFrames.length === 0) return;

    // Map captured frames to DatasetImage schema
    const newImages: DatasetImage[] = capturedFrames.map((frame, index) => {
      const idxStr = String(capturedFrames.length - index).padStart(3, "0");
      return {
        id: frame.id,
        name: `captured_frame_${idxStr}.png`,
        url: frame.url,
        split: "train", // Load as train first so they can label it
        category: categoryId,
        annotations: [],
        folder: folderName,
        timestamp: frame.timestamp,
      };
    });

    if (onFolderChange) {
      onFolderChange(folderName);
    }
    onSaveCapturedImages(newImages);
    setCapturedFrames([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050507]/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0a0a0d] border border-zinc-900 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        
        {/* Header */}
        <div className="px-5 py-4 bg-[#0d0d11] border-b border-zinc-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Interactive Camera Capture Panel</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Body */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden min-h-0">
          
          {/* Main Feed View (left 7 cols) */}
          <div className="md:col-span-8 p-5 flex flex-col gap-4 bg-[#030304] relative min-h-0">
            
            {/* Folder Destination Input */}
            <div className="flex items-center gap-2 bg-[#08080a] p-2 rounded border border-zinc-900">
              <Folder className="w-3.5 h-3.5 text-zinc-500" />
              <span className="text-[9.5px] text-zinc-500 uppercase font-bold font-mono">Folder:</span>
              <input
                type="text"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="E.g., captured/custom_set"
                className="bg-transparent border-none text-[11px] text-zinc-300 font-mono flex-1 focus:outline-none"
              />
            </div>

            {/* Camera Viewport Canvas */}
            <div className="flex-1 min-h-[250px] md:min-h-[360px] bg-black rounded border border-zinc-900 overflow-hidden flex items-center justify-center relative">
              
              {/* Flash snapshot trigger layer */}
              {flash && (
                <div className="absolute inset-0 bg-white z-20 pointer-events-none opacity-80" />
              )}

              {error ? (
                <div className="p-6 text-center max-w-md flex flex-col items-center gap-2 text-zinc-500 z-10">
                  <AlertCircle className="w-8 h-8 text-red-500" />
                  <span className="text-xs text-zinc-400 font-semibold">{error}</span>
                  <span className="text-[10px] text-zinc-600 mt-2">
                    Please ensure no other application is holding your camera stream locked.
                  </span>
                </div>
              ) : !stream ? (
                <div className="flex flex-col items-center gap-3 text-zinc-600">
                  <RefreshCw className="w-7 h-7 animate-spin text-blue-500" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Waking up webcam device...</span>
                </div>
              ) : null}

              {/* Live Video Feed */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover rounded-sm ${!stream ? "hidden" : ""}`}
              />

              {/* Action Buttons Overlay */}
              {stream && (
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 z-10">
                  <button
                    onClick={captureFrame}
                    className="bg-blue-600 hover:bg-blue-500 text-white p-2.5 rounded-full transition-all flex items-center justify-center cursor-pointer shadow-lg active:scale-95"
                    title="Take Picture"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Camera Selection Dropdown */}
            {devices.length > 1 && (
              <div className="flex items-center gap-2 justify-between bg-[#08080a] px-3 py-1.5 rounded border border-zinc-900 text-[10px]">
                <span className="text-zinc-500 font-mono">Select Video Device:</span>
                <select
                  value={selectedDeviceId}
                  onChange={(e) => handleDeviceChange(e.target.value)}
                  className="bg-transparent text-zinc-300 font-bold focus:outline-none cursor-pointer border-none"
                >
                  {devices.map((device) => (
                    <option key={device.deviceId} value={device.deviceId} className="bg-zinc-950 text-zinc-300">
                      {device.label || `Webcam ${device.deviceId.substring(0, 5)}...`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Session Capture Strip (right 4 cols) */}
          <div className="md:col-span-4 p-5 bg-[#08080a] border-l border-zinc-900/60 flex flex-col justify-between overflow-hidden min-h-0">
            <div className="flex flex-col gap-3.5 min-h-0 flex-1">
              <div className="border-b border-zinc-900 pb-2">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-200">
                  Active Capture Strip ({capturedFrames.length})
                </h4>
                <p className="text-[8.5px] text-zinc-600 leading-normal mt-0.5">
                  Frames captured during this session. Hit save to load them to workspace for live labeling.
                </p>
              </div>

              {/* Frames Feed */}
              <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar flex flex-col gap-2">
                {capturedFrames.map((frame, index) => (
                  <div 
                    key={frame.id}
                    className="p-1.5 bg-[#050507] rounded border border-zinc-900 hover:border-zinc-800 flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-14 h-10 rounded-sm overflow-hidden border border-zinc-900">
                        <img src={frame.url} alt="Snap" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div className="font-mono text-[8.5px] text-zinc-500">
                        <div>frame_{String(capturedFrames.length - index).padStart(3, "0")}.png</div>
                        <div className="text-[8px] opacity-70">Captured</div>
                      </div>
                    </div>

                    <button
                      onClick={() => deleteCapturedFrame(frame.id)}
                      className="text-zinc-600 hover:text-red-400 p-1 rounded hover:bg-zinc-950 cursor-pointer opacity-0 group-hover:opacity-100 transition-all"
                      title="Discard Frame"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {capturedFrames.length === 0 && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-600 border border-dashed border-zinc-900/60 rounded">
                    <Camera className="w-6 h-6 text-zinc-800 mb-1.5" />
                    <span className="text-[9px]">Capture frames from stream to compile list.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-zinc-900 mt-4 flex flex-col gap-2">
              <button
                onClick={saveToDataset}
                disabled={capturedFrames.length === 0}
                className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-30 disabled:hover:bg-blue-600 font-bold text-[10px] rounded uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Captured ({capturedFrames.length})</span>
              </button>
              
              <button
                onClick={onClose}
                className="w-full py-1.5 bg-transparent hover:bg-zinc-900 border border-zinc-900 text-zinc-400 hover:text-zinc-200 font-bold text-[9px] rounded uppercase tracking-wider transition-all text-center cursor-pointer"
              >
                Cancel / Return
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
