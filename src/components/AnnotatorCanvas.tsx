import React, { useState, useRef, useEffect } from "react";
import { DatasetImage, Annotation } from "../types";
import { Plus, Trash2, Cpu, RefreshCw, Upload, Image as ImageIcon } from "lucide-react";

interface AnnotatorCanvasProps {
  image: DatasetImage | null;
  classes: string[];
  onUpdateAnnotations: (annotations: Annotation[]) => void;
  onAddClass: (className: string) => void;
  onUploadImage: (name: string, dataUrl: string) => void;
  selectedAiModel: "deepseek" | "gemini" | "chatgpt" | "llama";
  setSelectedAiModel: (model: "deepseek" | "gemini" | "chatgpt" | "llama") => void;
  categoryId: string;
  selectedBoxId: string | null;
  setSelectedBoxId: (id: string | null) => void;
  onNavigateImage?: (direction: "prev" | "next") => void;
}

export const AnnotatorCanvas: React.FC<AnnotatorCanvasProps> = ({
  image,
  classes,
  onUpdateAnnotations,
  onAddClass,
  onUploadImage,
  selectedAiModel,
  setSelectedAiModel,
  categoryId,
  selectedBoxId,
  setSelectedBoxId,
  onNavigateImage,
}) => {
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentMousePos, setCurrentMousePos] = useState<{ x: number; y: number } | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [showLabelDropdownForId, setShowLabelDropdownForId] = useState<string | null>(null);
  const [isAutoLabeling, setIsAutoLabeling] = useState(false);
  const [autoLabelError, setAutoLabelError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Bounding box resize state
  const [resizeState, setResizeState] = useState<{
    boxId: string;
    handle: "tl" | "tr" | "bl" | "br";
    startBox_2d: [number, number, number, number];
    startCoords: { x: number; y: number };
  } | null>(null);
  
  const [detectedScene, setDetectedScene] = useState<string | null>(null);
  const [modelReasoning, setModelReasoning] = useState<string | null>(null);
  const [showReasoning, setShowReasoning] = useState<boolean>(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Clear selections when image changes
  useEffect(() => {
    setSelectedBoxId(null);
    setShowLabelDropdownForId(null);
    setAutoLabelError(null);
    setDetectedScene(null);
    setModelReasoning(null);
  }, [image?.id]);

  // Register keyboard listener for labeling hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is writing in input or dropdown
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT")
      ) {
        return;
      }

      // Delete key or Backspace to delete selected bounding box
      if ((e.key === "Delete" || e.key === "Backspace") && selectedBoxId) {
        e.preventDefault();
        handleDeleteBox(selectedBoxId);
      }

      // Escape to clear selection
      if (e.key === "Escape") {
        e.preventDefault();
        setSelectedBoxId(null);
        setShowLabelDropdownForId(null);
      }

      // Numeric 1-9 key to assign class label to selected box
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 9 && selectedBoxId) {
        const classToAssign = classes[num - 1];
        if (classToAssign) {
          e.preventDefault();
          handleUpdateBoxLabel(selectedBoxId, classToAssign);
        }
      }

      // Left/Right arrow keys or [ / ] keys to navigate images
      if (e.key === "ArrowLeft" || e.key === "[") {
        e.preventDefault();
        onNavigateImage?.("prev");
      }
      if (e.key === "ArrowRight" || e.key === "]") {
        e.preventDefault();
        onNavigateImage?.("next");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedBoxId, classes, onNavigateImage]);

  if (!image) {
    return (
      <div 
        className={`flex flex-col items-center justify-center h-100 border border-dashed rounded transition-all p-6 text-center ${
          isDraggingOver 
            ? "border-blue-500 bg-blue-950/20 text-blue-400" 
            : "border-slate-800 bg-slate-950/40 text-slate-500"
        }`}
        onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingOver(false);
          const file = e.dataTransfer.files[0];
          if (file && file.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onload = (event) => {
              if (event.target?.result) {
                onUploadImage(file.name, event.target.result as string);
              }
            };
            reader.readAsDataURL(file);
          }
        }}
      >
        <div className="p-2 border border-slate-800 bg-[#0f0f12] rounded mb-3">
          <Upload className="w-4 h-4 text-slate-400" />
        </div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">No Image Selected</h3>
        <p className="text-[10px] text-slate-400 mt-1 max-w-xs leading-relaxed">
          Select a frame from the dataset tree, or drag & drop a custom image here to start bounding-box labeling.
        </p>
        <label className="mt-4 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded border border-slate-800 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all">
          Browse Image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  if (event.target?.result) {
                    onUploadImage(file.name, event.target.result as string);
                  }
                };
                reader.readAsDataURL(file);
              }
            }}
          />
        </label>
      </div>
    );
  }

  // Convert client pixel position to normalized 0-100 coordinates
  const getNormalizedCoords = (clientX: number, clientY: number) => {
    if (!imgRef.current) return { x: 0, y: 0 };
    const rect = imgRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    return {
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    };
  };

  const handleResizeStart = (
    e: React.MouseEvent,
    boxId: string,
    handle: "tl" | "tr" | "bl" | "br",
    box_2d: [number, number, number, number]
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const coords = getNormalizedCoords(e.clientX, e.clientY);
    setResizeState({
      boxId,
      handle,
      startBox_2d: [...box_2d] as [number, number, number, number],
      startCoords: coords,
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || isAutoLabeling) return; // Left click only
    const target = e.target as HTMLElement;
    
    // If clicking a bounding box or label container or resize handle, do not start drawing new box
    if (target.closest(".annotation-box") || target.closest(".label-picker") || target.classList.contains("resize-handle")) {
      return;
    }

    const coords = getNormalizedCoords(e.clientX, e.clientY);
    setIsDrawing(true);
    setDrawStart(coords);
    setCurrentMousePos(coords);
    setSelectedBoxId(null);
    setShowLabelDropdownForId(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (resizeState) {
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      const dx = coords.x - resizeState.startCoords.x;
      const dy = coords.y - resizeState.startCoords.y;
      
      const [ymin, xmin, ymax, xmax] = resizeState.startBox_2d;
      let newYmin = ymin;
      let newXmin = xmin;
      let newYmax = ymax;
      let newXmax = xmax;
      
      if (resizeState.handle === "tl") {
        newXmin = Math.max(0, Math.min(xmax - 1.5, xmin + dx));
        newYmin = Math.max(0, Math.min(ymax - 1.5, ymin + dy));
      } else if (resizeState.handle === "tr") {
        newXmax = Math.max(xmin + 1.5, Math.min(100, xmax + dx));
        newYmin = Math.max(0, Math.min(ymax - 1.5, ymin + dy));
      } else if (resizeState.handle === "bl") {
        newXmin = Math.max(0, Math.min(xmax - 1.5, xmin + dx));
        newYmax = Math.max(ymin + 1.5, Math.min(100, ymax + dy));
      } else if (resizeState.handle === "br") {
        newXmax = Math.max(xmin + 1.5, Math.min(100, xmax + dx));
        newYmax = Math.max(ymin + 1.5, Math.min(100, ymax + dy));
      }
      
      const updated = image.annotations.map((b) => 
        b.id === resizeState.boxId ? { ...b, box_2d: [newYmin, newXmin, newYmax, newXmax] as [number, number, number, number] } : b
      );
      onUpdateAnnotations(updated);
      return;
    }

    if (!isDrawing || !drawStart) return;
    const coords = getNormalizedCoords(e.clientX, e.clientY);
    setCurrentMousePos(coords);
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (resizeState) {
      setResizeState(null);
      return;
    }

    if (!isDrawing || !drawStart || !currentMousePos) return;
    setIsDrawing(false);

    const xmin = Math.min(drawStart.x, currentMousePos.x);
    const xmax = Math.max(drawStart.x, currentMousePos.x);
    const ymin = Math.min(drawStart.y, currentMousePos.y);
    const ymax = Math.max(drawStart.y, currentMousePos.y);

    // Filter out micro-clicks / tiny drag boxes
    if (xmax - xmin > 1.5 && ymax - ymin > 1.5) {
      const id = `box_${Date.now()}`;
      const defaultLabel = classes[0] || "object";
      
      const newBox: Annotation = {
        id,
        box_2d: [ymin, xmin, ymax, xmax],
        label: defaultLabel,
      };

      const updated = [...image.annotations, newBox];
      onUpdateAnnotations(updated);
      setSelectedBoxId(id);
      setShowLabelDropdownForId(id);
    }

    setDrawStart(null);
    setCurrentMousePos(null);
  };

  const handleDeleteBox = (id: string) => {
    const updated = image.annotations.filter((b) => b.id !== id);
    onUpdateAnnotations(updated);
    if (selectedBoxId === id) setSelectedBoxId(null);
    if (showLabelDropdownForId === id) setShowLabelDropdownForId(null);
  };

  const handleUpdateBoxLabel = (id: string, label: string) => {
    const updated = image.annotations.map((b) => 
      b.id === id ? { ...b, label } : b
    );
    onUpdateAnnotations(updated);
    setShowLabelDropdownForId(null);
  };

  const handleAddNewClassAndAssign = (id: string) => {
    const cleanLabel = newLabel.trim().toLowerCase();
    if (cleanLabel) {
      if (!classes.includes(cleanLabel)) {
        onAddClass(cleanLabel);
      }
      handleUpdateBoxLabel(id, cleanLabel);
      setNewLabel("");
    }
  };

  // Run Gemini Auto-Label on server
  const handleTriggerAutoLabel = async () => {
    setIsAutoLabeling(true);
    setAutoLabelError(null);
    setDetectedScene(null);
    setModelReasoning(null);
    try {
      const customKey = localStorage.getItem("user_gemini_api_key") || "";
      const response = await fetch("/api/auto-label", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-gemini-api-key": customKey,
        },
        body: JSON.stringify({
          image: image.url,
          classes: classes,
          model: selectedAiModel,
          categoryId: categoryId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Auto-label server error");
      }

      const data = await response.json();
      if (data.annotations && Array.isArray(data.annotations)) {
        const mappedAnnotations: Annotation[] = data.annotations.map((ann: any, index: number) => ({
          id: `auto_${Date.now()}_${index}`,
          box_2d: ann.box_2d as [number, number, number, number],
          label: ann.label,
          confidence: ann.confidence || 0.9,
        }));

        // Merge annotations
        onUpdateAnnotations([...image.annotations, ...mappedAnnotations]);

        if (data.detectedScene) {
          setDetectedScene(data.detectedScene);
        }
        if (data.reasoning) {
          setModelReasoning(data.reasoning);
        }
      } else {
        throw new Error("No annotations returned from the vision model");
      }
    } catch (err: any) {
      console.error(err);
      setAutoLabelError(err.message || "Could not complete auto-labeling.");
    } finally {
      setIsAutoLabeling(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Canvas Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0d0d11]/80 rounded-xl p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-blue-500" />
          <span className="text-xs font-semibold text-slate-200 truncate max-w-64 font-sans">
            {image.name}
          </span>
          <span className="text-[10px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded font-mono capitalize">
            {image.split} split
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* AI Model Setting Selector */}
          <div className="flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded">
            <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">AI Labeler:</span>
            <select
              value={selectedAiModel}
              onChange={(e) => setSelectedAiModel(e.target.value as any)}
              className="bg-transparent border-none text-[10px] text-zinc-300 font-bold focus:outline-none cursor-pointer uppercase tracking-wider font-sans outline-none"
            >
              <option value="deepseek" className="bg-zinc-950 text-zinc-200 text-xs">DeepSeek (Default)</option>
              <option value="gemini" className="bg-zinc-950 text-zinc-200 text-xs">Gemini 2.5</option>
              <option value="chatgpt" className="bg-zinc-950 text-zinc-200 text-xs">ChatGPT-4o</option>
              <option value="llama" className="bg-zinc-950 text-zinc-200 text-xs">LLaMA 3.3</option>
            </select>
          </div>

          {/* AI Auto-Label Button */}
          <button
            onClick={handleTriggerAutoLabel}
            disabled={isAutoLabeling}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-850 text-slate-200 rounded text-[10px] font-semibold cursor-pointer transition-all disabled:opacity-45"
          >
            {isAutoLabeling ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
                <span>Labeling...</span>
              </>
            ) : (
              <>
                <Cpu className="w-3.5 h-3.5 text-slate-400" />
                <span>Label</span>
              </>
            )}
          </button>

          {/* Wipe Annotations Button */}
          {image.annotations.length > 0 && (
            <button
              onClick={() => {
                onUpdateAnnotations([]);
                setSelectedBoxId(null);
                setShowLabelDropdownForId(null);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-red-950/20 text-slate-300 hover:text-red-300 border border-transparent rounded text-[10px] cursor-pointer transition-all font-semibold"
              title="Clear all bounding boxes"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {autoLabelError && (
        <div className="text-xs bg-red-950/20 text-red-300 p-3 rounded-lg flex flex-col gap-1">
          <div className="font-semibold">AI Labeling Assistance Unreachable</div>
          <div>{autoLabelError}</div>
          <div className="text-[10px] text-red-400 mt-1">
            Note: Ensure your GEMINI_API_KEY is loaded in Settings &gt; Secrets and valid.
          </div>
        </div>
      )}

      {/* Main Annotation Area */}
      <div className="relative w-full bg-[#050507] rounded-xl overflow-hidden flex items-center justify-center p-2 min-h-[30rem]">
        <div 
          ref={containerRef}
          className="relative max-w-full cursor-crosshair select-none inline-block"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Underlay Image */}
          <img
            ref={imgRef}
            src={image.url}
            alt={image.name}
            className="max-h-160 max-w-full object-contain rounded-sm pointer-events-none block"
            onLoad={() => {
              // Refresh or check bounds if needed
            }}
          />

          {/* Overlay Box Annotations */}
          {image.annotations.map((box) => {
            const [ymin, xmin, ymax, xmax] = box.box_2d;
            const top = `${ymin}%`;
            const left = `${xmin}%`;
            const height = `${ymax - ymin}%`;
            const width = `${xmax - xmin}%`;
            const isSelected = selectedBoxId === box.id;

            return (
              <div
                key={box.id}
                className={`absolute border-2 annotation-box transition-all group ${
                  isSelected 
                    ? "border-blue-500 bg-blue-500/20 z-30 ring-4 ring-blue-500/10" 
                    : "border-emerald-500 bg-emerald-500/5 hover:border-emerald-400 hover:bg-emerald-400/10 z-20"
                }`}
                style={{ top, left, height, width }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBoxId(box.id);
                }}
                id={`box-el-${box.id}`}
              >
                {/* Floating label tag */}
                <div 
                  className={`absolute -top-6 left-0 px-1.5 py-0.5 rounded-sm text-[10px] font-bold text-white flex items-center gap-1 shadow-md select-none pointer-events-auto cursor-pointer ${
                    isSelected ? "bg-blue-600" : "bg-emerald-600"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedBoxId(box.id);
                    setShowLabelDropdownForId(box.id);
                  }}
                >
                  <span className="truncate max-w-24">{box.label}</span>
                  {box.confidence && (
                    <span className="opacity-80 font-mono text-[9px]">
                      {Math.round(box.confidence * 100)}%
                    </span>
                  )}
                </div>

                {/* Corner quick delete handle */}
                {isSelected && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteBox(box.id);
                    }}
                    className="absolute -top-7 -right-1 p-1 bg-red-600 hover:bg-red-500 text-white rounded-sm shadow-md cursor-pointer transition-colors"
                    title="Delete label"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}

                {/* Precise resizable corner handles for selected state */}
                {isSelected && (
                  <>
                    {/* Top Left */}
                    <div 
                      className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-nwse-resize z-50 hover:scale-125 transition-transform resize-handle shadow-sm"
                      onMouseDown={(e) => handleResizeStart(e, box.id, "tl", box.box_2d)}
                    />
                    {/* Top Right */}
                    <div 
                      className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-nesw-resize z-50 hover:scale-125 transition-transform resize-handle shadow-sm"
                      onMouseDown={(e) => handleResizeStart(e, box.id, "tr", box.box_2d)}
                    />
                    {/* Bottom Left */}
                    <div 
                      className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-nesw-resize z-50 hover:scale-125 transition-transform resize-handle shadow-sm"
                      onMouseDown={(e) => handleResizeStart(e, box.id, "bl", box.box_2d)}
                    />
                    {/* Bottom Right */}
                    <div 
                      className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-nwse-resize z-50 hover:scale-125 transition-transform resize-handle shadow-sm"
                      onMouseDown={(e) => handleResizeStart(e, box.id, "br", box.box_2d)}
                    />
                  </>
                )}

                {/* Floating Label Changer dropdown */}
                {showLabelDropdownForId === box.id && (
                  <div 
                    className="absolute top-8 left-0 min-w-40 bg-[#111114] border border-slate-800 rounded p-2 shadow-2xl z-40 label-picker pointer-events-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1 font-sans">Select Class:</div>
                    <div className="flex flex-col gap-1 max-h-32 overflow-y-auto mb-2 pr-1 custom-scrollbar">
                      {classes.map((cls, clsIdx) => (
                        <button
                          key={cls}
                          onClick={() => handleUpdateBoxLabel(box.id, cls)}
                          className={`text-left px-2 py-1 rounded text-xs transition-colors hover:bg-slate-800 text-slate-200 capitalize flex items-center justify-between ${
                            box.label === cls ? "bg-blue-600/20 text-blue-400 font-bold" : ""
                          }`}
                        >
                          <span>{cls}</span>
                          {clsIdx < 9 && (
                            <span className="text-[9px] text-zinc-500 font-mono font-normal">[{clsIdx + 1}]</span>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-slate-800 pt-2 flex gap-1">
                      <input
                        type="text"
                        placeholder="Type class name..."
                        autoFocus
                        value={newLabel}
                        onChange={(e) => setNewLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddNewClassAndAssign(box.id);
                        }}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                      />
                      <button
                        onClick={() => handleAddNewClassAndAssign(box.id)}
                        className="bg-blue-600 hover:bg-blue-500 p-1 text-white rounded cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Current Dynamic Drawing box */}
          {isDrawing && drawStart && currentMousePos && (
            <div
              className="absolute border-2 border-dashed border-blue-400 bg-blue-400/10 pointer-events-none z-40"
              style={{
                top: `${Math.min(drawStart.y, currentMousePos.y)}%`,
                left: `${Math.min(drawStart.x, currentMousePos.x)}%`,
                height: `${Math.abs(drawStart.y - currentMousePos.y)}%`,
                width: `${Math.abs(drawStart.x - currentMousePos.x)}%`,
              }}
            />
          )}
        </div>
      </div>

      {/* AI Insights & Reasoning Terminal (CoT) */}
      {(detectedScene || modelReasoning) && (
        <div className="bg-[#0d0d11]/80 rounded-xl p-4 flex flex-col gap-3 shadow-sm border border-zinc-900/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200">
                AI Vision Assistant Analysis
              </span>
            </div>
            <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono capitalize">
              Powered by {selectedAiModel}
            </span>
          </div>

          {detectedScene && (
            <div className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-2.5 rounded border border-zinc-900/10">
              🔍 <strong className="text-slate-200">Scene Identified:</strong> "{detectedScene}"
            </div>
          )}

          {modelReasoning && (
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => setShowReasoning(!showReasoning)}
                className="text-[9px] font-bold text-zinc-500 hover:text-zinc-300 uppercase tracking-wider text-left flex items-center gap-1 cursor-pointer transition-colors outline-none"
              >
                <span>{showReasoning ? "▼ Hide" : "▶ Show"} Model Reasoning Chain</span>
                {selectedAiModel === "deepseek" && (
                  <span className="text-[8px] bg-blue-950 text-blue-400 px-1 py-0.2 rounded font-mono">CoT Thinking</span>
                )}
              </button>

              {showReasoning && (
                <div className="bg-slate-950 p-3 rounded font-mono text-[10px] text-zinc-400 border border-zinc-900/5 select-text overflow-x-auto max-h-48 custom-scrollbar whitespace-pre-wrap leading-relaxed">
                  {modelReasoning}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Guide Footer */}
      <div className="text-xs text-slate-500 text-center select-none bg-[#111114]/30 rounded-lg p-2.5">
        💡 <strong className="text-slate-400">Annotation Tip:</strong> Click and drag on the image to draw a bounding box. Once drawn, select the class from the popup dropdown or enter a new class name.
      </div>
    </div>
  );
};
