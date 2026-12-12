import { DicomDeidentifier, DeidentifyOptions, DicomElement, DicomDictionary, DicomElementValue, VR } from "@umessen/dicom-deidentifier";
import dcmjs from 'dcmjs';

class DataElement {
  private readonly element: DicomElement;
  private readonly dictionary: DicomDictionary;
  private readonly tag: string;

  constructor(dictionary: DicomDictionary, tag: string, element: DicomElement) {
    this.dictionary = dictionary;
    this.tag = tag;
    this.element = element;
  }

  delete(): void {
    delete this.getDictionary()[this.tag];
  }

  setValue(value: DicomElementValue): void {
    this.getDictionary()[this.getTag().toString()].Value = value;
  }

  getValue(): DicomElementValue {
    return this.element.Value;
  }

  getDictionary(): DicomDictionary {
    return this.dictionary;
  }

  // ggggeeee format
  getTag(): string {
    return this.tag;
  }

  getVR(): VR {
    return this.element.vr;
  }
}

class DICOMDeidentifierService {
  private deidentifier: DicomDeidentifier;
  private options: DeidentifyOptions;

  constructor(options: DeidentifyOptions) {
    this.options = options;
    this.deidentifier = new DicomDeidentifier(this.options);
  }

  async deidentify(file: File): Promise<File> {
    const arrayBuffer = await file.arrayBuffer();

    // @umessen/dicom-deidentifier 의 write 함수를 가져와 강제로 allowInvalidVRLength 를 true 로 지정
    const dataset = dcmjs.data.DicomMessage.readFile(arrayBuffer);
    // const dataset = dcmjs.data.DicomMessage.readFile(arrayBuffer, { untilTag: "7FE00010", ignoreErrors: true, includeUntilTagValue: false });
    const dictionary = dataset.dict;

    const executionOptions = {
      referenceDate: this.deidentifier.options.getReferenceDate!(dictionary),
      referenceTime: this.deidentifier.options.getReferenceTime!(dictionary),
      ...this.deidentifier.options,
    };

    for (const [tag, element] of Object.entries(dictionary)) {
      const dataElement = new DataElement(dictionary, tag, element);
      this.deidentifier.execute(dataElement, executionOptions);
    }

    const deidentifiedBuffer = new Uint8Array(dataset.write({ allowInvalidVRLength: true }));

    const blob = new Blob([deidentifiedBuffer], { type: file.type });
    return new File([blob], file.name, { type: file.type });
  }
}

export default DICOMDeidentifierService; 