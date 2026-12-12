import { useCallback, useReducer, useMemo } from "react";

interface UploadState {
  files: {
    total: number;
    valid: number;
    invalid: number;
    processing: boolean;
  };
  series: {
    list: any[];
    selected: any | null;
    aiSolutions: Record<string, any>;
  };
  images: {
    current: any[];
    deidentified: any[];
    loading: boolean;
  };
  progress: Record<string, number>;
  warnings: Record<string, string[]>;
}

type UploadAction =
  | { type: "SET_FILES"; payload: Partial<UploadState["files"]> }
  | { type: "SET_SERIES"; payload: Partial<UploadState["series"]> }
  | { type: "SET_IMAGES"; payload: Partial<UploadState["images"]> }
  | { type: "SET_PROGRESS"; payload: Record<string, number> }
  | { type: "SET_WARNINGS"; payload: Record<string, string[]> }
  | { type: "RESET" };

const initialState: UploadState = {
  files: { total: 0, valid: 0, invalid: 0, processing: false },
  series: { list: [], selected: null, aiSolutions: {} },
  images: { current: [], deidentified: [], loading: false },
  progress: {},
  warnings: {},
};

const uploadReducer = (
  state: UploadState,
  action: UploadAction
): UploadState => {
  switch (action.type) {
    case "SET_FILES":
      return { ...state, files: { ...state.files, ...action.payload } };
    case "SET_SERIES":
      return { ...state, series: { ...state.series, ...action.payload } };
    case "SET_IMAGES":
      return { ...state, images: { ...state.images, ...action.payload } };
    case "SET_PROGRESS":
      return { ...state, progress: action.payload };
    case "SET_WARNINGS":
      return { ...state, warnings: action.payload };
    case "RESET":
      return initialState;
    default:
      return state;
  }
};

export const useUploadOptimized = () => {
  const [state, dispatch] = useReducer(uploadReducer, initialState);

  const actions = useMemo(
    () => ({
      setFiles: (payload: Partial<UploadState["files"]>) =>
        dispatch({ type: "SET_FILES", payload }),

      setSeries: (payload: Partial<UploadState["series"]>) =>
        dispatch({ type: "SET_SERIES", payload }),

      setImages: (payload: Partial<UploadState["images"]>) =>
        dispatch({ type: "SET_IMAGES", payload }),

      setProgress: (payload: Record<string, number>) =>
        dispatch({ type: "SET_PROGRESS", payload }),

      setWarnings: (payload: Record<string, string[]>) =>
        dispatch({ type: "SET_WARNINGS", payload }),

      reset: () => dispatch({ type: "RESET" }),
    }),
    []
  );

  const derived = useMemo(
    () => ({
      isComplete: Object.values(state.progress).every((p) => p === 100),
      hasErrors: Object.values(state.warnings).some((w) => w.length > 0),
      isProcessing: state.files.processing || state.images.loading,
      canUpload: state.files.valid > 0 && !state.files.processing,
    }),
    [state]
  );

  return { state, actions, derived };
};
