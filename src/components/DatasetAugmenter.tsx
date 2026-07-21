import React from "react";
import { DatasetImage, TrainingConfig } from "../types";
import { Sliders, Check, Image as ImageIcon } from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";

interface DatasetAugmenterProps {
  image: DatasetImage | null;
  config: TrainingConfig;
  onUpdateConfig: (config: TrainingConfig) => void;
}

export const DatasetAugmenter: React.FC<DatasetAugmenterProps> = ({
  image,
  config,
  onUpdateConfig,
}) => {
  const toggleAugmentation = (key: keyof TrainingConfig["augmentations"]) => {
    const updated = {
      ...config,
      augmentations: {
        ...config.augmentations,
        [key]: !config.augmentations[key],
      },
    };
    onUpdateConfig(updated);
  };

  // Pre-configured CSS styles representing active augmentations
  const getAugmentedStyle = (index: number) => {
    let filter = "";
    let transform = "";

    if (config.augmentations.horizontalFlip && index === 1) {
      transform += "scaleX(-1) ";
    }
    if (config.augmentations.verticalFlip && index === 2) {
      transform += "scaleY(-1) ";
    }
    if (config.augmentations.rotation90 && index === 3) {
      transform += "rotate(90deg) ";
    }
    if (config.augmentations.blur && (index === 1 || index === 3)) {
      filter += "blur(1.5px) ";
    }
    if (config.augmentations.brightnessContrast) {
      if (index === 1) filter += "brightness(1.3) contrast(1.2) ";
      if (index === 2) filter += "brightness(0.7) contrast(0.8) ";
    }
    if (config.augmentations.grayscale && (index === 2 || index === 3)) {
      filter += "grayscale(100%) ";
    }

    return {
      filter: filter || "none",
      transform: transform || "none",
      transition: "all 0.3s ease",
    };
  };

  const getAugmentationLabel = (index: number) => {
    switch (index) {
      case 0: return "Original Baseline";
      case 1:
        return [
          config.augmentations.horizontalFlip ? "H-Flip" : "",
          config.augmentations.blur ? "Blur" : "",
          config.augmentations.brightnessContrast ? "High Bright" : "",
        ].filter(Boolean).join(" + ") || "Augmented Batch A";
      case 2:
        return [
          config.augmentations.verticalFlip ? "V-Flip" : "",
          config.augmentations.grayscale ? "Grayscale" : "",
          config.augmentations.brightnessContrast ? "Low Bright" : "",
        ].filter(Boolean).join(" + ") || "Augmented Batch B";
      case 3:
        return [
          config.augmentations.rotation90 ? "90° Rotation" : "",
          config.augmentations.blur ? "Blur" : "",
          config.augmentations.grayscale ? "Grayscale" : "",
        ].filter(Boolean).join(" + ") || "Augmented Batch C";
      default: return "Augmented Batch";
    }
  };

  const augList = [
    { key: "horizontalFlip" as const, name: "Horizontal Flip", desc: "Flips images horizontally to teach viewpoint invariance." },
    { key: "verticalFlip" as const, name: "Vertical Flip", desc: "Flips images vertically (good for aerial drone/satellite views)." },
    { key: "rotation90" as const, name: "90° Rotation", desc: "Rotates images at orthogonal angles to prevent orientation bias." },
    { key: "randomCrop" as const, name: "Random Crop", desc: "Simulates scale variations and object occlusion." },
    { key: "blur" as const, name: "Gaussian Blur", desc: "Slightly defocuses input to improve resistance to focus noise." },
    { key: "brightnessContrast" as const, name: "Brightness & Contrast", desc: "Randomizes exposures to handle outdoor lighting spikes." },
    { key: "grayscale" as const, name: "Grayscale Color-Drop", desc: "Drops color layers to focus solely on structural geometry." },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full">
      {/* Configuration Column */}
      <div className="lg:col-span-4 bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-4 flex flex-col gap-3.5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sliders className="w-4 h-4 text-blue-500" />
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-100">Dataset Augmentations</h3>
          </div>
          <p className="text-[9.5px] text-zinc-500 leading-relaxed">
            Spatial and exposure regularizations to prevent deep learning overfitting.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          {augList.map((aug) => {
            const active = config.augmentations[aug.key];
            return (
              <div
                key={aug.key}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-all border ${
                  active
                    ? "bg-blue-600/5 text-slate-200 border-blue-500/20"
                    : "bg-zinc-950/20 hover:bg-zinc-900/30 text-slate-400 border-zinc-950"
                }`}
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className={`text-[10px] font-bold ${active ? "text-slate-200" : "text-zinc-400"}`}>
                    {aug.name}
                  </span>
                  <span className="text-[8.5px] text-zinc-600 truncate max-w-[150px] sm:max-w-[200px] lg:max-w-[130px] xl:max-w-[180px]">
                    {aug.desc}
                  </span>
                </div>
                <ToggleSwitch
                  checked={active}
                  onChange={() => toggleAugmentation(aug.key)}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Grid Preview Column */}
      <div className="lg:col-span-8 bg-[#0d0d11]/80 backdrop-blur-md border border-zinc-900/40 rounded-xl p-4 flex flex-col gap-3">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-200">Real-Time Batch Previews</h3>
          <p className="text-[9.5px] text-zinc-500 leading-relaxed">
            Simulated visualization of how a deep convolutional data loader preprocesses your frames across random validation epochs.
          </p>
        </div>

        {image ? (
          <div className="grid grid-cols-2 gap-3.5 flex-1">
            {[0, 1, 2, 3].map((idx) => (
              <div 
                key={idx} 
                className="relative bg-[#050507] rounded overflow-hidden flex flex-col h-44 shadow-inner border border-zinc-900/30"
              >
                {/* Image display with augmented styles applied */}
                <div className="flex-1 overflow-hidden flex items-center justify-center p-2 bg-[#050507]">
                  <div className="relative max-w-full inline-block">
                    <img
                      src={image.url}
                      alt={image.name}
                      className="max-h-32 max-w-full object-contain rounded-sm block"
                      style={getAugmentedStyle(idx)}
                    />

                    {/* Draw simulated bounding boxes to demonstrate box augmentation */}
                    {image.annotations.map((ann, aIdx) => {
                      // Coordinates scaled
                      const [ymin, xmin, ymax, xmax] = ann.box_2d;
                      let top = ymin;
                      let left = xmin;
                      let width = xmax - xmin;
                      let height = ymax - ymin;

                      // If flip is enabled, adjust the simulated box position in CSS preview
                      if (config.augmentations.horizontalFlip && idx === 1) {
                        left = 100 - xmax;
                      }
                      if (config.augmentations.verticalFlip && idx === 2) {
                        top = 100 - ymax;
                      }

                      return (
                        <div
                          key={aIdx}
                          className="absolute border border-emerald-500 bg-emerald-500/10 transition-all pointer-events-none"
                          style={{
                            top: `${top}%`,
                            left: `${left}%`,
                            width: `${width}%`,
                            height: `${height}%`,
                            filter: getAugmentedStyle(idx).filter,
                            transform: getAugmentedStyle(idx).transform,
                            transformOrigin: "center",
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Subtitle / Annotation */}
                <div className="bg-[#0c0c0f] px-3 py-1 flex justify-between items-center text-[10px]">
                  <span className="text-zinc-500 font-semibold truncate max-w-[130px] capitalize">
                    {getAugmentationLabel(idx)}
                  </span>
                  <span className="text-[9px] text-zinc-600 font-mono">
                    Batch #{idx + 1}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-zinc-900/40 rounded bg-[#050507]/40 p-12 text-center text-zinc-500 h-64">
            <ImageIcon className="w-8 h-8 text-zinc-700 mb-2" />
            <div className="text-xs">No active image loaded.</div>
            <div className="text-[10px] text-zinc-600 mt-1 leading-relaxed">Go to the Annotation tab and select an image to see augmentation overlays.</div>
          </div>
        )}
      </div>
    </div>
  );
};
