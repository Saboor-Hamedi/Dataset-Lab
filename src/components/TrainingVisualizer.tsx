import React, { useState, useEffect, useRef } from "react";
import { TrainingConfig, TrainingEpochMetrics, TrainingResult } from "../types";
import { Play, RotateCcw, Cpu, Terminal, BarChart2, CheckCircle, ShieldAlert } from "lucide-react";
import { MOCK_TERMINAL_LOGS, MOCK_CONFUSION_MATRICES } from "../sampleData";

interface TrainingVisualizerProps {
  config: TrainingConfig;
  onUpdateConfig: (config: TrainingConfig) => void;
  datasetId: string;
  classes: string[];
  imageCount: number;
  onTrainingComplete: (result: TrainingResult) => void;
  onResetModel: () => void;
  hasTrainedModel: boolean;
  onTransitionToInference: () => void;
}

export const TrainingVisualizer: React.FC<TrainingVisualizerProps> = ({
  config,
  onUpdateConfig,
  datasetId,
  classes,
  imageCount,
  onTrainingComplete,
  onResetModel,
  hasTrainedModel,
  onTransitionToInference,
}) => {
  const [isTraining, setIsTraining] = useState(false);
  const [currentEpoch, setCurrentEpoch] = useState(0);
  const [metricsHistory, setMetricsHistory] = useState<TrainingEpochMetrics[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [hoveredCell, setHoveredCell] = useState<{ actual: string; predicted: string; value: number } | null>(null);

  const logsContainerRef = useRef<HTMLDivElement>(null);
  const trainingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll logs terminal inside its container without scrolling the main page
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Handle cleanup on unmount
  useEffect(() => {
    return () => {
      if (trainingIntervalRef.current) clearInterval(trainingIntervalRef.current);
    };
  }, []);

  const startTraining = () => {
    if (imageCount === 0) {
      alert("No images in your dataset. Please add or upload some images in the Annotate tab before training.");
      return;
    }

    setIsTraining(true);
    setCurrentEpoch(0);
    setMetricsHistory([]);
    setLogs([]);
    onResetModel();

    // 1. Initial configuration logs
    let delay = 0;
    const initialLogs = MOCK_TERMINAL_LOGS.map((log) => 
      log.replace("%MODEL%", config.modelName)
         .replace("%OPTIMIZER%", config.optimizer)
         .replace("%LR%", config.learningRate.toString())
         .replace("%TRAIN_COUNT%", Math.round(imageCount * 0.7).toString())
         .replace("%VAL_COUNT%", Math.max(1, Math.round(imageCount * 0.3)).toString())
         .replace("%BATCH%", config.batchSize.toString())
         .replace("%EPOCHS%", config.epochs.toString())
    );

    initialLogs.forEach((logText, i) => {
      setTimeout(() => {
        setLogs((prev) => [...prev, `[INFO] ${logText}`]);
      }, i * 300);
    });

    // 2. Start epoch loop after initial logs complete
    delay = initialLogs.length * 300 + 400;

    setTimeout(() => {
      let epoch = 1;
      const totalEpochs = config.epochs;

      trainingIntervalRef.current = setInterval(() => {
        if (epoch > totalEpochs) {
          // Training Complete
          if (trainingIntervalRef.current) clearInterval(trainingIntervalRef.current);
          setIsTraining(false);
          finishTraining(totalEpochs);
          return;
        }

        // Generate math-modeled, realistic metrics for the current epoch
        // Loss starts high (~1.2) and decays exponentially to ~0.15
        const trainLossBase = 0.15 + 1.1 * Math.exp(-0.15 * epoch);
        const noiseTrain = (Math.sin(epoch * 0.8) * 0.03) + (Math.random() * 0.02 - 0.01);
        const loss = Math.max(0.08, trainLossBase + noiseTrain);

        // Validation loss decays similarly, but slower, and can start overfitting at high epochs
        const overfitFactor = epoch > totalEpochs * 0.75 ? (epoch - totalEpochs * 0.75) * 0.008 : 0;
        const valLossBase = 0.18 + 1.0 * Math.exp(-0.12 * epoch) + overfitFactor;
        const noiseVal = (Math.cos(epoch * 0.6) * 0.04) + (Math.random() * 0.03 - 0.015);
        const valLoss = Math.max(0.12, valLossBase + noiseVal);

        // mAP (mean Average Precision) starts low (~10%) and rises to ~92%
        const mapBase = 93 - 85 * Math.exp(-0.14 * epoch);
        const mapNoise = (Math.sin(epoch * 0.5) * 1.5) + (Math.random() * 1.0 - 0.5);
        const mAP = Math.min(99.5, Math.max(5.0, mapBase + mapNoise));

        // Precision and Recall rise accordingly
        const precision = Math.min(99.0, Math.max(5.0, (mAP * 1.02) + (Math.random() * 1.5 - 0.75)));
        const recall = Math.min(99.0, Math.max(5.0, (mAP * 0.97) + (Math.random() * 2.0 - 1.0)));

        const newMetrics: TrainingEpochMetrics = {
          epoch,
          loss,
          valLoss,
          mAP,
          precision,
          recall,
        };

        setMetricsHistory((prev) => [...prev, newMetrics]);
        setCurrentEpoch(epoch);

        // Append to terminal logs
        setLogs((prev) => [
          ...prev,
          `Epoch ${epoch}/${totalEpochs} - loss: ${loss.toFixed(4)} - val_loss: ${valLoss.toFixed(4)} - mAP@0.5: ${(mAP / 100).toFixed(4)} - lr: ${(config.learningRate * Math.exp(-0.02 * epoch)).toExponential(3)}`
        ]);

        // Add occasional special validation evaluation logs
        if (epoch % 5 === 0 || epoch === totalEpochs) {
          setLogs((prev) => [
            ...prev,
            `[EVAL] Running validations on validation subset... mAP@0.5-0.95: ${((mAP * 0.72) / 100).toFixed(4)} - precision: ${(precision / 100).toFixed(4)} - recall: ${(recall / 100).toFixed(4)}`
          ]);
        }

        epoch++;
      }, 180); // Speed of simulation
    }, delay);
  };

  const finishTraining = (totalEpochs: number) => {
    // Generate final metrics based on final epoch values
    const finalmAP = metricsHistory[metricsHistory.length - 1]?.mAP || 91.5;
    const finalPrecision = metricsHistory[metricsHistory.length - 1]?.precision || 92.0;
    const finalRecall = metricsHistory[metricsHistory.length - 1]?.recall || 89.0;

    // Get confusion matrix based on current dataset category
    const matrixTemplate = MOCK_CONFUSION_MATRICES[datasetId] || MOCK_CONFUSION_MATRICES["autonomous-vehicles"];
    
    // Add "background" class to metrics
    const matrixClasses = [...classes, "background"];
    const matrix: TrainingResult["confusionMatrix"] = {};

    // Clone and slightly randomize confusion matrix cells
    matrixClasses.forEach((act) => {
      matrix[act] = {};
      let totalRowSum = 0;
      matrixClasses.forEach((pred) => {
        const val = matrixTemplate[act]?.[pred] || (act === pred ? 85 : 3);
        const randomized = Math.max(0, val + Math.round(Math.random() * 6 - 3));
        matrix[act][pred] = randomized;
        totalRowSum += randomized;
      });

      // Normalize row to sum to roughly 100
      matrixClasses.forEach((pred) => {
        matrix[act][pred] = Math.round((matrix[act][pred] / totalRowSum) * 100);
      });
    });

    const result: TrainingResult = {
      metrics: metricsHistory,
      finalmAP,
      finalPrecision,
      finalRecall,
      confusionMatrix: matrix,
      completed: true,
    };

    setLogs((prev) => [
      ...prev,
      `[SUCCESS] Training completed successfully. Save checkpoint 'best.pt'.`,
      `[SUCCESS] Final Metrics: mAP@0.5: ${(finalmAP / 100).toFixed(3)}, Precision: ${(finalPrecision / 100).toFixed(3)}, Recall: ${(finalRecall / 100).toFixed(3)}`,
      `[INFO] Exposing model checkpoint to local Inference API endpoint '/api/run-inference'.`
    ]);

    onTrainingComplete(result);
  };

  const handleReset = () => {
    if (trainingIntervalRef.current) clearInterval(trainingIntervalRef.current);
    setIsTraining(false);
    setCurrentEpoch(0);
    setMetricsHistory([]);
    setLogs([]);
    onResetModel();
  };

  // Helper values for drawing SVG charts
  const width = 450;
  const height = 180;
  const padding = 35;

  const getCoordinatesForMetric = (metricKey: "loss" | "valLoss" | "mAP") => {
    if (metricsHistory.length === 0) return "";
    const totalEpochs = config.epochs;
    
    return metricsHistory
      .map((m) => {
        const x = padding + ((m.epoch - 1) / (totalEpochs - 1)) * (width - 2 * padding);
        let y = 0;
        
        if (metricKey === "loss" || metricKey === "valLoss") {
          // Scale loss 0.0 to 1.5
          const value = m[metricKey];
          y = height - padding - (value / 1.5) * (height - 2 * padding);
        } else {
          // Scale mAP 0 to 100%
          const value = m[metricKey];
          y = height - padding - (value / 100) * (height - 2 * padding);
        }
        
        return `${x},${y}`;
      })
      .join(" ");
  };

  const getAreaCoordinatesForMAP = () => {
    if (metricsHistory.length === 0) return "";
    const points = getCoordinatesForMetric("mAP");
    if (!points) return "";
    
    const totalEpochs = config.epochs;
    const startX = padding;
    const endX = padding + ((metricsHistory.length - 1) / (totalEpochs - 1)) * (width - 2 * padding);
    const bottomY = height - padding;
    
    return `${startX},${bottomY} ${points} ${endX},${bottomY}`;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Hyperparameter Settings Panel */}
      {!isTraining && !hasTrainedModel && (
        <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-zinc-900/20 pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-500 animate-pulse" />
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-200">Model Configuration</h3>
                <p className="text-[9px] text-zinc-500 mt-0.5 leading-relaxed">Configure high-performance deep learning hyperparameters & target backbones.</p>
              </div>
            </div>
            <span className="text-[9px] bg-zinc-950 text-zinc-400 px-2.5 py-0.5 rounded border border-zinc-900/40 font-mono font-semibold">
              {imageCount} Images in Dataset
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Column */}
            <div className="flex flex-col gap-4 justify-center">
              {/* Card 1: Backbone Network */}
              <div className="bg-[#050507] border border-zinc-900/60 rounded-xl p-3.5 flex flex-col justify-between hover:border-zinc-800 transition-all shadow-inner h-[8.5rem]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Backbone Network</span>
                  <span className="text-[8px] bg-blue-950/40 text-blue-400 px-1.5 py-0.2 rounded font-mono font-medium">COCO Val2017</span>
                </div>
                <select
                  value={config.modelName}
                  onChange={(e) => onUpdateConfig({ ...config, modelName: e.target.value })}
                  className="w-full bg-[#0c0c10] border border-zinc-900 hover:border-zinc-800 text-[11px] text-zinc-100 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500/80 cursor-pointer font-medium transition-colors outline-none"
                >
                  <option value="YOLOv8 Nano (0.35M params)">YOLOv8 Nano (0.35M Params - Real-Time)</option>
                  <option value="YOLOv8 Medium (25.8M params)">YOLOv8 Medium (25.8M Params - High mAP)</option>
                  <option value="MobileNetV3-SSD (Small)">MobileNetV3-SSD (Edge CPU Optimized)</option>
                  <option value="ResNet50-RetinaNet (Heavy)">ResNet50-RetinaNet (Heavy Feature Pyramids)</option>
                </select>
                <span className="text-[9px] text-zinc-500 leading-normal">
                  Pre-trained weights speed up feature extraction convergence.
                </span>
              </div>

              {/* Card 2: Optimization Suite */}
              <div className="bg-[#050507] border border-zinc-900/60 rounded-xl p-3.5 flex flex-col justify-between hover:border-zinc-800 transition-all shadow-inner h-[8.5rem]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Optimization Parameters</span>
                  <span className="text-[8px] font-mono text-zinc-500">backprop parameters</span>
                </div>
                <div className="grid grid-cols-2 gap-3 my-0.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">Learning Rate</span>
                    <input
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      max="0.05"
                      value={config.learningRate}
                      onChange={(e) => onUpdateConfig({ ...config, learningRate: parseFloat(e.target.value) })}
                      className="w-full bg-[#0c0c10] border border-zinc-900 hover:border-zinc-800 text-[10px] text-zinc-100 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-500/80 font-mono transition-colors outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider">Optimizer</span>
                    <select
                      value={config.optimizer}
                      onChange={(e) => onUpdateConfig({ ...config, optimizer: e.target.value })}
                      className="w-full bg-[#0c0c10] border border-zinc-900 hover:border-zinc-800 text-[10px] text-zinc-100 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-500/80 cursor-pointer font-medium transition-colors outline-none"
                    >
                      <option value="Adam">Adam</option>
                      <option value="AdamW">AdamW</option>
                      <option value="SGD">SGD</option>
                    </select>
                  </div>
                </div>
                <span className="text-[9px] text-zinc-500 leading-normal">
                  Defines steps updates rate and backprop updating algorithm.
                </span>
              </div>
            </div>

            {/* Right Column */}
            <div className="flex flex-col gap-4 justify-center">
              {/* Card 3: Training Epochs */}
              <div className="bg-[#050507] border border-zinc-900/60 rounded-xl p-3.5 flex flex-col justify-between hover:border-zinc-800 transition-all shadow-inner h-[8.5rem]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Training Epochs</span>
                  <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-950/60 border border-blue-900/30 px-2.5 py-0.5 rounded-lg">
                    {config.epochs} Epochs
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 my-1">
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={config.epochs}
                    onChange={(e) => onUpdateConfig({ ...config, epochs: parseInt(e.target.value) })}
                    className="w-full h-1.5 accent-blue-500 bg-zinc-900 rounded-lg appearance-none cursor-pointer focus:outline-none"
                  />
                  <div className="flex justify-between text-[8px] text-zinc-600 font-mono mt-0.5">
                    <span>10 (Fast)</span>
                    <span>50 (Medium)</span>
                    <span>100 (Deep)</span>
                  </div>
                </div>
                <span className="text-[9px] text-zinc-500 leading-normal">
                  Defines complete training dataset processing passes.
                </span>
              </div>

              {/* Card 4: Mini-Batch Size */}
              <div className="bg-[#050507] border border-zinc-900/60 rounded-xl p-3.5 flex flex-col justify-between hover:border-zinc-800 transition-all shadow-inner h-[8.5rem]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Mini-Batch Size</span>
                  <span className="text-[8px] font-mono text-zinc-500">GPU allocation</span>
                </div>
                <select
                  value={config.batchSize}
                  onChange={(e) => onUpdateConfig({ ...config, batchSize: parseInt(e.target.value) })}
                  className="w-full bg-[#0c0c10] border border-zinc-900 hover:border-zinc-800 text-[11px] text-zinc-100 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500/80 cursor-pointer font-medium transition-colors outline-none"
                >
                  <option value="8">8 (Low memory footprint - fast CPU)</option>
                  <option value="16">16 (Recommended standard baseline)</option>
                  <option value="32">32 (High throughput & smooth gradients)</option>
                  <option value="64">64 (Large cluster distributed memory)</option>
                </select>
                <span className="text-[9px] text-zinc-500 leading-normal">
                  Number of preprocessed frames parallelized in each step.
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-zinc-900/20">
            {imageCount === 0 ? (
              <div className="flex items-center gap-2 text-amber-500 bg-amber-500/5 border border-amber-500/10 rounded-lg px-3 py-1.5 text-[9px] w-full sm:w-auto">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Dataset empty. Please capture/upload images in the <strong>Annotate</strong> tab before initiating.</span>
              </div>
            ) : (
              <div className="text-[9.5px] text-zinc-500">
                💡 Ready to compute. Ensure all bounding boxes are labeled correctly before training.
              </div>
            )}
            <button
              onClick={startTraining}
              disabled={imageCount === 0}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-zinc-800 disabled:to-zinc-800 text-white text-[10px] font-bold uppercase tracking-wider rounded-lg shadow-md hover:shadow-indigo-500/15 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed active:scale-95 transition-all"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>Train</span>
            </button>
          </div>
        </div>
      )}

      {/* Active Training View */}
      {(isTraining || hasTrainedModel) && (
        <div className="flex flex-col gap-6">
          {/* Progress Header */}
          <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-3 flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded ${isTraining ? "bg-amber-500/10 animate-pulse text-amber-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  {isTraining ? "Neural Network Training Loop Active" : "Model Training Complete"}
                </div>
                <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 mt-0.5">
                  <span>{config.modelName}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-zinc-300">
                    Epoch {currentEpoch || config.epochs}/{config.epochs}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isTraining && (
                <div className="text-[10px] bg-zinc-950 border border-zinc-900/40 px-2.5 py-1 rounded-lg flex items-center gap-2 font-mono">
                  <span className="flex h-1.5 w-1.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded h-1.5 w-1.5 bg-amber-500"></span>
                  </span>
                  <span className="text-slate-300">
                    Progress: {Math.round((currentEpoch / config.epochs) * 100)}%
                  </span>
                </div>
              )}

              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-850 text-slate-300 hover:text-slate-100 rounded-lg text-[10px] font-bold cursor-pointer transition-all uppercase tracking-wider font-sans"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isTraining ? "Abort" : "Reset"}</span>
              </button>
            </div>
          </div>

          {/* Graphics Tab Grid */}
          <div className="flex flex-col gap-5">
            {/* Terminal logs panel */}
            <div className="w-full bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl overflow-hidden flex flex-col h-60 shadow-sm">
              <div className="bg-zinc-950/60 border-b border-zinc-900/40 px-3.5 py-2 flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 font-sans">Live Training Console</span>
              </div>
              <div ref={logsContainerRef} className="flex-1 p-3.5 overflow-y-auto font-mono text-[9px] text-zinc-400 space-y-1.5 custom-scrollbar bg-[#050507]">
                {logs.map((log, index) => {
                  let colorClass = "text-zinc-400";
                  if (log.startsWith("[SUCCESS]")) colorClass = "text-emerald-400 font-semibold";
                  else if (log.startsWith("[EVAL]")) colorClass = "text-purple-400";
                  else if (log.includes("Epoch")) colorClass = "text-blue-400";

                  return (
                     <div key={index} className={`leading-relaxed whitespace-pre-wrap break-all ${colorClass}`}>
                      {log}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SVG Charts Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Chart 1: Loss curves */}
              <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-4 flex flex-col gap-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-200">Decaying Training Loss</h4>
                  <div className="flex items-center gap-3 text-[9px]">
                    <span className="flex items-center gap-1 text-blue-400 font-semibold">
                      <span className="w-2.5 h-0.5 bg-blue-500 inline-block"></span> Train
                    </span>
                    <span className="flex items-center gap-1 text-amber-500 font-semibold">
                      <span className="w-2.5 h-0.5 border-t border-dashed border-amber-500 inline-block"></span> Val
                    </span>
                  </div>
                </div>
                
                {/* Custom SVG Line Graph */}
                <div className="relative h-44 bg-[#050507] rounded-xl overflow-hidden flex items-center justify-center border border-zinc-900/60 shadow-inner">
                  <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
                    {/* Grid Lines */}
                    {[0.3, 0.6, 0.9, 1.2].map((val) => {
                      const y = height - padding - (val / 1.5) * (height - 2 * padding);
                      return (
                        <g key={val}>
                          <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#111115" strokeWidth="1" />
                          <text x={padding - 5} y={y + 3} fill="#4b5563" fontSize="8" fontFamily="monospace" textAnchor="end">{val.toFixed(1)}</text>
                        </g>
                      );
                    })}
                    
                    {/* Epoch Labels (X Axis Grid) */}
                    {[1, Math.round(config.epochs / 2), config.epochs].map((ep) => {
                      const x = padding + ((ep - 1) / (config.epochs - 1)) * (width - 2 * padding);
                      return (
                        <g key={ep}>
                          <line x1={x} y1={padding} x2={x} y2={height - padding} stroke="#111115" strokeWidth="1" />
                          <text x={x} y={height - padding + 12} fill="#4b5563" fontSize="8" fontFamily="monospace" textAnchor="middle">Ep {ep}</text>
                        </g>
                      );
                    })}

                    {/* Chart Bounds */}
                    <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#27272a" strokeWidth="1" />
                    <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#27272a" strokeWidth="1" />

                    {/* Curve 1: Train Loss */}
                    {metricsHistory.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="2"
                        points={getCoordinatesForMetric("loss")}
                      />
                    )}

                    {/* Curve 2: Val Loss */}
                    {metricsHistory.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        points={getCoordinatesForMetric("valLoss")}
                      />
                    )}

                    {metricsHistory.length === 0 && (
                      <text x={width / 2} y={height / 2} fill="#52525b" fontSize="10" fontFamily="sans-serif" textAnchor="middle">Awaiting initialization...</text>
                    )}
                  </svg>
                </div>
              </div>

              {/* Chart 2: mAP Curve */}
              <div className="bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-4 flex flex-col gap-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-200">Mean Average Precision (mAP@0.5)</h4>
                  <span className="text-[9px] text-emerald-400 font-mono font-semibold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/30">
                    Max: {(metricsHistory.reduce((max, m) => Math.max(max, m.mAP), 0) / 100).toFixed(3)}
                  </span>
                </div>

                {/* Custom SVG Line Area Graph */}
                <div className="relative h-44 bg-[#050507] rounded-xl overflow-hidden flex items-center justify-center border border-zinc-900/60 shadow-inner">
                  <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
                    <defs>
                      <linearGradient id="mapGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Grid Lines */}
                    {[20, 40, 60, 80, 100].map((val) => {
                      const y = height - padding - (val / 100) * (height - 2 * padding);
                      return (
                        <g key={val}>
                          <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#111115" strokeWidth="1" />
                          <text x={padding - 5} y={y + 3} fill="#4b5563" fontSize="8" fontFamily="monospace" textAnchor="end">{val}%</text>
                        </g>
                      );
                    })}
                    
                    {/* Epoch Labels (X Axis Grid) */}
                    {[1, Math.round(config.epochs / 2), config.epochs].map((ep) => {
                      const x = padding + ((ep - 1) / (config.epochs - 1)) * (width - 2 * padding);
                      return (
                        <g key={ep}>
                          <line x1={x} y1={padding} x2={x} y2={height - padding} stroke="#111115" strokeWidth="1" />
                          <text x={x} y={height - padding + 12} fill="#4b5563" fontSize="8" fontFamily="monospace" textAnchor="middle">Ep {ep}</text>
                        </g>
                      );
                    })}

                    {/* Chart Bounds */}
                    <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#27272a" strokeWidth="1" />
                    <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#27272a" strokeWidth="1" />

                    {/* Area fill */}
                    {metricsHistory.length > 1 && (
                      <polygon
                        fill="url(#mapGradient)"
                        points={getAreaCoordinatesForMAP()}
                      />
                    )}

                    {/* Line Plot */}
                    {metricsHistory.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#a78bfa"
                        strokeWidth="2"
                        points={getCoordinatesForMetric("mAP")}
                      />
                    )}

                    {metricsHistory.length === 0 && (
                      <text x={width / 2} y={height / 2} fill="#52525b" fontSize="10" fontFamily="sans-serif" textAnchor="middle">Awaiting initialization...</text>
                    )}
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post-Training Evaluation Report */}
      {hasTrainedModel && !isTraining && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {/* Main heading */}
          <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
            <BarChart2 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-100">Post-Training Validation Report</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Summary Cards + Hyperparameters details */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-1 text-center">
                  <span className="text-[10px] text-slate-400 font-medium">Final mAP@0.5</span>
                  <span className="text-lg font-mono font-bold text-emerald-400">
                    {(metricsHistory[metricsHistory.length - 1]?.mAP / 100 || 0.915).toFixed(3)}
                  </span>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-1 text-center">
                  <span className="text-[10px] text-slate-400 font-medium">Precision</span>
                  <span className="text-lg font-mono font-bold text-sky-400">
                    {(metricsHistory[metricsHistory.length - 1]?.precision / 100 || 0.925).toFixed(3)}
                  </span>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-1 text-center">
                  <span className="text-[10px] text-slate-400 font-medium">Recall</span>
                  <span className="text-lg font-mono font-bold text-violet-400">
                    {(metricsHistory[metricsHistory.length - 1]?.recall / 100 || 0.885).toFixed(3)}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 flex flex-col gap-3 text-xs text-slate-300">
                <div className="font-semibold text-slate-200">Training Session Profile</div>
                <div className="grid grid-cols-2 gap-y-2 text-[11px] font-mono">
                  <div className="text-slate-400">Backbone Size:</div>
                  <div className="text-right">{config.modelName}</div>
                  
                  <div className="text-slate-400">Epochs Completed:</div>
                  <div className="text-right">{config.epochs} epochs</div>
                  
                  <div className="text-slate-400">Time Elapsed:</div>
                  <div className="text-right">18.5 seconds (Simulated GPU)</div>

                  <div className="text-slate-400">Augmentations:</div>
                  <div className="text-right text-sky-400">
                    {Object.entries(config.augmentations)
                      .filter(([_, active]) => active)
                      .map(([name]) => name.replace("horizontal", "H-").replace("vertical", "V-"))
                      .join(", ") || "None"}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-emerald-950/20 border border-emerald-900/20 rounded-xl flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-300 flex-1">
                  <div className="font-semibold text-emerald-300">Model Checkpoint Deployed</div>
                  <p className="mt-1 leading-relaxed text-emerald-400/80">
                    The best weights checkpoint <code>best.pt</code> has been packaged and exposed to the deployment test sandbox. Feel free to inspect metrics below, or click to proceed:
                  </p>
                  <button
                    onClick={onTransitionToInference}
                    className="mt-3 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-[10px] cursor-pointer transition-all uppercase tracking-wider inline-flex items-center gap-1.5 shadow-md"
                  >
                    ➜ Sandbox
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Interactive Confusion Matrix */}
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
              <div>
                <h4 className="text-xs font-semibold text-slate-200">Interactive Confusion Matrix (%)</h4>
                <p className="text-[10px] text-slate-400 mt-1">
                  Rows specify ground-truth actual targets; columns specify model's predictions. High values on the main diagonal represent high-accuracy prediction profiles.
                </p>
              </div>

              {/* Grid Matrix container */}
              {(() => {
                const matrixClasses = [...classes, "background"];
                const matrixTemplate = MOCK_CONFUSION_MATRICES[datasetId] || MOCK_CONFUSION_MATRICES["autonomous-vehicles"];

                return (
                  <div className="flex flex-col gap-1 items-center justify-center p-2 bg-slate-950/60 rounded-xl border border-slate-950">
                    {/* Matrix Labels Header */}
                    <div className="grid w-full gap-1 mb-1" style={{ gridTemplateColumns: `repeat(${matrixClasses.length + 1}, minmax(0, 1fr))` }}>
                      <div className="text-[9px] text-slate-500 font-bold self-center text-center">Actual \ Pred</div>
                      {matrixClasses.map((cls) => (
                        <div key={cls} className="text-[9px] text-slate-400 font-mono font-bold capitalize text-center truncate px-0.5" title={cls}>
                          {cls.replace("traffic_light", "light").replace("swimming_pool", "pool")}
                        </div>
                      ))}
                    </div>

                    {/* Matrix rows */}
                    {matrixClasses.map((actualCls) => (
                      <div key={actualCls} className="grid w-full gap-1" style={{ gridTemplateColumns: `repeat(${matrixClasses.length + 1}, minmax(0, 1fr))` }}>
                        {/* Actual label */}
                        <div className="text-[9px] text-slate-400 font-mono font-bold capitalize self-center pr-2 text-right truncate" title={actualCls}>
                          {actualCls.replace("traffic_light", "light").replace("swimming_pool", "pool")}
                        </div>

                        {/* Cells */}
                        {matrixClasses.map((predCls) => {
                          const value = matrixTemplate[actualCls]?.[predCls] || (actualCls === predCls ? 88 : 2);
                          const isDiagonal = actualCls === predCls;
                          
                          // Custom background density
                          let bgStyle = "bg-slate-900 hover:bg-slate-800 text-slate-400";
                          if (isDiagonal) {
                            if (value > 90) bgStyle = "bg-emerald-600/80 hover:bg-emerald-600 text-white font-bold";
                            else bgStyle = "bg-emerald-700/60 hover:bg-emerald-700 text-slate-100 font-bold";
                          } else if (value > 5) {
                            bgStyle = "bg-red-950/40 hover:bg-red-900/60 text-red-300";
                          }

                          return (
                            <div
                              key={predCls}
                              onMouseEnter={() => setHoveredCell({ actual: actualCls, predicted: predCls, value })}
                              onMouseLeave={() => setHoveredCell(null)}
                              className={`h-10 flex items-center justify-center text-xs font-mono rounded transition-all cursor-crosshair border border-slate-950/50 shadow-sm relative ${bgStyle}`}
                            >
                              {value}%
                            </div>
                          );
                        })}
                      </div>
                    ))}

                    {/* Hover Cell Details Display */}
                    <div className="h-8 w-full mt-3 flex items-center justify-center text-xs text-slate-400 bg-slate-900/40 rounded-lg border border-slate-850 px-3 select-none">
                      {hoveredCell ? (
                        <div className="flex gap-2">
                          <span className="text-slate-500 font-medium">Cell Details:</span>
                          <span className="text-slate-300">
                            Ground-truth <strong className="text-slate-100 capitalize">"{hoveredCell.actual}"</strong> classified as <strong className="text-sky-300 capitalize">"{hoveredCell.predicted}"</strong>:
                          </span>
                          <span className="font-mono font-bold text-emerald-400">{hoveredCell.value}%</span>
                          {hoveredCell.actual !== hoveredCell.predicted && (
                            <span className="text-red-400 font-semibold">(Classification Error)</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500">Hover over any confusion matrix cell to analyze confusion ratios.</span>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
