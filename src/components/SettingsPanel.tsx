import React, { useState, useEffect } from "react";
import { 
  Key, 
  Server, 
  Sliders, 
  Eye, 
  EyeOff, 
  Save, 
  RefreshCw, 
  SlidersHorizontal, 
  Settings, 
  Cpu, 
  FileCode, 
  Flame, 
  CheckCircle, 
  Monitor, 
  Layers 
} from "lucide-react";
import { TrainingConfig } from "../types";
import { ToggleSwitch } from "./ToggleSwitch";

interface SettingsPanelProps {
  config: TrainingConfig;
  onUpdateConfig: (newConfig: TrainingConfig) => void;
  selectedAiModel: "deepseek" | "gemini" | "chatgpt" | "llama";
  setSelectedAiModel: (model: "deepseek" | "gemini" | "chatgpt" | "llama") => void;
  confidenceThreshold: number;
  setConfidenceThreshold: (val: number) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  config,
  onUpdateConfig,
  selectedAiModel,
  setSelectedAiModel,
  confidenceThreshold,
  setConfidenceThreshold,
}) => {
  // Local Settings States
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem("user_gemini_api_key") || "";
  });
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [backendStatus, setBackendStatus] = useState<{ status: string; hasApiKey: boolean } | null>(null);
  const [checkingBackend, setCheckingBackend] = useState<boolean>(false);
  const [isSavedNotice, setIsSavedNotice] = useState<boolean>(false);

  // Advanced model configurations saved to local storage
  const [customEndpoint, setCustomEndpoint] = useState<string>(() => {
    return localStorage.getItem("user_model_endpoint") || "/api/run-inference";
  });
  const [nmsIouThreshold, setNmsIouThreshold] = useState<number>(() => {
    const val = localStorage.getItem("setting_nms_iou");
    return val ? parseFloat(val) : 0.45;
  });
  const [maxDetections, setMaxDetections] = useState<number>(() => {
    const val = localStorage.getItem("setting_max_detections");
    return val ? parseInt(val) : 25;
  });
  const [gridTheme, setGridTheme] = useState<"none" | "dotted" | "solid">(() => {
    return (localStorage.getItem("setting_grid_theme") as any) || "dotted";
  });
  const [boxColor, setBoxColor] = useState<string>(() => {
    return localStorage.getItem("setting_box_color") || "#3b82f6"; // default blue
  });
  const [boxThickness, setBoxThickness] = useState<number>(() => {
    const val = localStorage.getItem("setting_box_thickness");
    return val ? parseInt(val) : 2;
  });
  const [labelFontSize, setLabelFontSize] = useState<string>(() => {
    return localStorage.getItem("setting_label_font_size") || "xs";
  });
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(() => {
    const val = localStorage.getItem("setting_auto_save");
    return val !== "false";
  });

  // Query server health status to see if environment has default key
  const verifyBackendKey = async () => {
    setCheckingBackend(true);
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        const data = await res.json();
        setBackendStatus({ status: data.status, hasApiKey: data.hasApiKey });
      } else {
        setBackendStatus({ status: "error", hasApiKey: false });
      }
    } catch (e) {
      setBackendStatus({ status: "unreachable", hasApiKey: false });
    } finally {
      setCheckingBackend(false);
    }
  };

  useEffect(() => {
    verifyBackendKey();
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem("user_gemini_api_key", geminiApiKey);
    localStorage.setItem("user_model_endpoint", customEndpoint);
    localStorage.setItem("setting_nms_iou", nmsIouThreshold.toString());
    localStorage.setItem("setting_max_detections", maxDetections.toString());
    localStorage.setItem("setting_grid_theme", gridTheme);
    localStorage.setItem("setting_box_color", boxColor);
    localStorage.setItem("setting_box_thickness", boxThickness.toString());
    localStorage.setItem("setting_label_font_size", labelFontSize);
    localStorage.setItem("setting_auto_save", autoSaveEnabled.toString());

    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 3000);
  };

  return (
    <div className="w-full flex flex-col gap-4 animate-fade-in font-sans pb-10 text-zinc-300">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#0a0a0d]/40 border border-zinc-900/40 p-3 rounded-xl shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-blue-600/10 text-blue-400 rounded-md border border-blue-500/10">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-sans">Workspace Settings</h2>
            <p className="text-[9px] text-zinc-500 mt-0.5">Override vision model configurations, active workspace credentials, and default augmentations.</p>
          </div>
        </div>

        <button
          onClick={handleSaveSettings}
          className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow transition-all duration-150"
        >
          {isSavedNotice ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-300" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Section 1: API Credentials & Vision Server Configuration */}
        <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-3.5 flex flex-col gap-3 shadow-sm">
          <div className="flex items-center gap-1.5 border-b border-zinc-900/30 pb-1.5">
            <Key className="w-3.5 h-3.5 text-amber-500" />
            <h3 className="text-[10px] font-bold text-slate-200 uppercase tracking-wider">AI Server & Endpoints</h3>
          </div>

          {/* Gemini API key input field */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Google Gemini API Key</label>
              
              {/* Key Verification Badges */}
              {checkingBackend ? (
                <span className="text-[8px] text-zinc-500 flex items-center gap-0.5 font-mono">
                  <RefreshCw className="w-2 h-2 animate-spin" /> checking...
                </span>
              ) : backendStatus?.hasApiKey ? (
                <span className="text-[8px] bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 px-1 py-0.2 rounded font-mono font-medium">
                  🟢 System Preset Active
                </span>
              ) : geminiApiKey.trim() !== "" ? (
                <span className="text-[8px] bg-blue-950/40 text-blue-400 border border-blue-900/30 px-1 py-0.2 rounded font-mono font-medium">
                  🔵 Override Key Set
                </span>
              ) : (
                <span className="text-[8px] bg-amber-950/40 text-amber-500 border border-amber-900/30 px-1 py-0.2 rounded font-mono font-medium">
                  🟡 No Active Key
                </span>
              )}
            </div>
            
            <p className="text-[8.5px] text-zinc-500 leading-normal mb-0.5">
              Supply a custom key to power real vision classification and object segmentation directly.
            </p>

            <div className="relative flex items-center">
              <input
                type={showApiKey ? "text" : "password"}
                placeholder={backendStatus?.hasApiKey ? "••••••••••••••••••••••••" : "AIzaSy..."}
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                className="w-full bg-[#050507] border border-zinc-900/80 hover:border-zinc-800 text-[10px] text-zinc-100 rounded-md pl-2.5 pr-8 py-1.5 focus:outline-none focus:border-blue-500/80 font-mono transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 text-zinc-500 hover:text-zinc-300 focus:outline-none cursor-pointer"
              >
                {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Model Server Endpoint */}
          <div className="flex flex-col gap-1 mt-0.5">
            <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Vision Proxy Endpoint URL</label>
            <input
              type="text"
              value={customEndpoint}
              onChange={(e) => setCustomEndpoint(e.target.value)}
              className="w-full bg-[#050507] border border-zinc-900/80 hover:border-zinc-800 text-[10px] text-zinc-100 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-blue-500/80 font-mono transition-colors"
            />
            <span className="text-[8px] text-zinc-500">
              The proxy route which handles secure backend image-classification.
            </span>
          </div>

          {/* AI Model Default Selector */}
          <div className="flex flex-col gap-1 mt-0.5">
            <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Active Vision Assistant Preset</label>
            <select
              value={selectedAiModel}
              onChange={(e) => setSelectedAiModel(e.target.value as any)}
              className="w-full bg-[#050507] border border-zinc-900/80 hover:border-zinc-800 text-[10px] text-zinc-200 rounded-md px-2 py-1.5 focus:outline-none focus:border-blue-500/80 font-sans cursor-pointer transition-colors"
            >
              <option value="deepseek">DeepSeek-R1 (High reasoning CoT bounding-box planning)</option>
              <option value="gemini">Gemini 2.5 Flash (Direct high-fidelity visual analysis)</option>
              <option value="chatgpt">ChatGPT-4o (Standard enterprise computer vision weights)</option>
              <option value="llama">LLaMA 3.3 (Fast open-source local-like tensor inference)</option>
            </select>
          </div>
        </div>

        {/* Section 2: Core Vision Model Predictions tuning */}
        <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-3.5 flex flex-col gap-3 shadow-sm">
          <div className="flex items-center gap-1.5 border-b border-zinc-900/30 pb-1.5">
            <Sliders className="w-3.5 h-3.5 text-blue-500" />
            <h3 className="text-[10px] font-bold text-slate-200 uppercase tracking-wider">Inference Engine Tuning</h3>
          </div>

          {/* Model Confidence Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center text-[9px] uppercase font-bold text-zinc-400">
              <span>Confidence Threshold</span>
              <span className="font-mono text-blue-400 bg-blue-950/40 px-1.5 py-0.2 rounded text-[8px]">
                {(confidenceThreshold * 100).toFixed(0)}%
              </span>
            </div>
            <p className="text-[8.5px] text-zinc-500 leading-normal">
              Minimum score required to render a bounding box in test viewport.
            </p>
            <input
              type="range"
              min="0.10"
              max="1.00"
              step="0.05"
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
              className="w-full h-1 accent-blue-500 bg-zinc-900 rounded-lg appearance-none cursor-pointer focus:outline-none mt-1"
            />
          </div>

          {/* NMS IoU Threshold */}
          <div className="flex flex-col gap-1 mt-1">
            <div className="flex justify-between items-center text-[9px] uppercase font-bold text-zinc-400">
              <span>NMS IoU Threshold</span>
              <span className="font-mono text-purple-400 bg-purple-950/40 px-1.5 py-0.2 rounded text-[8px]">
                {nmsIouThreshold.toFixed(2)}
              </span>
            </div>
            <p className="text-[8.5px] text-zinc-500 leading-normal">
              Intersection over Union. Decides overlapping detection merging strategy.
            </p>
            <input
              type="range"
              min="0.10"
              max="0.95"
              step="0.05"
              value={nmsIouThreshold}
              onChange={(e) => setNmsIouThreshold(parseFloat(e.target.value))}
              className="w-full h-1 accent-purple-500 bg-zinc-900 rounded-lg appearance-none cursor-pointer focus:outline-none mt-1"
            />
          </div>

          {/* Max detections slider */}
          <div className="flex flex-col gap-1 mt-1">
            <div className="flex justify-between items-center text-[9px] uppercase font-bold text-zinc-400">
              <span>Max Detections Count</span>
              <span className="font-mono text-zinc-300 bg-zinc-950 px-1.5 py-0.2 rounded text-[8px]">
                {maxDetections} boxes
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="100"
              step="5"
              value={maxDetections}
              onChange={(e) => setMaxDetections(parseInt(e.target.value))}
              className="w-full h-1 accent-zinc-500 bg-zinc-900 rounded-lg appearance-none cursor-pointer focus:outline-none mt-1"
            />
          </div>
        </div>

        {/* Section 3: Workspace Editor Layout Options */}
        <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-3.5 flex flex-col gap-3 shadow-sm">
          <div className="flex items-center gap-1.5 border-b border-zinc-900/30 pb-1.5">
            <Monitor className="w-3.5 h-3.5 text-emerald-500" />
            <h3 className="text-[10px] font-bold text-slate-200 uppercase tracking-wider">Canvas & Label Editor</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Box Color Selection */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Box Stroke Color</label>
              <div className="flex items-center gap-1.5 bg-[#050507] border border-zinc-900 p-1.5 rounded-md">
                <input
                  type="color"
                  value={boxColor}
                  onChange={(e) => setBoxColor(e.target.value)}
                  className="w-5 h-5 rounded border-0 cursor-pointer bg-transparent"
                />
                <span className="text-[10px] font-mono text-zinc-300 uppercase">{boxColor}</span>
              </div>
            </div>

            {/* Box Stroke Thickness */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Box Thickness</label>
              <select
                value={boxThickness}
                onChange={(e) => setBoxThickness(parseInt(e.target.value))}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-200 rounded-md px-2 py-1.5 cursor-pointer focus:outline-none"
              >
                <option value={1}>1px (Thin)</option>
                <option value={2}>2px (Standard)</option>
                <option value={3}>3px (Bold)</option>
                <option value={4}>4px (Extra Thick)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Grid theme default */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Canvas Overlay Grid</label>
              <select
                value={gridTheme}
                onChange={(e) => setGridTheme(e.target.value as any)}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-200 rounded-md px-2 py-1.5 cursor-pointer focus:outline-none"
              >
                <option value="none">No Grid overlay</option>
                <option value="dotted">Dotted matrix</option>
                <option value="solid">Full structural grid</option>
              </select>
            </div>

            {/* Font size for tags */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Label Font Size</label>
              <select
                value={labelFontSize}
                onChange={(e) => setLabelFontSize(e.target.value)}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-200 rounded-md px-2 py-1.5 cursor-pointer focus:outline-none"
              >
                <option value="xs">9px (Compact)</option>
                <option value="sm">11px (Normal)</option>
                <option value="base">13px (Large)</option>
              </select>
            </div>
          </div>

          {/* Interactive Toggle for Autosave */}
          <div className="flex items-center justify-between bg-[#050507]/60 border border-zinc-900/60 p-2.5 rounded-lg">
            <div>
              <span className="block text-[10px] font-bold text-slate-200 uppercase tracking-wide">Auto-Save Annotations</span>
              <span className="block text-[8px] text-zinc-500 mt-0.5">Persist vectors instantly in browser state.</span>
            </div>
            <ToggleSwitch
              checked={autoSaveEnabled}
              onChange={(val) => setAutoSaveEnabled(val)}
            />
          </div>
        </div>

        {/* Section 4: Training Pipeline Simulation tuning */}
        <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-3.5 flex flex-col gap-3 shadow-sm">
          <div className="flex items-center gap-1.5 border-b border-zinc-900/30 pb-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <h3 className="text-[10px] font-bold text-slate-200 uppercase tracking-wider">Simulated Hyperparameters</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Default training epochs */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Default Epochs</label>
              <input
                type="number"
                min="10"
                max="100"
                value={config.epochs}
                onChange={(e) => onUpdateConfig({ ...config, epochs: parseInt(e.target.value) })}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-100 rounded-md px-2 py-1.5 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            {/* Default learning rate */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Learning Rate</label>
              <input
                type="number"
                step="0.0001"
                min="0.0001"
                max="0.05"
                value={config.learningRate}
                onChange={(e) => onUpdateConfig({ ...config, learningRate: parseFloat(e.target.value) })}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-100 rounded-md px-2 py-1.5 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Optimizer */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Weights updater</label>
              <select
                value={config.optimizer}
                onChange={(e) => onUpdateConfig({ ...config, optimizer: e.target.value })}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-200 rounded-md px-2 py-1.5 cursor-pointer focus:outline-none"
              >
                <option value="Adam">Adam (Adaptive Moment)</option>
                <option value="AdamW">AdamW (Decoupled weight)</option>
                <option value="SGD">SGD (Stochastic Gradient)</option>
              </select>
            </div>

            {/* Batch size */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">GPU Batch Size</label>
              <select
                value={config.batchSize}
                onChange={(e) => onUpdateConfig({ ...config, batchSize: parseInt(e.target.value) })}
                className="w-full bg-[#050507] border border-zinc-900 text-[10px] text-zinc-200 rounded-md px-2 py-1.5 cursor-pointer focus:outline-none"
              >
                <option value={8}>8 images</option>
                <option value={16}>16 images (Optimized)</option>
                <option value={32}>32 images</option>
                <option value={64}>64 images</option>
              </select>
            </div>
          </div>

          <div className="border border-zinc-900/60 bg-[#050507]/20 p-2.5 rounded text-[8.5px] text-zinc-500 leading-normal font-sans">
            💡 <strong>Training Simulation:</strong> These weights direct local backpropagation epochs to render loss decay curves realistically.
          </div>
        </div>

      </div>

      {/* Connection troubleshooting guidance footer */}
      <div className="bg-[#050507] border border-zinc-900/50 p-3 rounded-lg flex flex-col gap-1 text-[8.5px] text-zinc-500 leading-relaxed max-w-full">
        <strong className="text-zinc-400">How to use custom model integrations:</strong>
        <p>1. Get a Gemini API key from <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">Google AI Studio</a>.</p>
        <p>2. Paste it in the input above and press <strong>Save Changes</strong> to store on your local computer.</p>
        <p>3. Go to <strong>Annotate</strong> or <strong>Test Model</strong>. Bounding box coordinates will route securely via your key, enabling computer vision on custom photos!</p>
      </div>

    </div>
  );
};
