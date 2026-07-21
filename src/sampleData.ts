import { DatasetCategory } from "./types";

export const SAMPLE_CATEGORIES: DatasetCategory[] = [
  {
    id: "autonomous-vehicles",
    name: "Autonomous Vehicles",
    description: "Self-driving car vision dataset including vehicles, pedestrians, and street signs.",
    defaultClasses: ["car", "truck", "pedestrian", "traffic_light", "sign"],
    sampleImages: [
      {
        name: "highway_traffic.jpg",
        url: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [48, 12, 85, 42], label: "car" },
          { box_2d: [51, 58, 92, 92], label: "car" },
          { box_2d: [35, 44, 58, 58], label: "truck" },
          { box_2d: [12, 78, 38, 85], label: "traffic_light" },
          { box_2d: [10, 15, 32, 24], label: "sign" }
        ]
      },
      {
        name: "urban_intersection.jpg",
        url: "https://images.unsplash.com/photo-1485738422979-f5c462d49f74?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [42, 32, 75, 41], label: "pedestrian" },
          { box_2d: [43, 44, 76, 52], label: "pedestrian" },
          { box_2d: [52, 62, 88, 95], label: "car" },
          { box_2d: [56, 1, 95, 38], label: "car" },
          { box_2d: [20, 85, 44, 93], label: "sign" }
        ]
      },
      {
        name: "city_crosswalk.jpg",
        url: "https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [35, 42, 82, 58], label: "pedestrian" },
          { box_2d: [40, 20, 52, 28], label: "car" },
          { box_2d: [45, 75, 72, 88], label: "car" }
        ]
      }
    ]
  },
  {
    id: "retail-fruits",
    name: "Fresh Fruits Retail",
    description: "Automated supermarket checkout and retail fruit stock management.",
    defaultClasses: ["apple", "banana", "orange", "grape"],
    sampleImages: [
      {
        name: "fruit_display.jpg",
        url: "https://images.unsplash.com/photo-1610832958506-ee5633619144?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [12, 10, 48, 52], label: "orange" },
          { box_2d: [45, 8, 85, 48], label: "orange" },
          { box_2d: [20, 55, 62, 92], label: "apple" },
          { box_2d: [55, 52, 90, 88], label: "apple" }
        ]
      },
      {
        name: "grocery_counter.jpg",
        url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [15, 18, 52, 45], label: "banana" },
          { box_2d: [55, 12, 92, 42], label: "orange" },
          { box_2d: [45, 50, 88, 88], label: "grape" }
        ]
      },
      {
        name: "apples_basket.jpg",
        url: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [10, 15, 42, 48], label: "apple" },
          { box_2d: [35, 42, 75, 82], label: "apple" },
          { box_2d: [52, 18, 88, 62], label: "apple" },
          { box_2d: [15, 52, 48, 85], label: "apple" }
        ]
      }
    ]
  },
  {
    id: "aerial-drones",
    name: "Aerial Drone Survey",
    description: "Drone-based urban mapping, infrastructure analysis, and tree tracking.",
    defaultClasses: ["building", "tree", "car", "swimming_pool"],
    sampleImages: [
      {
        name: "suburban_drone.jpg",
        url: "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [18, 12, 45, 48], label: "building" },
          { box_2d: [28, 55, 62, 85], label: "building" },
          { box_2d: [52, 28, 72, 45], label: "swimming_pool" },
          { box_2d: [68, 5, 95, 32], label: "tree" },
          { box_2d: [10, 75, 32, 95], label: "tree" },
          { box_2d: [48, 48, 55, 54], label: "car" }
        ]
      },
      {
        name: "aerial_highway.jpg",
        url: "https://images.unsplash.com/photo-1508873535684-277a3cbcc4e8?w=800&auto=format&fit=crop&q=60",
        annotations: [
          { box_2d: [12, 38, 22, 44], label: "car" },
          { box_2d: [42, 48, 52, 54], label: "car" },
          { box_2d: [68, 12, 78, 18], label: "car" },
          { box_2d: [25, 68, 58, 92], label: "building" },
          { box_2d: [5, 5, 35, 32], label: "tree" }
        ]
      }
    ]
  }
];

export const MOCK_TERMINAL_LOGS = [
  "Initializing training process on GPU context...",
  "Loading backbone model architecture: %MODEL%...",
  "Backbone pretrained weights loaded successfully.",
  "Configuring optimizer: %OPTIMIZER% with learning rate: %LR%...",
  "Registering dataset augmentation layers...",
  "Found %TRAIN_COUNT% training samples, %VAL_COUNT% validation samples.",
  "Batch Size configured to %BATCH%. Creating data loader...",
  "Starting training process for %EPOCHS% epochs. Let's build!"
];

export const MOCK_CONFUSION_MATRICES: Record<string, { [actual: string]: { [predicted: string]: number } }> = {
  "autonomous-vehicles": {
    "car": { "car": 88, "truck": 6, "pedestrian": 2, "traffic_light": 0, "sign": 1, "background": 3 },
    "truck": { "car": 12, "truck": 80, "pedestrian": 0, "traffic_light": 0, "sign": 0, "background": 8 },
    "pedestrian": { "car": 3, "truck": 1, "pedestrian": 91, "traffic_light": 0, "sign": 2, "background": 3 },
    "traffic_light": { "car": 0, "truck": 0, "pedestrian": 1, "traffic_light": 94, "sign": 3, "background": 2 },
    "sign": { "car": 1, "truck": 0, "pedestrian": 2, "traffic_light": 4, "sign": 89, "background": 4 }
  },
  "retail-fruits": {
    "apple": { "apple": 92, "banana": 2, "orange": 4, "grape": 0, "background": 2 },
    "banana": { "apple": 3, "banana": 94, "orange": 1, "grape": 0, "background": 2 },
    "orange": { "apple": 6, "banana": 1, "orange": 90, "grape": 0, "background": 3 },
    "grape": { "apple": 0, "banana": 1, "orange": 0, "grape": 96, "background": 3 }
  },
  "aerial-drones": {
    "building": { "building": 87, "tree": 5, "car": 1, "swimming_pool": 0, "background": 7 },
    "tree": { "building": 4, "tree": 91, "car": 0, "swimming_pool": 0, "background": 5 },
    "car": { "building": 2, "tree": 1, "car": 85, "swimming_pool": 1, "background": 11 },
    "swimming_pool": { "building": 1, "tree": 2, "car": 1, "swimming_pool": 93, "background": 3 }
  }
};
