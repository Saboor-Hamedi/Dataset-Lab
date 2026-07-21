import { useState, useEffect, useMemo } from "react";
import { DatasetImage, Annotation, TrainingConfig, TrainingResult, DatasetCategory } from "./types";
import { SAMPLE_CATEGORIES } from "./sampleData";
import { AnnotatorCanvas } from "./components/AnnotatorCanvas";
import { DatasetAugmenter } from "./components/DatasetAugmenter";
import { TrainingVisualizer } from "./components/TrainingVisualizer";
import { InferenceSandbox } from "./components/InferenceSandbox";
import { SettingsPanel } from "./components/SettingsPanel";
import { CameraCapture } from "./components/CameraCapture";
import { DatasetTableView } from "./components/DatasetTableView";
import { 
  Plus, 
  Trash2, 
  FolderOpen, 
  Layers, 
  BookOpen, 
  FileCode,
  Copy,
  Check,
  Cpu,
  Play,
  Sliders,
  CheckCircle,
  Settings,
  HelpCircle,
  Search,
  Filter,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertCircle,
  Camera,
  Table,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen
} from "lucide-react";

export default function App() {
  // 1. Core Navigation & Workspace Tab
  const [categories, setCategories] = useState<DatasetCategory[]>(() => {
    const stored = localStorage.getItem("visual_dataset_categories");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {}
    }
    return SAMPLE_CATEGORIES;
  });
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    return localStorage.getItem("visual_dataset_selected_category") || "autonomous-vehicles";
  });
  const [selectedAiModel, setSelectedAiModel] = useState<"deepseek" | "gemini" | "chatgpt" | "llama">("deepseek");
  const [classes, setClasses] = useState<string[]>([]);
  const [customCaptureDirectory, setCustomCaptureDirectory] = useState<string>(() => {
    return localStorage.getItem("visual_dataset_capture_directory") || "captured/data_capture";
  });
  
  // Initialize images state from localStorage to preserve captures/uploads
  const [images, setImages] = useState<DatasetImage[]>(() => {
    const stored = localStorage.getItem("visual_dataset_images");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.error("Failed to parse stored images", e);
      }
    }
    return [];
  });

  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [activeTestImageId, setActiveTestImageId] = useState<string | null>(null);
  
  // 1.5. Large Dataset & High Performance scaling states (supports up to millions of images)
  const [sidebarSearch, setSidebarSearch] = useState<string>("");
  const [sidebarFilter, setSidebarFilter] = useState<"all" | "labeled" | "unlabeled">("all");
  const [sidebarFolderFilter, setSidebarFolderFilter] = useState<string>("all");
  const [sidebarPage, setSidebarPage] = useState<number>(1);
  const sidebarPageSize = 15;

  const [showCameraModal, setShowCameraModal] = useState<boolean>(false);

  const [testSearch, setTestSearch] = useState<string>("");
  const [testPage, setTestPage] = useState<number>(1);
  const testPageSize = 15;

  const [simulationActive, setSimulationActive] = useState<boolean>(false);
  const [simulationCount, setSimulationCount] = useState<number>(0);
  
  // FLAT Tab architecture (no nested sub-tabs)
  const [activeTab, setActiveTab] = useState<"prepare" | "augment" | "train" | "deploy" | "settings">("prepare");
  
  // Collapsible sidebar states
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState<boolean>(true);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState<boolean>(true);
  
  // Right sidebar sub-tabs
  const [rightSidebarTab, setRightSidebarTab] = useState<"labels" | "yolov8" | "guide">("labels");
  const [newClassName, setNewClassName] = useState<string>("");
  const [copiedYaml, setCopiedYaml] = useState<boolean>(false);

  // 2. Training Configurations
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    modelName: "YOLOv8 Nano (0.35M params)",
    epochs: 25,
    batchSize: 16,
    learningRate: 0.001,
    optimizer: "AdamW",
    augmentations: {
      horizontalFlip: true,
      verticalFlip: false,
      rotation90: false,
      randomCrop: false,
      blur: true,
      brightnessContrast: true,
      grayscale: false,
    },
  });

  const [hasTrainedModel, setHasTrainedModel] = useState<boolean>(false);
  const [trainingResult, setTrainingResult] = useState<TrainingResult | null>(null);
  const [showTrainingSuccessModal, setShowTrainingSuccessModal] = useState<boolean>(false);

  // 3. Inference / Testing States
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.5);
  const [isInferenceRunning, setIsInferenceRunning] = useState<boolean>(false);
  const [predictions, setPredictions] = useState<Annotation[]>([]);
  const [inferenceStats, setInferenceStats] = useState<{
    latency: number;
    preprocess: number;
    postprocess: number;
    device: string;
  } | null>(null);
  const [inferenceError, setInferenceError] = useState<string | null>(null);

  // Sync images state with localStorage
  useEffect(() => {
    try {
      localStorage.setItem("visual_dataset_images", JSON.stringify(images));
    } catch (e) {
      console.warn("localStorage write failed", e);
    }
  }, [images]);

  // Sync categories, selectedCategoryId, and customCaptureDirectory with localStorage
  useEffect(() => {
    try {
      localStorage.setItem("visual_dataset_categories", JSON.stringify(categories));
    } catch (e) {
      console.warn("localStorage write failed for categories", e);
    }
  }, [categories]);

  useEffect(() => {
    if (selectedCategoryId) {
      localStorage.setItem("visual_dataset_selected_category", selectedCategoryId);
    }
  }, [selectedCategoryId]);

  useEffect(() => {
    if (customCaptureDirectory) {
      localStorage.setItem("visual_dataset_capture_directory", customCaptureDirectory);
    }
  }, [customCaptureDirectory]);

  // Load selected category images and classes on category change
  useEffect(() => {
    const category = categories.find((c) => c.id === selectedCategoryId);
    if (category) {
      setClasses([...category.defaultClasses]);

      // Map sample images into split dataset
      const mappedImages: DatasetImage[] = category.sampleImages.map((img, index) => {
        // Simple heuristic: First N-1 are train split, last one is test split
        const isLast = index === category.sampleImages.length - 1;
        const split = isLast ? "test" : "train";
        
        return {
          id: `${selectedCategoryId}_img_${index}`,
          name: img.name,
          url: img.url,
          split,
          category: selectedCategoryId,
          annotations: img.annotations.map((ann, aIdx) => ({
            id: `box_${selectedCategoryId}_${index}_${aIdx}`,
            box_2d: ann.box_2d,
            label: ann.label,
          })),
        };
      });

      // Merge mapped default samples with existing user uploads, camera captures, and other categories' images
      setImages((prev) => {
        const otherAndCustom = prev.filter(
          (img) => img.category !== selectedCategoryId || img.id.startsWith("custom_") || img.id.startsWith("captured_")
        );
        const hasSampleImages = prev.some((img) => img.id.startsWith(`${selectedCategoryId}_img_`));
        const merged = hasSampleImages ? prev : [...otherAndCustom, ...mappedImages];

        // Safely set active train/prepare image
        const currentActive = merged.find((img) => img.id === activeImageId);
        if (!currentActive || currentActive.category !== selectedCategoryId) {
          const firstTrainImg = merged.find((img) => img.category === selectedCategoryId && img.split === "train");
          if (firstTrainImg) {
            setActiveImageId(firstTrainImg.id);
          } else {
            const firstAny = merged.find((img) => img.category === selectedCategoryId);
            if (firstAny) setActiveImageId(firstAny.id);
          }
        }

        // Safely set active test/inference image
        const currentActiveTest = merged.find((img) => img.id === activeTestImageId);
        if (!currentActiveTest || currentActiveTest.category !== selectedCategoryId) {
          const firstTestImg = merged.find((img) => img.category === selectedCategoryId && img.split === "test");
          if (firstTestImg) {
            setActiveTestImageId(firstTestImg.id);
          }
        }

        return merged;
      });
    }

    // Reset model and states when switching presets
    setHasTrainedModel(false);
    setTrainingResult(null);
    setPredictions([]);
    setInferenceStats(null);
    setInferenceError(null);
    setShowTrainingSuccessModal(false);

    // Reset pagination and performance filters
    setSidebarPage(1);
    setTestPage(1);
    setSidebarSearch("");
    setSidebarFilter("all");
    setTestSearch("");
    setSimulationActive(false);
    setSimulationCount(0);
  }, [selectedCategoryId, categories]);

  const activeImage = images.find((img) => img.id === activeImageId) || null;
  const activeTestImage = images.find((img) => img.id === activeTestImageId) || null;

  // Split datasets (Memoized for high performance on up to 1M items)
  const trainImages = useMemo(() => {
    return images.filter((img) => img.split === "train");
  }, [images]);

  const testImages = useMemo(() => {
    return images.filter((img) => img.split === "test");
  }, [images]);

  // Dataset Diagnostics & Quality metrics (Memoized for high performance)
  const diagnostics = useMemo(() => {
    const classCounts = classes.reduce((acc, cls) => {
      acc[cls] = 0;
      return acc;
    }, {} as { [key: string]: number });

    let totalAnnotations = 0;
    images.forEach((img) => {
      if (img.split === "train") {
        img.annotations.forEach((ann) => {
          const lbl = ann.label.toLowerCase();
          if (classCounts[lbl] !== undefined) {
            classCounts[lbl]++;
            totalAnnotations++;
          }
        });
      }
    });

    const unlabelledImages = trainImages.filter(img => img.annotations.length === 0).length;
    const labelledImagesCount = trainImages.length - unlabelledImages;
    const avgBoxes = labelledImagesCount > 0 ? (totalAnnotations / labelledImagesCount).toFixed(1) : "0.0";

    let datasetHealthScore = 100;
    const healthIssues: string[] = [];

    if (trainImages.length === 0) {
      datasetHealthScore = 0;
      healthIssues.push("No training images in dataset source.");
    } else {
      const zeroAnnotatedClasses = Object.keys(classCounts).filter(cls => classCounts[cls] === 0);
      if (zeroAnnotatedClasses.length > 0) {
        datasetHealthScore -= zeroAnnotatedClasses.length * 20;
        healthIssues.push(`${zeroAnnotatedClasses.length} class(es) have 0 training labels.`);
      }

      if (totalAnnotations > 5) {
        const counts = (Object.values(classCounts) as number[]).filter(c => c > 0);
        if (counts.length > 1) {
          const maxCount = Math.max(...counts);
          const minCount = Math.min(...counts);
          if (maxCount / minCount > 4) {
            datasetHealthScore -= 15;
            healthIssues.push("Extreme class imbalance (ratio > 4:1).");
          }
        }
      }

      if (unlabelledImages > 0) {
        datasetHealthScore -= Math.min(25, unlabelledImages * 5);
        healthIssues.push(`${unlabelledImages} frame(s) are unannotated.`);
      }
    }
    const datasetHealthScoreClamped = Math.max(10, datasetHealthScore);

    return {
      classCounts,
      totalAnnotations,
      unlabelledImages,
      labelledImagesCount,
      avgBoxes,
      datasetHealthScoreClamped,
      healthIssues,
    };
  }, [images, classes, trainImages]);

  const {
    classCounts,
    totalAnnotations,
    unlabelledImages,
    labelledImagesCount,
    avgBoxes,
    datasetHealthScoreClamped,
    healthIssues,
  } = diagnostics;

  // Extract unique folders in trainImages for active category (Memoized)
  const trainFolders = useMemo(() => {
    const folders = new Set<string>();
    trainImages.forEach((img) => {
      if (img.category === selectedCategoryId && img.folder) {
        folders.add(img.folder);
      }
    });
    return Array.from(folders).sort();
  }, [trainImages, selectedCategoryId]);

  // Filtered train images for the sidebar view (Memoized)
  const filteredTrainImages = useMemo(() => {
    let result = trainImages;

    if (sidebarFilter === "labeled") {
      result = result.filter(img => img.annotations.length > 0);
    } else if (sidebarFilter === "unlabeled") {
      result = result.filter(img => img.annotations.length === 0);
    }

    if (sidebarFolderFilter !== "all") {
      if (sidebarFolderFilter === "unassigned") {
        result = result.filter(img => !img.folder);
      } else {
        result = result.filter(img => img.folder === sidebarFolderFilter);
      }
    }

    if (sidebarSearch.trim()) {
      const query = sidebarSearch.toLowerCase();
      result = result.filter(img => 
        img.name.toLowerCase().includes(query) ||
        img.annotations.some(ann => ann.label.toLowerCase().includes(query))
      );
    }

    return result;
  }, [trainImages, sidebarFilter, sidebarFolderFilter, sidebarSearch]);

  // Paginated train images (Memoized)
  const paginatedTrainImages = useMemo(() => {
    const startIndex = (sidebarPage - 1) * sidebarPageSize;
    return filteredTrainImages.slice(startIndex, startIndex + sidebarPageSize);
  }, [filteredTrainImages, sidebarPage, sidebarPageSize]);

  // Total pages for train split
  const totalTrainPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredTrainImages.length / sidebarPageSize));
  }, [filteredTrainImages, sidebarPageSize]);

  // Filtered test images for the sidebar view (Memoized)
  const filteredTestImages = useMemo(() => {
    let result = testImages;

    if (testSearch.trim()) {
      const query = testSearch.toLowerCase();
      result = result.filter(img => 
        img.name.toLowerCase().includes(query) ||
        img.id.toLowerCase().includes(query)
      );
    }

    return result;
  }, [testImages, testSearch]);

  // Paginated test images (Memoized)
  const paginatedTestImages = useMemo(() => {
    const startIndex = (testPage - 1) * testPageSize;
    return filteredTestImages.slice(startIndex, startIndex + testPageSize);
  }, [filteredTestImages, testPage, testPageSize]);

  // Total pages for test split
  const totalTestPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredTestImages.length / testPageSize));
  }, [filteredTestImages, testPageSize]);

  // Handlers
  const handleUpdateAnnotations = (updatedAnnotations: Annotation[]) => {
    if (!activeImageId) return;
    setImages((prev) =>
      prev.map((img) =>
        img.id === activeImageId ? { ...img, annotations: updatedAnnotations } : img
      )
    );
  };

  const handleAddClass = (className: string) => {
    const clean = className.trim().toLowerCase();
    if (clean && !classes.includes(clean)) {
      setClasses((prev) => [...prev, clean]);
      setCategories((prevCategories) =>
        prevCategories.map((cat) =>
          cat.id === selectedCategoryId
            ? { ...cat, defaultClasses: Array.from(new Set([...cat.defaultClasses, clean])) }
            : cat
        )
      );
    }
  };

  const handleAddNewClassFromInput = () => {
    if (newClassName.trim()) {
      handleAddClass(newClassName);
      setNewClassName("");
    }
  };

  const handleDeleteClass = (className: string) => {
    setClasses((prev) => prev.filter((c) => c !== className));
    setCategories((prevCategories) =>
      prevCategories.map((cat) =>
        cat.id === selectedCategoryId
          ? { ...cat, defaultClasses: cat.defaultClasses.filter((c) => c !== className) }
          : cat
      )
    );
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        annotations: img.annotations.filter((ann) => ann.label !== className),
      }))
    );
  };

  const handleNavigateImage = (direction: "prev" | "next") => {
    if (filteredTrainImages.length === 0) return;
    const currentIndex = filteredTrainImages.findIndex((img) => img.id === activeImageId);
    let nextIndex = 0;
    if (currentIndex !== -1) {
      if (direction === "next") {
        nextIndex = (currentIndex + 1) % filteredTrainImages.length;
      } else {
        nextIndex = (currentIndex - 1 + filteredTrainImages.length) % filteredTrainImages.length;
      }
    }
    const nextImg = filteredTrainImages[nextIndex];
    setActiveImageId(nextImg.id);
    setSelectedBoxId(null);

    // Auto-advance sidebar page to follow selection
    const pageIndex = Math.floor(nextIndex / sidebarPageSize) + 1;
    setSidebarPage(pageIndex);
  };

  // High performance virtual simulator to test 50,000+ scaling!
  const handleSimulateLargeDataset = () => {
    setSimulationActive(true);
    const targetSize = 50000;
    setSimulationCount(targetSize);

    // Pre-declare simulated set using thin metadata descriptors to keep memory tiny
    const simulated: DatasetImage[] = Array.from({ length: targetSize }, (_, index) => {
      const split = index % 12 === 11 ? "test" : "train";
      // 0 to 3 annotations per image
      const annotationsCount = index % 4;
      const imageAnnotations: Annotation[] = [];
      
      for (let a = 0; a < annotationsCount; a++) {
        const randomClass = classes[a % classes.length] || "object";
        imageAnnotations.push({
          id: `sim_box_${index}_${a}`,
          label: randomClass,
          box_2d: [
            Math.floor(15 + (index % 10) * 5),
            Math.floor(20 + (index % 8) * 6),
            Math.floor(60 + (index % 10) * 3),
            Math.floor(70 + (index % 8) * 2),
          ] as [number, number, number, number],
        });
      }

      return {
        id: `sim_img_${index}`,
        name: `frame_${String(index + 1).padStart(6, '0')}.png`,
        // We reuse default category images so browser loads them instantly and takes no extra memory
        url: images[index % images.length]?.url || "https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop",
        split,
        category: selectedCategoryId,
        annotations: imageAnnotations,
      };
    });

    setImages(simulated);
    
    // Select first active elements
    const firstTrain = simulated.find((img) => img.split === "train");
    setActiveImageId(firstTrain ? firstTrain.id : simulated[0]?.id || null);

    const firstTest = simulated.find((img) => img.split === "test");
    setActiveTestImageId(firstTest ? firstTest.id : null);

    setSidebarPage(1);
    setTestPage(1);
    setSidebarSearch("");
    setSidebarFilter("all");
    setTestSearch("");
  };

  const handleResetDataset = () => {
    // Re-trigger category useEffect by temporarily clearing and resetting the selection
    const currentId = selectedCategoryId;
    setSelectedCategoryId("");
    setTimeout(() => {
      setSelectedCategoryId(currentId);
    }, 10);
  };

  // Uniform upload handler for both splits
  const handleUploadImage = (name: string, dataUrl: string, split: "train" | "test" = "train", folder?: string) => {
    const targetFolder = folder || (sidebarFolderFilter !== "all" && sidebarFolderFilter !== "unassigned" ? sidebarFolderFilter : customCaptureDirectory);
    const newImg: DatasetImage = {
      id: `custom_${split}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: name,
      url: dataUrl,
      split: split,
      annotations: [],
      category: selectedCategoryId,
      folder: targetFolder,
    };
    setImages((prev) => [newImg, ...prev]);
    if (split === "train") {
      setActiveImageId(newImg.id);
      setActiveTab("prepare");
    } else {
      setActiveTestImageId(newImg.id);
      setActiveTab("deploy");
    }
  };

  const handleTrainingComplete = (result: TrainingResult) => {
    setTrainingResult(result);
    setHasTrainedModel(true);
  };

  const handleResetModel = () => {
    setHasTrainedModel(false);
    setTrainingResult(null);
    setPredictions([]);
    setInferenceStats(null);
    setInferenceError(null);
  };

  // Run Inference Core Logic
  const runModelInference = async () => {
    if (!activeTestImage) return;

    setIsInferenceRunning(true);
    setInferenceError(null);
    setPredictions([]);
    setInferenceStats(null);

    try {
      if (activeTestImage.id.startsWith("custom_test_") || activeTestImage.id.startsWith("custom_")) {
        // Query server/Gemini to predict target coordinates
        const customKey = localStorage.getItem("user_gemini_api_key") || "";
        const response = await fetch("/api/run-inference", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "x-gemini-api-key": customKey,
          },
          body: JSON.stringify({
            image: activeTestImage.url,
            classes: classes,
            confidenceThreshold,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Model server inference error");
        }

        const data = await response.json();
        if (data.predictions && Array.isArray(data.predictions)) {
          const mapped: Annotation[] = data.predictions.map((p: any, index: number) => ({
            id: `pred_${Date.now()}_${index}`,
            box_2d: p.box_2d as [number, number, number, number],
            label: p.label,
            confidence: p.confidence || 0.85,
          }));
          setPredictions(mapped);

          setInferenceStats({
            latency: Math.round(180 + Math.random() * 80),
            preprocess: parseFloat((0.8 + Math.random() * 0.4).toFixed(1)),
            postprocess: parseFloat((0.4 + Math.random() * 0.3).toFixed(1)),
            device: "Gemini Server",
          });
        } else {
          throw new Error("No predictions returned from the vision model");
        }
      } else {
        // Simulated local GPU inference
        await new Promise((resolve) => setTimeout(resolve, 600));

        const noisyPredictions: Annotation[] = activeTestImage.annotations.map((ann, index) => {
          const confidence = 0.62 + Math.random() * 0.35;
          const [ymin, xmin, ymax, xmax] = ann.box_2d;
          const pYmin = Math.max(0, Math.min(100, ymin + (Math.random() * 2 - 1)));
          const pXmin = Math.max(0, Math.min(100, xmin + (Math.random() * 2 - 1)));
          const pYmax = Math.max(0, Math.min(100, ymax + (Math.random() * 2 - 1)));
          const pXmax = Math.max(0, Math.min(100, xmax + (Math.random() * 2 - 1)));

          return {
            id: `sim_pred_${Date.now()}_${index}`,
            box_2d: [pYmin, pXmin, pYmax, pXmax],
            label: ann.label,
            confidence,
          };
        });

        setPredictions(noisyPredictions);

        setInferenceStats({
          latency: Math.round(12 + Math.random() * 8),
          preprocess: parseFloat((0.5 + Math.random() * 0.2).toFixed(1)),
          postprocess: parseFloat((0.3 + Math.random() * 0.1).toFixed(1)),
          device: trainingConfig.modelName.includes("ResNet") ? "GPU (TensorRT Cores)" : "GPU (WASM Thread)",
        });
      }
    } catch (err: any) {
      console.error(err);
      setInferenceError(err.message || "Model inference failed.");
    } finally {
      setIsInferenceRunning(false);
    }
  };

  const filteredPredictions = useMemo(() => {
    return predictions.filter((p) => (p.confidence || 0) >= confidenceThreshold);
  }, [predictions, confidenceThreshold]);

  const totalAnnotationsCount = useMemo(() => {
    return images.reduce((sum, img) => sum + img.annotations.length, 0);
  }, [images]);

  const centerColClass = useMemo(() => {
    const leftSpan = isLeftSidebarOpen ? 3 : 0;
    const rightSpan = isRightSidebarOpen ? 3 : 0;
    const centerSpan = 12 - leftSpan - rightSpan;
    if (centerSpan === 12) return "lg:col-span-12";
    if (centerSpan === 9) return "lg:col-span-9";
    return "lg:col-span-6";
  }, [isLeftSidebarOpen, isRightSidebarOpen]);

  return (
    <div className="min-h-screen bg-[#07070a] text-slate-100 flex flex-col font-sans antialiased">
      
      {/* HEADER: Ultra Sleek & Minimalist */}
      <header className="px-6 py-3.5 bg-[#0c0c0f] border-b border-zinc-900/50 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-blue-600/10 text-blue-400 rounded border border-blue-500/10">
            <Layers className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-100 tracking-tight uppercase flex items-center gap-1.5">
              Visual Dataset Lab
              <span className="text-[9px] text-zinc-500 bg-zinc-900 border border-zinc-800/60 px-1.5 py-0.5 rounded font-mono font-medium">
                v1.1
              </span>
            </h1>
            <p className="text-[10px] text-zinc-500">Computer vision labeler and neural network training simulator.</p>
          </div>
        </div>

        {/* Dataset Preset Selector Dropdown */}
        <div className="flex items-center gap-2 bg-[#050507] border border-zinc-900/60 rounded px-3 py-1.5 shadow-sm">
          <FolderOpen className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Preset:</span>
          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="bg-transparent border-none text-[10px] text-zinc-300 font-bold focus:outline-none cursor-pointer uppercase tracking-wider font-sans"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-zinc-950 text-zinc-200 text-xs">
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* THREE COLUMNS WORKSPACE (NotebookLM Style) */}
      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
        
        {/* COLUMN 1: LEFT SIDE PANEL (Sources list / Train configs) */}
        {isLeftSidebarOpen && (
          <section className="lg:col-span-3 bg-[#0a0a0d] p-5 flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-60px)] custom-scrollbar border-r border-zinc-900/40">
          
          {/* Render Sources if Prepare, Augment or Train modes active */}
          {activeTab !== "deploy" ? (
            <div className="flex flex-col gap-3.5 h-full">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Dataset Sources ({trainImages.length})</h3>
                  {simulationActive && (
                    <span className="text-[8px] font-bold font-mono px-1.5 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded animate-pulse">
                      SIMULATING {simulationCount} FRAMES
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed">
                  {activeTab === "prepare" 
                    ? "Draw target boxes directly on center viewport image." 
                    : activeTab === "augment"
                    ? "Multiply training sample density using spatial distortions."
                    : "Review training dataset composition and classes."}
                </p>

                {/* Simulation Control Badge */}
                {simulationActive ? (
                  <div className="bg-[#050507] border border-blue-500/20 px-2 py-1.5 rounded flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-blue-400 font-bold text-[8.5px] uppercase font-mono">
                      <Sparkles className="w-3 h-3 text-blue-400 animate-pulse" />
                      <span>Ultra Scale Test Active</span>
                    </div>
                    <p className="text-[8px] text-zinc-500 leading-tight">
                      Virtual index allocated for 50,000 synthetic images. Page transitions and searches compile instantly with O(1) rendering time.
                    </p>
                    <button
                      onClick={handleResetDataset}
                      className="mt-1 w-full bg-zinc-900 hover:bg-zinc-800 text-[8.5px] font-bold text-zinc-300 py-1 rounded border border-zinc-800 transition-all cursor-pointer text-center uppercase tracking-wide"
                    >
                      Reset to Sample Category
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleSimulateLargeDataset}
                    className="bg-blue-600/10 hover:bg-blue-600/20 text-[8.5px] font-bold text-blue-400 px-2.5 py-1.5 rounded border border-blue-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider w-full"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Simulate 50,000+ Items (Scale Test)</span>
                  </button>
                )}
              </div>

              {/* Compact Search & Filter Panel */}
              <div className="flex flex-col gap-1.5 bg-[#050507] p-2 rounded border border-zinc-900/60">
                <div className="relative">
                  <Search className="w-3 h-3 text-zinc-500 absolute left-2 top-2" />
                  <input
                    type="text"
                    placeholder="Search image name or label..."
                    value={sidebarSearch}
                    onChange={(e) => {
                      setSidebarSearch(e.target.value);
                      setSidebarPage(1);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded pl-7 pr-2.5 py-1 text-[9.5px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-800 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={sidebarFilter}
                    onChange={(e) => {
                      setSidebarFilter(e.target.value as any);
                      setSidebarPage(1);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-900 text-[9px] text-zinc-400 font-bold uppercase rounded px-1 py-1 focus:outline-none cursor-pointer"
                  >
                    <option value="all">All ({trainImages.length})</option>
                    <option value="labeled">Labeled ({labelledImagesCount})</option>
                    <option value="unlabeled">Unlabeled ({unlabelledImages})</option>
                  </select>

                  <div className="relative flex items-center bg-zinc-950 border border-zinc-900 rounded pr-1 text-[9px] text-zinc-400">
                    <select
                      value={sidebarFolderFilter}
                      onChange={(e) => {
                        setSidebarFolderFilter(e.target.value);
                        setSidebarPage(1);
                      }}
                      className="bg-transparent border-none text-[9px] text-zinc-400 font-bold uppercase rounded pl-1 pr-3 py-1 focus:outline-none cursor-pointer truncate flex-1 outline-none"
                    >
                      <option value="all">Folders (All)</option>
                      <option value="unassigned">Unassigned</option>
                      {trainFolders.map((folder) => (
                        <option key={folder} value={folder}>
                          {folder.replace("captured/data_capture_", "").replace("captured/", "")}
                        </option>
                      ))}
                    </select>
                    {sidebarFolderFilter !== "all" && sidebarFolderFilter !== "unassigned" && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete folder "${sidebarFolderFilter}" and ALL images inside it?`)) {
                            setImages(prev => prev.filter(img => img.folder !== sidebarFolderFilter));
                            setSidebarFolderFilter("all");
                            setSidebarPage(1);
                            setActiveImageId(null);
                          }
                        }}
                        className="text-red-400 hover:text-red-300 font-extrabold px-1 cursor-pointer"
                        title="Delete this entire folder and all its images"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-500" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const name = prompt("Create new folder (e.g. captured/batch_1):", "captured/data_capture");
                        if (name) {
                          setSidebarFolderFilter(name);
                          setCustomCaptureDirectory(name);
                          setSidebarPage(1);
                        }
                      }}
                      className="text-[8px] text-blue-400 hover:text-blue-300 font-extrabold uppercase shrink-0 px-1 cursor-pointer"
                      title="Create a new virtual folder"
                    >
                      + New
                    </button>
                  </div>
                </div>

                {/* Target Save Directory Input */}
                <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-900 rounded px-2 py-1 text-[9px]">
                  <span className="text-zinc-500 font-bold uppercase font-mono tracking-wider shrink-0">Save Path:</span>
                  <input
                    type="text"
                    value={customCaptureDirectory}
                    onChange={(e) => setCustomCaptureDirectory(e.target.value)}
                    placeholder="e.g. captured/custom_set"
                    className="bg-transparent border-none text-[9.5px] font-mono text-zinc-300 focus:outline-none flex-1 truncate"
                    title="This is your active save directory. Newly uploaded or camera captured images will be stored here."
                  />
                </div>
              </div>

              {/* Upload Input, Camera & Page info */}
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-[#050507] hover:bg-zinc-900/60 border border-zinc-900/60 hover:border-zinc-800 rounded text-[9.5px] font-bold text-zinc-300 hover:text-slate-100 cursor-pointer transition-all uppercase tracking-wider">
                    <Plus className="w-3.5 h-3.5 text-blue-500" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []) as File[];
                        files.forEach((file: File) => {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              handleUploadImage(file.name, event.target.result as string, "train");
                            }
                          };
                          reader.readAsDataURL(file);
                        });
                      }}
                    />
                  </label>

                  <button
                    onClick={() => setShowCameraModal(true)}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-[#050507] hover:bg-[#0c0c0f] border border-blue-500/10 hover:border-blue-500/20 rounded text-[9.5px] font-bold text-zinc-300 hover:text-white cursor-pointer transition-all uppercase tracking-wider"
                  >
                    <Camera className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                    <span>Camera</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[8.5px] text-zinc-500 font-mono uppercase px-0.5">
                  <span>Filtered: {filteredTrainImages.length}</span>
                  {filteredTrainImages.length > 0 && (
                    <button
                      onClick={() => {
                        if (confirm(`Remove ALL ${filteredTrainImages.length} filtered images from active selection?`)) {
                          const filteredIds = new Set(filteredTrainImages.map(img => img.id));
                          setImages(prev => prev.filter(img => !filteredIds.has(img.id)));
                          setActiveImageId(null);
                        }
                      }}
                      className="text-red-400 hover:text-red-300 cursor-pointer font-bold bg-transparent border-none uppercase tracking-tight text-[8px]"
                      title="Clear currently filtered list at once"
                    >
                      Clear Filtered
                    </button>
                  )}
                  <span>Page {sidebarPage} / {totalTrainPages}</span>
                </div>
              </div>

              {/* Train Images Tree (Paginated with Remove triggers) */}
              <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[19.5rem] pr-1 custom-scrollbar">
                {paginatedTrainImages.map((img) => (
                  <div
                    key={img.id}
                    className={`flex items-center justify-between p-2 rounded cursor-pointer transition-all group ${
                      activeImageId === img.id
                        ? "bg-blue-600/10 text-blue-200"
                        : "bg-zinc-950/30 hover:bg-zinc-900/20 text-zinc-500"
                    }`}
                    onClick={() => {
                      setActiveImageId(img.id);
                      if (activeTab !== "prepare" && activeTab !== "augment") {
                        setActiveTab("prepare");
                      }
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-12 h-9 rounded-sm overflow-hidden shrink-0 bg-[#050507] border border-zinc-900/60 flex items-center justify-center">
                        <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold text-zinc-300 truncate capitalize">{img.name}</div>
                        <div className="text-[8.5px] text-zinc-500 mt-0.5 font-semibold flex items-center gap-1.5 flex-wrap">
                          <span>{img.annotations.length} BBoxes</span>
                          {img.folder && (
                            <span 
                              className="text-[7.5px] text-blue-400 font-mono tracking-tight bg-blue-500/10 px-1 py-0.5 rounded truncate max-w-[80px]"
                              title={img.folder}
                            >
                              {img.folder.replace("captured/", "")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Remove image "${img.name}"?`)) {
                          setImages(prev => prev.filter(i => i.id !== img.id));
                          if (activeImageId === img.id) {
                            setActiveImageId(null);
                          }
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-red-400 rounded hover:bg-zinc-900 transition-all cursor-pointer shrink-0 ml-1"
                      title="Remove image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {paginatedTrainImages.length === 0 && (
                  <div className="text-center py-6 text-zinc-600 text-[10px] bg-zinc-950/20 border border-dashed border-zinc-900/60 rounded">
                    No matching items in active page range.
                  </div>
                )}
              </div>

              {/* Train Pagination Controls */}
              {totalTrainPages > 1 && (
                <div className="flex items-center justify-between bg-[#050507] p-1 rounded border border-zinc-900/60 font-mono text-[8.5px] shrink-0 mt-auto">
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => setSidebarPage(1)}
                      disabled={sidebarPage === 1}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="First Page"
                    >
                      <ChevronsLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setSidebarPage(prev => Math.max(1, prev - 1))}
                      disabled={sidebarPage === 1}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Previous Page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-zinc-500 font-bold">
                    PAGE <span className="text-zinc-300">{sidebarPage}</span> / <span className="text-zinc-300">{totalTrainPages}</span>
                  </span>

                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => setSidebarPage(prev => Math.min(totalTrainPages, prev + 1))}
                      disabled={sidebarPage === totalTrainPages}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Next Page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setSidebarPage(totalTrainPages)}
                      disabled={sidebarPage === totalTrainPages}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Last Page"
                    >
                      <ChevronsRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // deploy (Run Inference) tab active
            <div className="flex flex-col gap-3.5 h-full">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Deployment Test split ({testImages.length})</h3>
                  {simulationActive && (
                    <span className="text-[8px] font-bold font-mono px-1.5 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded animate-pulse">
                      SIMULATING
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed">Select validation frames or load custom external items to analyze accuracy.</p>
              </div>

              {/* Compact Search Pane for Test Split */}
              <div className="relative bg-[#050507] p-2 rounded border border-zinc-900/60">
                <div className="relative">
                  <Search className="w-3 h-3 text-zinc-500 absolute left-2 top-2" />
                  <input
                    type="text"
                    placeholder="Search test frames..."
                    value={testSearch}
                    onChange={(e) => {
                      setTestSearch(e.target.value);
                      setTestPage(1);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-900 rounded pl-7 pr-2.5 py-1 text-[9.5px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-800 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {/* Upload Input for Test images */}
                <label className="flex items-center justify-center gap-2 px-3 py-1.5 bg-[#050507] hover:bg-zinc-900/60 border border-zinc-900/60 hover:border-zinc-800 rounded text-[10px] font-bold text-zinc-300 hover:text-slate-100 cursor-pointer transition-all uppercase tracking-wider">
                  <Plus className="w-3.5 h-3.5 text-blue-500" />
                  <span>Upload</span>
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
                            handleUploadImage(file.name, event.target.result as string, "test");
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>

                <div className="flex items-center justify-between text-[8.5px] text-zinc-500 font-mono uppercase px-0.5">
                  <span>Filtered: {filteredTestImages.length} items</span>
                  <span>Page {testPage} of {totalTestPages}</span>
                </div>
              </div>

              {/* Test Split List (Paginated) */}
              <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[22rem] pr-1 custom-scrollbar">
                {paginatedTestImages.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => {
                      setActiveTestImageId(img.id);
                    }}
                    className={`flex items-center gap-3 p-2 rounded text-left cursor-pointer transition-all ${
                      activeTestImageId === img.id
                        ? "bg-blue-600/10 text-blue-200"
                        : "bg-zinc-950/30 hover:bg-zinc-900/20 text-zinc-500"
                    }`}
                  >
                    <div className="w-12 h-9 rounded-sm overflow-hidden shrink-0 bg-[#050507] border border-zinc-900/60 flex items-center justify-center">
                      <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-bold text-zinc-300 truncate capitalize">{img.name}</div>
                      <div className="text-[8.5px] text-zinc-500 mt-0.5 font-bold uppercase tracking-wide">
                        {img.id.startsWith("custom_") ? "Custom upload" : "Validation split"}
                      </div>
                    </div>
                  </button>
                ))}

                {paginatedTestImages.length === 0 && (
                  <div className="text-center py-6 text-zinc-600 text-[10px] bg-zinc-950/20 border border-dashed border-zinc-900/60 rounded">
                    No matching validation items found.
                  </div>
                )}
              </div>

              {/* Test Pagination Controls */}
              {totalTestPages > 1 && (
                <div className="flex items-center justify-between bg-[#050507] p-1 rounded border border-zinc-900/60 font-mono text-[8.5px] shrink-0 mt-auto">
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => setTestPage(1)}
                      disabled={testPage === 1}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="First Page"
                    >
                      <ChevronsLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setTestPage(prev => Math.max(1, prev - 1))}
                      disabled={testPage === 1}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Previous Page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-zinc-500 font-bold">
                    PAGE <span className="text-zinc-300">{testPage}</span> / <span className="text-zinc-300">{totalTestPages}</span>
                  </span>

                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => setTestPage(prev => Math.min(totalTestPages, prev + 1))}
                      disabled={testPage === totalTestPages}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Next Page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setTestPage(totalTestPages)}
                      disabled={testPage === totalTestPages}
                      className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Last Page"
                    >
                      <ChevronsRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
        )}

        {/* COLUMN 2: CENTER VIEWPORT PANEL (The Canvas Workspace) */}
        <section className={`${centerColClass} bg-[#030304] flex flex-col max-h-[calc(100vh-60px)]`}>
          
          {/* Segmented Mode Selector Nav (Ultra minimalist, no heavy borders, no stars) */}
          <div className="bg-[#08080a] py-2 px-6 flex items-center justify-between border-b border-zinc-900/30 shrink-0">
            {/* Left toggle button */}
            <button
              onClick={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
              className="flex items-center justify-center p-1.5 bg-[#050507] hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-900/50 rounded transition-all cursor-pointer"
              title={isLeftSidebarOpen ? "Collapse Left Sidebar" : "Expand Left Sidebar"}
            >
              {isLeftSidebarOpen ? <PanelLeftClose className="w-4 h-4 text-zinc-500" /> : <PanelLeftOpen className="w-4 h-4 text-blue-400" />}
            </button>

            <nav className="flex bg-[#050507] p-0.5 rounded border border-zinc-900/40">
              <button
                onClick={() => setActiveTab("prepare")}
                className={`px-3 sm:px-4 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  activeTab === "prepare"
                    ? "bg-blue-600 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Annotate
              </button>
              <button
                onClick={() => setActiveTab("augment")}
                className={`px-3 sm:px-4 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  activeTab === "augment"
                    ? "bg-blue-600 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Augment
              </button>
              <button
                onClick={() => setActiveTab("train")}
                className={`px-3 sm:px-4 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  activeTab === "train"
                    ? "bg-blue-600 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Train
              </button>
              <button
                onClick={() => setActiveTab("deploy")}
                className={`px-3 sm:px-4 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center gap-1 ${
                  activeTab === "deploy"
                    ? "bg-blue-600 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Test
                {hasTrainedModel && (
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse ml-0.5"></span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={`px-3 sm:px-4 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center gap-1.5 ${
                  activeTab === "settings"
                    ? "bg-[#2563eb] text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>
              <button
                onClick={() => setActiveTab("table" as any)}
                className={`px-3 sm:px-4 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center gap-1.5 ${
                  activeTab === ("table" as any)
                    ? "bg-[#2563eb] text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                <span>Dataset Table</span>
              </button>
            </nav>
            {/* Right toggle button */}
            <button
              onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
              className="flex items-center justify-center p-1.5 bg-[#050507] hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-900/50 rounded transition-all cursor-pointer"
              title={isRightSidebarOpen ? "Collapse Right Sidebar" : "Expand Right Sidebar"}
            >
              {isRightSidebarOpen ? <PanelRightClose className="w-4 h-4 text-zinc-500" /> : <PanelRightOpen className="w-4 h-4 text-blue-400" />}
            </button>
          </div>

          {/* Core Content Stage with Generous Negative Space */}
          <div className="flex-1 p-6 overflow-y-auto custom-scrollbar flex flex-col justify-start">
            {activeTab === ("table" as any) && (
              <DatasetTableView
                images={images}
                classes={classes}
                selectedCategoryId={selectedCategoryId}
                onUpdateImages={setImages}
                onSelectImage={(id) => {
                  setActiveImageId(id);
                  setActiveTab("prepare");
                }}
              />
            )}

            {activeTab === "prepare" && (
              <div className="w-full">
                {activeImage ? (
                  <AnnotatorCanvas
                    image={activeImage}
                    classes={classes}
                    onUpdateAnnotations={handleUpdateAnnotations}
                    onAddClass={handleAddClass}
                    onUploadImage={handleUploadImage}
                    selectedAiModel={selectedAiModel}
                    setSelectedAiModel={setSelectedAiModel}
                    categoryId={selectedCategoryId}
                    selectedBoxId={selectedBoxId}
                    setSelectedBoxId={setSelectedBoxId}
                    onNavigateImage={handleNavigateImage}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-12 text-center text-zinc-500 border border-dashed border-zinc-900/40 rounded bg-[#050507]/40 h-80">
                    <FolderOpen className="w-8 h-8 text-zinc-700 mb-2" />
                    <span className="text-xs">No active training frame selected.</span>
                  </div>
                )}
              </div>
            )}

            {activeTab === "augment" && (
              <DatasetAugmenter
                image={activeImage}
                config={trainingConfig}
                onUpdateConfig={setTrainingConfig}
              />
            )}

            {activeTab === "train" && (
              <TrainingVisualizer
                config={trainingConfig}
                onUpdateConfig={setTrainingConfig}
                datasetId={selectedCategoryId}
                classes={classes}
                imageCount={trainImages.length}
                onTrainingComplete={handleTrainingComplete}
                onResetModel={handleResetModel}
                hasTrainedModel={hasTrainedModel}
                onTransitionToInference={() => setActiveTab("deploy")}
              />
            )}

            {activeTab === "deploy" && (
              <InferenceSandbox
                selectedImage={activeTestImage}
                classes={classes}
                hasTrainedModel={hasTrainedModel}
                config={trainingConfig}
                confidenceThreshold={confidenceThreshold}
                setConfidenceThreshold={setConfidenceThreshold}
                runModelInference={runModelInference}
                isInferenceRunning={isInferenceRunning}
                filteredPredictions={filteredPredictions}
                predictions={predictions}
                inferenceError={inferenceError}
                inferenceStats={inferenceStats}
              />
            )}

            {activeTab === "settings" && (
              <SettingsPanel
                config={trainingConfig}
                onUpdateConfig={setTrainingConfig}
                selectedAiModel={selectedAiModel}
                setSelectedAiModel={setSelectedAiModel}
                confidenceThreshold={confidenceThreshold}
                setConfidenceThreshold={setConfidenceThreshold}
              />
            )}
          </div>
        </section>

        {/* COLUMN 3: RIGHT SIDE PANEL (Context reference) */}
        {isRightSidebarOpen && (
          <section className="lg:col-span-3 bg-[#0a0a0d] p-5 flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-60px)] custom-scrollbar border-l border-zinc-900/40">
          
          {/* Secondary Sub-tabs for Right Pane */}
          <div className="flex bg-[#050507] p-0.5 rounded border border-zinc-900/50 shrink-0">
            <button
              onClick={() => setRightSidebarTab("labels")}
              className={`flex-1 py-1 text-[9.5px] font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                rightSidebarTab === "labels"
                  ? "bg-zinc-900 text-slate-200 font-extrabold"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Labels
            </button>
            <button
              onClick={() => setRightSidebarTab("yolov8")}
              className={`flex-1 py-1 text-[9.5px] font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                rightSidebarTab === "yolov8"
                  ? "bg-zinc-900 text-slate-200 font-extrabold"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              YAML
            </button>
            <button
              onClick={() => setRightSidebarTab("guide")}
              className={`flex-1 py-1 text-[9.5px] font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                rightSidebarTab === "guide"
                  ? "bg-zinc-900 text-slate-200 font-extrabold"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Guide
            </button>
          </div>

          {/* Right Tab 1: Classes Manager and frame Box coordinates */}
          {rightSidebarTab === "labels" && (
            <div className="flex flex-col gap-5">
              {/* Classes manager */}
              <div className="flex flex-col gap-3 bg-[#050507] p-4 rounded border border-zinc-900/30">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-200">Dataset Target Classes</h4>
                  <p className="text-[9px] text-zinc-500 mt-0.5">Classes to segment during training run.</p>
                </div>

                {/* Add new class */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Enter class name..."
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddNewClassFromInput();
                    }}
                    className="flex-1 bg-zinc-950 border border-zinc-900/60 rounded px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <button
                    onClick={handleAddNewClassFromInput}
                    className="bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-zinc-300 hover:text-white rounded border border-zinc-900/60 text-[10px] font-bold cursor-pointer transition-colors uppercase tracking-wider"
                  >
                    Add
                  </button>
                </div>

                {/* Active class tags list */}
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1 custom-scrollbar">
                  {classes.map((cls) => {
                    const classInstances = images.reduce(
                      (sum, img) => sum + img.annotations.filter((ann) => ann.label.toLowerCase() === cls.toLowerCase()).length,
                      0
                    );

                    return (
                      <span
                        key={cls}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[9.5px] font-bold bg-[#0a0a0d] border border-zinc-900/50 text-zinc-400 capitalize group shadow-sm"
                      >
                        <span>{cls}</span>
                        <span className="opacity-50 text-[8.5px] font-mono">({classInstances})</span>
                        <button
                          onClick={() => handleDeleteClass(cls)}
                          className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity ml-1.5 cursor-pointer text-[8.5px]"
                          title={`Delete class "${cls}"`}
                        >
                          ✕
                        </button>
                      </span>
                    );
                  })}
                  {classes.length === 0 && (
                    <div className="text-[9.5px] text-zinc-600 text-center w-full py-1">No target classes defined.</div>
                  )}
                </div>
              </div>

              {/* Dataset Diagnostics & Quality check */}
              <div className="bg-[#050507] p-4 rounded border border-zinc-900/30 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-200">Dataset Diagnostics</h4>
                    <p className="text-[9px] text-zinc-500 mt-0.5">Label quality and class distribution checks.</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-zinc-950 px-2 py-1 rounded border border-zinc-900/30">
                    <span className="text-[8.5px] text-zinc-500 font-bold uppercase">Health:</span>
                    <span className={`text-[10px] font-mono font-bold ${
                      datasetHealthScoreClamped >= 80 ? "text-emerald-400" : datasetHealthScoreClamped >= 50 ? "text-amber-400" : "text-red-400"
                    }`}>
                      {datasetHealthScoreClamped}%
                    </span>
                  </div>
                </div>

                {/* Micro Metrics Grid */}
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                  <div className="bg-[#0a0a0d] border border-zinc-900/40 p-1.5 rounded">
                    <div className="text-[8.5px] text-zinc-600 uppercase font-sans">Total BBoxes</div>
                    <div className="text-xs font-bold text-slate-300 mt-0.5">{totalAnnotations}</div>
                  </div>
                  <div className="bg-[#0a0a0d] border border-zinc-900/40 p-1.5 rounded">
                    <div className="text-[8.5px] text-zinc-600 uppercase font-sans">Density</div>
                    <div className="text-xs font-bold text-slate-300 mt-0.5">{avgBoxes} <span className="text-[8px] opacity-50">box/img</span></div>
                  </div>
                  <div className="bg-[#0a0a0d] border border-zinc-900/40 p-1.5 rounded">
                    <div className="text-[8.5px] text-zinc-600 uppercase font-sans">Annotated</div>
                    <div className="text-xs font-bold text-slate-300 mt-0.5">{labelledImagesCount}/{trainImages.length}</div>
                  </div>
                </div>

                {/* Status Recommendations or Balance Indicators */}
                <div className="flex flex-col gap-1 text-[9px]">
                  {healthIssues.length > 0 ? (
                    healthIssues.map((issue, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-amber-400/90 leading-relaxed">
                        <span className="w-1 h-1 bg-amber-400 rounded-full shrink-0"></span>
                        <span>{issue}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shrink-0"></span>
                      <span>Optimal class representation & balance! Ready to Train.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Box Annotations List (Train boxes or Test predictions depending on active Tab) */}
              <div className="bg-[#050507] p-4 rounded border border-zinc-900/30 flex-1 min-h-48 flex flex-col gap-3">
                {activeTab !== "deploy" ? (
                  <>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-200 border-b border-zinc-900/30 pb-2 flex justify-between items-center">
                      <span>Ground-Truth Boxes</span>
                      <span className="text-[9px] font-mono text-zinc-500">
                        {activeImage?.annotations.length || 0} items
                      </span>
                    </div>

                    {activeImage && activeImage.annotations.length > 0 ? (
                      <div className="flex flex-col gap-1.5 max-h-[16rem] overflow-y-auto pr-1 custom-scrollbar">
                        {activeImage.annotations.map((ann) => (
                          <div
                            key={ann.id}
                            onClick={() => setSelectedBoxId(ann.id)}
                            className={`p-2 rounded-sm flex items-center justify-between text-[11px] cursor-pointer transition-all border ${
                              selectedBoxId === ann.id
                                ? "bg-blue-600/10 border-blue-500/50 ring-1 ring-blue-500/15"
                                : "bg-[#0a0a0d] border-zinc-900/30 hover:border-zinc-800/40"
                            }`}
                          >
                            <div className="flex flex-col gap-0.5">
                              <span className="capitalize font-semibold text-slate-300">{ann.label}</span>
                              <span className="font-mono text-[8.5px] text-zinc-600">
                                Box: [{ann.box_2d.map(Math.round).join(", ")}]
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = activeImage.annotations.filter((b) => b.id !== ann.id);
                                handleUpdateAnnotations(updated);
                                if (selectedBoxId === ann.id) setSelectedBoxId(null);
                              }}
                              className="text-zinc-500 hover:text-red-400 p-1 rounded hover:bg-zinc-900 transition-colors cursor-pointer"
                              title="Delete Box"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-center text-[10px] text-zinc-500 leading-relaxed py-6">
                        No active bounding boxes on this frame. Drag above to outline features.
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-200 border-b border-zinc-900/30 pb-2">
                      Inference Detections Output
                    </div>

                    {/* Latency statistics if run */}
                    {inferenceStats && (
                      <div className="grid grid-cols-2 gap-1.5 text-[9px] font-mono border-b border-zinc-900/20 pb-2">
                        <div className="bg-[#0c0c0f] p-1.5 rounded flex flex-col gap-0.5">
                          <span className="text-zinc-600">Latency (Net)</span>
                          <strong className="text-emerald-400 font-bold">{inferenceStats.latency}ms</strong>
                        </div>
                        <div className="bg-[#0c0c0f] p-1.5 rounded flex flex-col gap-0.5">
                          <span className="text-zinc-600">Hardware Accel</span>
                          <strong className="text-blue-400 truncate">{inferenceStats.device}</strong>
                        </div>
                      </div>
                    )}

                    {filteredPredictions.length > 0 ? (
                      <div className="flex flex-col gap-1.5 max-h-[16rem] overflow-y-auto pr-1 custom-scrollbar">
                        {filteredPredictions.map((pred) => (
                          <div 
                            key={pred.id} 
                            className="bg-[#0a0a0d] border border-zinc-900/30 p-2 rounded flex items-center justify-between text-[11px]"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 bg-blue-500/20 border border-blue-500 rounded-full"></span>
                              <span className="capitalize font-semibold text-slate-300">{pred.label}</span>
                            </div>
                            <div className="font-mono text-[9px] text-emerald-400 bg-emerald-950/20 px-1 py-0.5 rounded-sm">
                              {Math.round((pred.confidence || 0) * 100)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center py-6 text-center text-zinc-500 text-[10px] leading-relaxed">
                        {predictions.length > 0 ? (
                          <span>All prediction objects fell below your confidence filter ({Math.round(confidenceThreshold * 100)}%).</span>
                        ) : (
                          <span>No neural detections loaded. Select "Run Inference" on center.</span>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Right Tab 2: YOLOv8 Export configurations */}
          {rightSidebarTab === "yolov8" && (
            <div className="flex flex-col gap-4">
              <div className="text-[10px] text-zinc-500 leading-normal">
                YOLOv8 networks evaluate via standardized directory structures coupled with space-separated relative coordinates.
              </div>

              {/* Directories Layout */}
              <div className="bg-[#050507] border border-zinc-900/40 p-2.5 rounded">
                <div className="text-[9px] font-bold uppercase text-zinc-500 tracking-wider mb-1">Directory Layout</div>
                <pre className="font-mono text-[9px] text-zinc-400 leading-tight">
{`dataset/
├── data.yaml        # Config pointers
├── train/
│   ├── images/      # ${trainImages.length} training images
│   └── labels/      # .txt coordinates
└── val/
    └── images/      # test splits`}
                </pre>
              </div>

              {/* data.yaml configuration block */}
              <div className="bg-[#050507] border border-zinc-900/40 rounded overflow-hidden">
                <div className="flex items-center justify-between bg-zinc-900/40 px-2.5 py-1.5 border-b border-zinc-900/30">
                  <span className="text-[9px] font-mono text-zinc-400 font-bold">data.yaml</span>
                  <button
                    onClick={() => {
                      const yamlText = `path: ./dataset\ntrain: train/images\nval: test/images\n\nnames:\n` + classes.map((cls, idx) => `  ${idx}: ${cls}`).join("\n");
                      navigator.clipboard.writeText(yamlText);
                      setCopiedYaml(true);
                      setTimeout(() => setCopiedYaml(false), 2000);
                    }}
                    className="text-[9px] hover:text-slate-100 text-blue-400 flex items-center gap-1 font-bold cursor-pointer transition-all"
                  >
                    {copiedYaml ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-mono">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-2">
                  <pre className="font-mono text-[9px] text-zinc-300 leading-normal max-h-32 overflow-y-auto custom-scrollbar">
{`path: ./dataset
train: train/images
val: test/images

names:
` + (classes.map((cls, idx) => `  ${idx}: ${cls}`).join("\n") || "  # Add classes to compile")}
                  </pre>
                </div>
              </div>

              {/* Selected Frame coordinates output preview */}
              <div className="bg-[#050507] border border-zinc-900/40 rounded overflow-hidden">
                <div className="bg-zinc-900/40 px-2.5 py-1.5 border-b border-zinc-900/30 flex items-center justify-between">
                  <span className="text-[9px] font-mono text-zinc-400 font-bold truncate max-w-40">
                    {activeTab !== "deploy" 
                      ? (activeImage ? activeImage.name.replace(/\.[^/.]+$/, "") : "frame") 
                      : (activeTestImage ? activeTestImage.name.replace(/\.[^/.]+$/, "") : "frame")
                    }.txt
                  </span>
                  <span className="text-[8.5px] text-zinc-600 font-mono">
                    {activeTab !== "deploy" ? activeImage?.annotations.length || 0 : filteredPredictions.length} boxes
                  </span>
                </div>
                <div className="p-2 bg-[#030304]">
                  <pre className="font-mono text-[9px] text-emerald-500/80 leading-normal max-h-36 overflow-y-auto custom-scrollbar">
{(() => {
  const currentViewedImage = activeTab !== "deploy" ? activeImage : activeTestImage;
  const currentBoxes = activeTab !== "deploy" ? (activeImage?.annotations || []) : filteredPredictions;

  if (!currentViewedImage) return "# Select an image first";
  if (currentBoxes.length === 0) return "# No bounding vectors drawn.\n# Draw boxes to see coordinates.";
  
  return currentBoxes.map((ann) => {
    const classIdx = classes.findIndex(c => c.toLowerCase() === ann.label.toLowerCase());
    const [ymin, xmin, ymax, xmax] = ann.box_2d;
    
    // Normalize coordinates: Convert 0-100% bounds to YOLO 0.0-1.0 center coordinates
    const x1 = xmin / 100;
    const x2 = xmax / 100;
    const y1 = ymin / 100;
    const y2 = ymax / 100;
    
    const w = Math.max(0, x2 - x1);
    const h = Math.max(0, y2 - y1);
    const cx = x1 + w / 2;
    const cy = y1 + h / 2;
    
    return `${classIdx === -1 ? 0 : classIdx} ${cx.toFixed(5)} ${cy.toFixed(5)} ${w.toFixed(5)} ${h.toFixed(5)}`;
  }).join("\n");
})()}
                  </pre>
                </div>
              </div>

              <div className="text-[8.5px] text-zinc-600 leading-normal font-sans">
                💡 YOLO format is <code className="font-mono bg-zinc-950 px-1 rounded-sm py-0.5 text-zinc-400">class_idx center_x center_y width height</code> with parameters scaled relative to the workspace resolution.
              </div>
            </div>
          )}

          {/* Right Tab 3: Simple Workspace Tutorial Guide */}
          {rightSidebarTab === "guide" && (
            <div className="flex flex-col gap-4">
              <div className="bg-[#050507] border border-zinc-900/30 p-3 rounded flex flex-col gap-2">
                <div className="text-[10px] uppercase font-bold text-blue-400 tracking-wider">
                  Preset: {categories.find(c => c.id === selectedCategoryId)?.name}
                </div>
                <p className="leading-relaxed text-zinc-500 text-[9.5px]">
                  {categories.find(c => c.id === selectedCategoryId)?.description}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <span className="font-bold text-zinc-400 uppercase tracking-wide text-[9.5px]">Interactive Workflow:</span>

                <div className="flex gap-2.5">
                  <div className="h-5 w-5 rounded bg-blue-950 text-blue-400 font-bold font-mono text-[9px] flex items-center justify-center shrink-0">
                    1
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <strong className="text-zinc-300 text-[10px]">Dataset Prep</strong>
                    <p className="leading-relaxed text-zinc-500 text-[9.5px]">
                      Use <strong>Annotate</strong> to draw bounding boxes. Toggle <strong>Augment</strong> to multiply frames.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <div className="h-5 w-5 rounded bg-blue-950 text-blue-400 font-bold font-mono text-[9px] flex items-center justify-center shrink-0">
                    2
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <strong className="text-zinc-300 text-[10px]">Model Training</strong>
                    <p className="leading-relaxed text-zinc-500 text-[9.5px]">
                      Configure parameters and start backpropagation in <strong>Train Model</strong>. Watch logs compile in real-time.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <div className="h-5 w-5 rounded bg-blue-950 text-blue-400 font-bold font-mono text-[9px] flex items-center justify-center shrink-0">
                    3
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <strong className="text-zinc-300 text-[10px]">Testing Predictions</strong>
                    <p className="leading-relaxed text-zinc-500 text-[9.5px]">
                      Trigger detections in <strong>Test Model</strong> on unseen validation photos or custom uploads to examine precision outputs.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-900/30 pt-3 flex flex-col gap-1.5 text-[9px]">
                <span className="font-semibold text-zinc-400 uppercase tracking-wide text-[8.5px]">Metrics Decoded:</span>
                <ul className="list-disc list-inside space-y-1 text-zinc-500 pl-1">
                  <li><strong className="text-zinc-400">mAP@0.5:</strong> Mean Average Precision at 50% Intersection-over-Union.</li>
                  <li><strong className="text-zinc-400">Overfitting:</strong> When validation loss spikes while training loss decays.</li>
                </ul>
              </div>
            </div>
          )}
        </section>
        )}
      </main>

      {/* FOOTER: Minimalist */}
      <footer className="border-t border-zinc-900/40 bg-[#0c0c0f] px-6 py-2.5 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-zinc-600 font-medium">
        <div>
          Computer Vision Lab inspired by Roboflow workflows. Base64 vision operations run via Gemini.
        </div>
        <div className="flex items-center gap-3">
          <span>Simulation Engine: YOLOv8.wasm</span>
          <span className="w-1 h-1 bg-zinc-800 rounded-full"></span>
          <span>Target: Cloud Run Container Ingress</span>
        </div>
      </footer>

      {/* Camera Capture Modal */}
      {showCameraModal && (
        <CameraCapture
          categoryId={selectedCategoryId}
          defaultFolder={customCaptureDirectory}
          onFolderChange={(newFolder) => {
            setCustomCaptureDirectory(newFolder);
          }}
          onSaveCapturedImages={(newImages) => {
            setImages((prev) => [...newImages, ...prev]);
            // Automatically select the first captured image
            if (newImages.length > 0) {
              setActiveImageId(newImages[0].id);
              setActiveTab("prepare");
            }
          }}
          onClose={() => setShowCameraModal(false)}
        />
      )}

    </div>
  );
}
