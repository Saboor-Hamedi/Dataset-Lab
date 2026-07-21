import { useState, useMemo } from "react";
import { DatasetImage, DatasetSplit, Annotation } from "../types";
import { Trash2, Edit2, Search, Check, X, Filter, Folder, Move, ChevronRight, ChevronLeft, ChevronsRight, ChevronsLeft, Layers } from "lucide-react";

interface DatasetTableViewProps {
  images: DatasetImage[];
  classes: string[];
  selectedCategoryId: string;
  onUpdateImages: (updated: DatasetImage[]) => void;
  onSelectImage: (id: string) => void;
}

export function DatasetTableView({
  images,
  classes,
  selectedCategoryId,
  onUpdateImages,
  onSelectImage,
}: DatasetTableViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [splitFilter, setSplitFilter] = useState<"all" | DatasetSplit>("all");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Selected rows for bulk operations
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Inline editing state
  const [editingImageId, setEditingImageId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editFolder, setEditFolder] = useState("");

  // Bulk actions states
  const [bulkFolder, setBulkFolder] = useState("");
  const [bulkSplit, setBulkSplit] = useState<DatasetSplit>("train");
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Get list of all folders in active dataset to populate filters and dropdowns
  const availableFolders = useMemo(() => {
    const folders = new Set<string>();
    images.forEach((img) => {
      if (img.category === selectedCategoryId && img.folder) {
        folders.add(img.folder);
      }
    });
    return Array.from(folders).sort();
  }, [images, selectedCategoryId]);

  // Filter images (Memoized to prevent calculation on re-renders)
  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      // Must be in active category
      if (img.category !== selectedCategoryId) return false;

      // Filter by Split
      if (splitFilter !== "all" && img.split !== splitFilter) return false;

      // Filter by Folder
      if (folderFilter !== "all") {
        if (folderFilter === "unassigned") {
          if (img.folder) return false;
        } else if (img.folder !== folderFilter) {
          return false;
        }
      }

      // Filter by search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesName = img.name.toLowerCase().includes(query);
        const matchesFolder = img.folder?.toLowerCase().includes(query);
        const matchesClass = img.annotations.some((ann) =>
          ann.label.toLowerCase().includes(query)
        );
        return matchesName || !!matchesFolder || matchesClass;
      }

      return true;
    });
  }, [images, selectedCategoryId, splitFilter, folderFilter, searchTerm]);

  // Paginated subset
  const paginatedImages = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredImages.slice(startIndex, startIndex + pageSize);
  }, [filteredImages, currentPage, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredImages.length / pageSize));

  // Handle single updates
  const handleSaveSingleEdit = (id: string) => {
    const updated = images.map((img) => {
      if (img.id === id) {
        return {
          ...img,
          name: editName.trim() || img.name,
          folder: editFolder.trim() || undefined,
        };
      }
      return img;
    });
    onUpdateImages(updated);
    setEditingImageId(null);
  };

  const handleStartEdit = (img: DatasetImage) => {
    setEditingImageId(img.id);
    setEditName(img.name);
    setEditFolder(img.folder || "");
  };

  const handleUpdateSplit = (id: string, nextSplit: DatasetSplit) => {
    const updated = images.map((img) => {
      if (img.id === id) {
        return { ...img, split: nextSplit };
      }
      return img;
    });
    onUpdateImages(updated);
  };

  const handleDeleteRow = (id: string) => {
    const updated = images.filter((img) => img.id !== id);
    onUpdateImages(updated);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  // Bulk Operations Handlers
  const handleToggleSelectAll = () => {
    const allSelected = paginatedImages.every((img) => selectedIds.has(img.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      paginatedImages.forEach((img) => {
        if (allSelected) {
          next.delete(img.id);
        } else {
          next.add(img.id);
        }
      });
      return next;
    });
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    const updated = images.filter((img) => !selectedIds.has(img.id));
    onUpdateImages(updated);
    setSelectedIds(new Set());
  };

  const handleBulkMoveToFolder = () => {
    if (selectedIds.size === 0) return;
    const updated = images.map((img) => {
      if (selectedIds.has(img.id)) {
        return { ...img, folder: bulkFolder.trim() || undefined };
      }
      return img;
    });
    onUpdateImages(updated);
    setBulkFolder("");
    setSelectedIds(new Set());
  };

  const handleBulkAssignSplit = () => {
    if (selectedIds.size === 0) return;
    const updated = images.map((img) => {
      if (selectedIds.has(img.id)) {
        return { ...img, split: bulkSplit };
      }
      return img;
    });
    onUpdateImages(updated);
    setSelectedIds(new Set());
  };

  return (
    <div className="bg-[#050507] rounded-lg border border-zinc-900/60 p-4 flex flex-col gap-4">
      
      {/* Title Block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-900 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-500" />
            <span>Interactive Tabular Dataset Editor</span>
          </h3>
          <p className="text-[9.5px] text-zinc-500">
            Fine-grained spreadsheet-style organization of the active set ({filteredImages.length} images matching).
          </p>
        </div>
        
        {/* Quick action: Clear Selected or Clear All */}
        {images.length > 0 && (
          <button
            onClick={() => {
              if (confirm("Are you sure you want to delete ALL images from the active dataset category? This will clear all annotations.")) {
                onUpdateImages(images.filter((img) => img.category !== selectedCategoryId));
              }
            }}
            className="text-[9px] font-bold text-red-400 hover:text-red-300 bg-red-950/15 hover:bg-red-950/35 border border-red-900/30 px-2.5 py-1 rounded transition-all cursor-pointer uppercase tracking-wider text-right shrink-0"
          >
            Clear Entire Category
          </button>
        )}
      </div>

      {/* Filter and Search Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-[10px]">
        {/* Search */}
        <div className="sm:col-span-5 relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Search name, folder, annotation tags..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-zinc-950 border border-zinc-900 rounded pl-8 pr-3 py-2 text-[10.5px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-800 font-mono"
          />
        </div>

        {/* Split Filter */}
        <div className="sm:col-span-3 flex items-center gap-1.5 bg-zinc-950 px-2 py-1.5 rounded border border-zinc-900">
          <span className="text-zinc-600 uppercase font-mono text-[9px]">Split:</span>
          <select
            value={splitFilter}
            onChange={(e) => {
              setSplitFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            className="bg-transparent border-none text-zinc-300 font-bold focus:outline-none cursor-pointer flex-1"
          >
            <option value="all">ALL SPLITS</option>
            <option value="train">TRAIN ONLY</option>
            <option value="test">TEST SPLIT</option>
            <option value="valid">VALID SPLIT</option>
          </select>
        </div>

        {/* Folder Filter */}
        <div className="sm:col-span-4 flex items-center gap-1.5 bg-zinc-950 px-2 py-1.5 rounded border border-zinc-900">
          <Folder className="w-3 h-3 text-zinc-500" />
          <span className="text-zinc-600 uppercase font-mono text-[9px]">Folder:</span>
          <select
            value={folderFilter}
            onChange={(e) => {
              setFolderFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-transparent border-none text-zinc-300 font-bold focus:outline-none cursor-pointer flex-1 truncate max-w-[130px]"
          >
            <option value="all">ALL FOLDERS</option>
            <option value="unassigned">UNASSIGNED / PRESET</option>
            {availableFolders.map((f) => (
              <option key={f} value={f}>
                {f.replace("captured/data_capture_", "")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Operations Toolbar */}
      {selectedIds.size > 0 && (
        <div className="bg-blue-600/10 border border-blue-500/20 rounded p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px]">
          <div className="flex items-center gap-2 font-mono">
            <span className="font-bold text-blue-400">{selectedIds.size} rows selected</span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Bulk Assign Folder */}
            <div className="flex bg-zinc-950 border border-zinc-900 rounded overflow-hidden">
              <input
                type="text"
                placeholder="Folder name..."
                value={bulkFolder}
                onChange={(e) => setBulkFolder(e.target.value)}
                className="bg-transparent px-2 py-1 focus:outline-none text-zinc-300 text-[10px] w-28"
              />
              <button
                onClick={handleBulkMoveToFolder}
                className="bg-zinc-900 hover:bg-zinc-800 px-2 text-zinc-300 border-l border-zinc-900 flex items-center gap-1 cursor-pointer"
                title="Move Selected to Folder"
              >
                <Move className="w-3 h-3 text-blue-400" />
                <span>Move</span>
              </button>
            </div>

            {/* Bulk Assign Split */}
            <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-900 px-1.5 py-1 rounded">
              <select
                value={bulkSplit}
                onChange={(e) => setBulkSplit(e.target.value as DatasetSplit)}
                className="bg-transparent text-zinc-400 focus:outline-none cursor-pointer"
              >
                <option value="train">TRAIN</option>
                <option value="test">TEST</option>
                <option value="valid">VALID</option>
              </select>
              <button
                onClick={handleBulkAssignSplit}
                className="bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 px-2 py-0.5 rounded font-bold uppercase cursor-pointer text-[9px]"
              >
                Set Split
              </button>
            </div>

            {/* Bulk Delete */}
            <button
              onClick={handleBulkDelete}
              className="bg-red-950/20 hover:bg-red-900/30 text-red-400 border border-red-900/40 px-2.5 py-1 rounded font-bold uppercase transition-all cursor-pointer flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete ({selectedIds.size})</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Table Structure (Lightweight & responsive) */}
      <div className="overflow-x-auto rounded border border-zinc-900/40 bg-zinc-950/20">
        <table className="w-full text-left text-[10.5px] font-sans border-collapse">
          <thead>
            <tr className="bg-[#0b0b0e] text-zinc-400 border-b border-zinc-900/70 font-mono uppercase text-[9px]">
              <th className="py-2.5 px-3 w-8">
                <input
                  type="checkbox"
                  checked={paginatedImages.length > 0 && paginatedImages.every((img) => selectedIds.has(img.id))}
                  onChange={handleToggleSelectAll}
                  className="rounded bg-zinc-900 border-zinc-800"
                />
              </th>
              <th className="py-2.5 px-3 w-16">Preview</th>
              <th className="py-2.5 px-3 min-w-[120px]">File Name / Path</th>
              <th className="py-2.5 px-3 min-w-[110px]">Folder</th>
              <th className="py-2.5 px-3 w-28">Split Assignment</th>
              <th className="py-2.5 px-3 w-20 text-center">BBoxes</th>
              <th className="py-2.5 px-3 w-16 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900/40">
            {paginatedImages.map((img) => {
              const isEditing = editingImageId === img.id;
              
              return (
                <tr 
                  key={img.id}
                  className={`hover:bg-zinc-900/25 transition-colors ${
                    selectedIds.has(img.id) ? "bg-blue-600/5" : ""
                  }`}
                >
                  {/* Checkbox column */}
                  <td className="py-2 px-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(img.id)}
                      onChange={() => handleToggleRow(img.id)}
                      className="rounded bg-zinc-900 border-zinc-800"
                    />
                  </td>

                  {/* Thumbnail */}
                  <td className="py-2 px-3">
                    <div 
                      onClick={() => onSelectImage(img.id)}
                      className="w-12 h-9 rounded bg-[#050507] border border-zinc-900 overflow-hidden shrink-0 cursor-pointer hover:border-blue-500/40 transition-colors"
                      title="Load image into canvas workspace"
                    >
                      <img src={img.url} alt="Thumbnail" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  </td>

                  {/* Name Edit column */}
                  <td className="py-2 px-3">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="bg-zinc-950 border border-zinc-900 rounded px-2 py-1 text-[10px] font-mono text-zinc-300 focus:outline-none focus:border-zinc-800 w-full"
                      />
                    ) : (
                      <div className="flex flex-col gap-0.5">
                        <span 
                          onClick={() => onSelectImage(img.id)}
                          className="font-bold text-zinc-200 hover:text-blue-400 cursor-pointer truncate max-w-[200px]"
                        >
                          {img.name}
                        </span>
                        <span className="text-[8px] text-zinc-600 font-mono select-all truncate max-w-[200px]">
                          ID: {img.id}
                        </span>
                      </div>
                    )}
                  </td>

                  {/* Folder Edit column */}
                  <td className="py-2 px-3">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editFolder}
                        onChange={(e) => setEditFolder(e.target.value)}
                        className="bg-zinc-950 border border-zinc-900 rounded px-2 py-1 text-[10px] font-mono text-zinc-300 focus:outline-none focus:border-zinc-800 w-full"
                        placeholder="captured/my_run"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Folder className="w-3 h-3 text-zinc-600" />
                        <span className={`font-mono text-[9.5px] truncate max-w-[120px] ${img.folder ? "text-blue-400" : "text-zinc-600 italic"}`}>
                          {img.folder ? img.folder.replace("captured/data_capture_", "") : "unassigned"}
                        </span>
                      </div>
                    )}
                  </td>

                  {/* Split Dropdown column */}
                  <td className="py-2 px-3">
                    <select
                      value={img.split}
                      onChange={(e) => handleUpdateSplit(img.id, e.target.value as DatasetSplit)}
                      className="bg-zinc-950 border border-zinc-900 rounded text-[9.5px] text-zinc-400 font-bold uppercase px-2 py-1 focus:outline-none cursor-pointer w-full"
                    >
                      <option value="train">TRAIN</option>
                      <option value="test">TEST</option>
                      <option value="valid">VALID</option>
                    </select>
                  </td>

                  {/* Bounding box count Column */}
                  <td className="py-2 px-3 text-center font-mono text-[10.5px] font-semibold text-zinc-400">
                    <span className="bg-[#0c0c0f] border border-zinc-900 rounded px-2 py-0.5">
                      {img.annotations.length}
                    </span>
                  </td>

                  {/* Actions Column */}
                  <td className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveSingleEdit(img.id)}
                            className="p-1 text-emerald-400 hover:text-emerald-300 cursor-pointer transition-colors"
                            title="Save changes"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingImageId(null)}
                            className="p-1 text-zinc-500 hover:text-zinc-300 cursor-pointer transition-colors"
                            title="Cancel editing"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleStartEdit(img)}
                            className="p-1 text-zinc-500 hover:text-zinc-300 cursor-pointer transition-colors"
                            title="Edit file details"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteRow(img.id)}
                            className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer transition-colors"
                            title="Delete image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}

            {paginatedImages.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-zinc-600 italic">
                  No images found matching active filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-[#050507] p-1.5 rounded border border-zinc-900/60 font-mono text-[9px]">
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <span className="text-zinc-500">
            IMAGE <span className="text-zinc-300">{currentPage}</span> OF <span className="text-zinc-300">{totalPages}</span>
          </span>

          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1 text-zinc-400 disabled:opacity-30 disabled:hover:bg-transparent hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
