import { create } from "zustand";
import { devtools } from "zustand/middleware";
import dcmjs from "dcmjs";
import * as dfd from "danfojs/dist/danfojs-browser/src"; // danfo.js를 임포트합니다.
const { DicomMetaDictionary } = dcmjs.data;

const useUploadStore = create(devtools((set, get) => ({})));

export default useUploadStore;
