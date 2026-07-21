import React from "react";
import { DatasetImage, Annotation, TrainingConfig } from "../types";
import { Play, RefreshCw, Cpu, Image as ImageIcon } from "lucide-react";

interface InferenceSandboxProps {
  selectedImage: DatasetImage | null;
  classes: string[];
  hasTrainedModel: boolean;
  config: TrainingConfig;
  confidenceThreshold: number;
  setConfidenceThreshold: (val: number) => void;
  runModelInference: () => void;
  isInferenceRunning: boolean;
  filteredPredictions: Annotation[];
  predictions: Annotation[];
  inferenceError: string | null;
  inferenceStats: {
    latency: number;
    preprocess: number;
    postprocess: number;
    device: string;
  } | null;
}

export const InferenceSandbox: React.FC<InferenceSandboxProps> = ({
  selectedImage,
  classes,
  hasTrainedModel,
  config,
  confidenceThreshold,
  setConfidenceThreshold,
  runModelInference,
  isInferenceRunning,
  filteredPredictions,
  predictions,
  inferenceError,
  inferenceStats,
}) => {
  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Controls Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-[#0d0d11]/80 backdrop-blur-md rounded-xl p-4 border border-zinc-900/40">
        <div className="flex-1 flex flex-col gap-1.5 max-w-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-sans">
              Confidence Threshold
            </span>
            <span className="text-[10px] font-mono text-blue-400 font-bold bg-blue-950/40 px-2.5 py-0.5 rounded border border-blue-900/30">
              {Math.round(confidenceThreshold * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0.10"
            max="0.95"
            step="0.05"
            value={confidenceThreshold}
            onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer h-1 bg-[#050507] rounded-lg"
          />
        </div>

        <button
          onClick={runModelInference}
          disabled={isInferenceRunning || !selectedImage}
          className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-zinc-800 disabled:to-zinc-800 text-xs font-bold text-white rounded-lg cursor-pointer transition-all flex items-center justify-center gap-2 uppercase tracking-wider shadow-md hover:shadow-indigo-500/10 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isInferenceRunning ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Predicting...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Predict</span>
            </>
          )}
        </button>
      </div>

      {/* Telemetry Stats Bar */}
      {inferenceStats && !isInferenceRunning && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#0d0d11]/80 backdrop-blur-md rounded-xl p-3.5 border border-zinc-900/40 text-[10px] font-mono animate-fade-in">
          <div className="flex flex-col gap-1 px-1">
            <span className="text-zinc-500 uppercase text-[8.5px] font-bold tracking-wider font-sans">Deployment Target</span>
            <span className="text-zinc-300 font-bold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-500" />
              {inferenceStats.device}
            </span>
          </div>
          <div className="flex flex-col gap-1 px-1">
            <span className="text-zinc-500 uppercase text-[8.5px] font-bold tracking-wider font-sans">Pre-process</span>
            <span className="text-zinc-300 font-bold">{inferenceStats.preprocess} ms</span>
          </div>
          <div className="flex flex-col gap-1 px-1">
            <span className="text-zinc-500 uppercase text-[8.5px] font-bold tracking-wider font-sans">Inference Latency</span>
            <span className="text-blue-400 font-bold">{inferenceStats.latency} ms</span>
          </div>
          <div className="flex flex-col gap-1 px-1">
            <span className="text-zinc-500 uppercase text-[8.5px] font-bold tracking-wider font-sans">NMS Post-process</span>
            <span className="text-zinc-300 font-bold">{inferenceStats.postprocess} ms</span>
          </div>
        </div>
      )}

      {inferenceError && (
        <div className="text-[11px] bg-red-950/20 border border-red-900/40 text-red-300 p-3.5 rounded flex flex-col gap-1 leading-relaxed">
          <div className="font-bold uppercase tracking-wider text-[10px]">Inference Execution Failed</div>
          <div>{inferenceError}</div>
          <div className="text-[9.5px] text-red-400 mt-1">
            Note: Sample split images run simulated tensor predictions local-side. Base64 custom test frames query Gemini API, which requires a valid secret key.
          </div>
        </div>
      )}

      {/* Center Image Canvas Frame */}
      {selectedImage ? (
        <div className="relative bg-[#050507] rounded border border-zinc-900/40 overflow-hidden flex items-center justify-center p-2 min-h-120 shadow-inner">
          <div className="relative max-w-full inline-block">
            <img
              src={selectedImage.url}
              alt={selectedImage.name}
              className="max-h-140 max-w-full object-contain rounded-sm pointer-events-none block"
            />

            {/* Overlaid Predictions */}
            {filteredPredictions.map((pred) => {
              const [ymin, xmin, ymax, xmax] = pred.box_2d;
              const top = `${ymin}%`;
              const left = `${xmin}%`;
              const height = `${ymax - ymin}%`;
              const width = `${xmax - xmin}%`;

              return (
                <div
                  key={pred.id}
                  className="absolute border-2 border-blue-500 bg-blue-500/10 z-30 pointer-events-none"
                  style={{ top, left, height, width }}
                >
                  {/* Decorative modern target corners */}
                  <div className="absolute top-0 left-0 w-1.5 h-1.5 bg-white border border-blue-500 -mt-0.5 -ml-0.5"></div>
                  <div className="absolute top-0 right-0 w-1.5 h-1.5 bg-white border border-blue-500 -mt-0.5 -mr-0.5"></div>
                  <div className="absolute bottom-0 left-0 w-1.5 h-1.5 bg-white border border-blue-500 -mb-0.5 -ml-0.5"></div>
                  <div className="absolute bottom-0 right-0 w-1.5 h-1.5 bg-white border border-blue-500 -mb-0.5 -mr-0.5"></div>

                  {/* Floating Prediction tag */}
                  <div className="absolute -top-5.5 left-0 px-1.5 py-0.5 bg-blue-600 rounded-sm text-[9px] font-bold text-white flex items-center gap-1 shadow select-none">
                    <span className="capitalize">{pred.label}</span>
                    {pred.confidence && (
                      <span className="opacity-90 font-mono text-[8px] bg-blue-800 px-1 rounded-sm">
                        {Math.round(pred.confidence * 100)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {predictions.length === 0 && !isInferenceRunning && (
            <div className="absolute inset-0 bg-[#050507]/75 flex flex-col items-center justify-center text-center p-6">
              <div className="p-3 bg-[#0d0d11] rounded-sm text-zinc-500 mb-3 border border-zinc-900/30">
                <Cpu className="w-5 h-5 text-blue-500" />
              </div>
              <span className="text-xs text-zinc-300 font-bold uppercase tracking-wider">
                Inference Sandbox Staged
              </span>
              <p className="text-[11px] text-zinc-500 mt-1 max-w-xs leading-relaxed">
                Click "Run Inference" above to pass this test split image through the network weights and view predicted bounding vectors.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center border border-dashed border-zinc-900/60 rounded bg-[#050507]/40 p-12 text-center text-zinc-500 h-64">
          <ImageIcon className="w-8 h-8 text-zinc-700 mb-2" />
          <div className="text-xs">No active test split frame selected.</div>
        </div>
      )}
    </div>
  );
};
