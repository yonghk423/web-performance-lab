import React, { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "@radix-ui/react-icons";
import styled from "styled-components";
import { FileAddOutlined, UploadOutlined } from "@ant-design/icons";
import { Progress, Steps } from "antd";
import DeidentifyConfiModal from "./DeidentifyConfiModal";
import useStore from "@/store/store";
import checkComplete from "@/assets/checkComplete.png";
import processing from "@/assets/processing.png";
import slidersHorizontal from "@/assets/slidersHorizontal.png";
import headCircuit from "@/assets/headCircuit.png";
import UploadService from "../services/UploadService";

const FileUploadOption = ({
  handleInputChange,
  activeIndex,
  setActiveIndex,
  totalFiles,
  validFiles,
  invalidFiles,
  seriesList,
}) => {
  const inputRef = useRef(null);
  const folderInputRef = useRef(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const {
    isDeidentify,
    setIsDeidentify,
    deidentifyOptions,
    setDeidentifyOptions,
    isDeidentifying,
    uploadStepKey,
    setUploadStepKey,
    uploadSeriesAISolution,
    uploadProgress,
    uploadSeriesList,
    isUploading,
    setUploadSeriesList,
    setUploadSeriesAISolution,
    setUploadProgress,
    setUploadSelectedRowData,
    setUploadTotalFiles,
    setUploadValidFiles,
    setUploadInvalidFiles,
  } = useStore();

  const uploadService = new UploadService();

  const handleFolderButtonClick = (e) => {
    e.stopPropagation();
    folderInputRef.current.click();
  };

  const handleFileClick = (e) => {
    e.stopPropagation();
    if (!e.target.hasAttribute("webkitdirectory")) {
      inputRef.current.click();
    } else return;
  };

  const handleInputChangeWithReset = (e) => {
    const files = Array.from(e.target.files);
    handleInputChange({ target: { files: files } });
    e.target.value = ""; // 파일 선택 후 input 값 초기화
  };

  useEffect(() => {
    setUploadStepKey(0);
  }, []);

  useEffect(() => {
    if (seriesList.length > 0) {
      setUploadStepKey(1);
    }
    if (seriesList.length == 0) {
      setUploadStepKey(0);
    }
  }, [seriesList]);

  useEffect(() => {
    if (
      seriesList.length > 0 &&
      seriesList.length == Object.keys(uploadSeriesAISolution).length &&
      Object.values(uploadSeriesAISolution).every((item) => !!item.app_name)
    ) {
      setUploadStepKey(2);
    }
  }, [seriesList, uploadSeriesAISolution]);

  const overallProgress = Math.floor(
    uploadSeriesList.reduce(
      (a, c) => a + (uploadProgress[c.SeriesInstanceUID] || 0),
      0
    ) / uploadSeriesList.length
  );

  const handleClear = () => {
    setUploadSelectedRowData(null);
    setUploadSeriesList([]);
    setUploadSeriesAISolution({});
    setUploadProgress({});
    setUploadTotalFiles(0);
    setUploadValidFiles(0);
    setUploadInvalidFiles(0);
    setTimeout(() => {
      uploadSeriesList.forEach((series) => {
        uploadService.deleteSeriesFromDataFrame(series.SeriesInstanceUID);
      });
    }, 10);
  };

  const steps = [
    {
      key: 0,
      title: "Import DICOM files",
      content: (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: "30px" }}>
            <FileAddOutlined style={{ fontSize: "70px" }} />
            <div>
              {validFiles + invalidFiles !== totalFiles ? (
                <p style={{ fontWeight: "bold", fontSize: "20px" }}>
                  Step 1: Loading Files...
                </p>
              ) : (
                <p style={{ fontWeight: "bold", fontSize: "20px" }}>
                  Step 1: Drag{" "}
                  <ImportClick onClick={handleFileClick}>files</ImportClick> or{" "}
                  <ImportClick onClick={handleFolderButtonClick}>
                    folders
                  </ImportClick>{" "}
                  to this area
                </p>
              )}
              <Instructions>
                <ul>
                  <li>The datasets are not uploaded yet in this step.</li>
                  <li>Make sure the datasets are deidentified</li>
                </ul>
              </Instructions>
            </div>
          </div>
          {!!totalFiles && (
            <Progress
              key={totalFiles + validFiles + invalidFiles}
              style={{
                textAlign: "center",
                transition:
                  validFiles + invalidFiles == totalFiles
                    ? "opacity 2s ease-in-out"
                    : "none",
                display:
                  validFiles + invalidFiles == totalFiles ? "none" : "block",
              }}
              percent={Math.ceil(
                ((validFiles + invalidFiles) / totalFiles) * 100
              )}
              percentPosition={{ align: "center", type: "inner" }}
              size={[300, 20]}
              strokeColor="#0081af"
            />
          )}
        </>
      ),
    },
    {
      key: 1,
      title: "Select AI service",
      content: (
        <div style={{ display: "flex", alignItems: "center", gap: "30px" }}>
          <img src={headCircuit} style={{ width: "70px" }} />
          <div>
            <p style={{ fontWeight: "bold", fontSize: "20px" }}>
              Step 2: Select AI service
            </p>
            <Instructions>
              <ul>
                <li>Press "AI" button to schedule AI processing.</li>
                <li>
                  To upload without AI process, select "None" in the dialog box.
                </li>
                <li>
                  Confirm if the datasets are valid input for selected AI
                  service.
                </li>
                <li>Remove unnecessary datasets from the upload queue.</li>
              </ul>
            </Instructions>
          </div>
        </div>
      ),
    },
    {
      key: 2,
      title: "Upload",
      content: (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: "30px" }}>
            <UploadOutlined style={{ fontSize: "70px" }} />
            <div>
              {overallProgress == 100 && uploadSeriesList.length > 0 ? (
                <p style={{ fontWeight: "bold", fontSize: "20px" }}>
                  Step 3: Upload completed
                </p>
              ) : isUploading ? (
                <p style={{ fontWeight: "bold", fontSize: "20px" }}>
                  Step 3: Uploading...
                </p>
              ) : (
                <p style={{ fontWeight: "bold", fontSize: "20px" }}>
                  Step 3: Upload the datasets to the server.
                </p>
              )}
              <Instructions>
                <ul>
                  <li>
                    (Optional) Press "Deidentify" button to apply
                    deidentification to all datasets.
                  </li>
                  <li>Press "Upload" button to start the upload process.</li>
                  <li>
                    You can check the processing status from the worklist.
                  </li>
                </ul>
              </Instructions>
            </div>
          </div>
          {!!isUploading && (
            <Progress
              key={overallProgress}
              style={{
                textAlign: "center",
                transition:
                  overallProgress == 100 ? "opacity 2s ease-in-out" : "none",
                display: overallProgress == 100 ? "none" : "block",
              }}
              percent={overallProgress}
              percentPosition={{ align: "center", type: "inner" }}
              size={[300, 20]}
              strokeColor="#0081af"
            />
          )}
          {overallProgress == 100 && uploadSeriesList.length > 0 && (
            <ClearButtonContainer onClick={handleClear}>
              Clear Upload Queue
            </ClearButtonContainer>
          )}
        </>
      ),
    },
  ];

  return (
    <AccordionContainer>
      <AccordionItem>
        <AccordionHeader className={activeIndex === 0 ? "active" : ""}>
          <AccordionTitleContainer>
            <OptionsIconAccordionTitleWrapper>
              <AccordionTitle>
                Total files scanned: {totalFiles}, Valid DICOM files:{" "}
                {validFiles}
              </AccordionTitle>
            </OptionsIconAccordionTitleWrapper>
            <DeidentifyToggleContainer $checked={isDeidentify}>
              <label>
                <input
                  type="checkbox"
                  checked={isDeidentify}
                  onChange={() => setIsDeidentify(!isDeidentify)}
                  style={{ display: "none" }}
                />
                {isDeidentifying ? (
                  <img src={processing} alt="In Progress" />
                ) : (
                  <img src={checkComplete} alt="Completed" />
                )}
                Deidentify
              </label>
              <img
                src={slidersHorizontal}
                alt="sliders icon"
                onClick={() => setIsSettingsModalOpen(true)}
              />
            </DeidentifyToggleContainer>
            {isSettingsModalOpen && (
              <DeidentifyConfiModal
                isOpen={isSettingsModalOpen}
                onClose={() => setIsSettingsModalOpen(false)}
                options={deidentifyOptions}
                onChange={(newOptions) => setDeidentifyOptions(newOptions)}
              />
            )}
          </AccordionTitleContainer>
        </AccordionHeader>
        <AccordionContent className={activeIndex === 0 ? "active" : ""}>
          <OptionContainer>
            <OptionListWrapper>
              <StepsContainer>
                <Steps
                  current={uploadStepKey}
                  items={steps}
                  onChange={(value) => setUploadStepKey(value)}
                />
              </StepsContainer>
              <ContentContainer>
                {steps[uploadStepKey].content}
                <input
                  style={{ display: "none" }}
                  ref={folderInputRef}
                  onChange={handleInputChangeWithReset}
                  type="file"
                  webkitdirectory="true"
                  multiple
                />
                <input
                  style={{ display: "none" }}
                  ref={inputRef}
                  onChange={handleInputChangeWithReset}
                  type="file"
                  multiple
                />
              </ContentContainer>
            </OptionListWrapper>
          </OptionContainer>
        </AccordionContent>
      </AccordionItem>
    </AccordionContainer>
  );
};

export default FileUploadOption;

const AccordionContainer = styled.div`
  border-bottom: 4px solid #141b26;
`;

const AccordionItem = styled.div``;

const AccordionHeader = styled.div`
  width: 100%;
  background-color: #2c3340;
  border: none;
  text-align: left;
  // cursor: pointer;
  outline: none;
  display: flex;
  align-items: center;
  height: 30px;
  margin: 0;
  padding: 6px 20px;

  &.active .accordion-icon {
    transform: rotate(180deg);
  }
`;

const StyledChevronDownIcon = styled(ChevronDownIcon)`
  color: #fff;
  transition: transform 0.3s ease;
  margin-right: 10px;
`;

const AccordionContent = styled.div`
  // cursor: pointer;
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.5s ease-in-out;
  padding: 0 20px;
  margin: 0;
  background-color: #1e2530;

  &.active {
    max-height: 800px;
  }
`;

const AccordionTitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
`;

const OptionsIconAccordionTitleWrapper = styled.div`
  display: flex;
  width: 100%;
  align-items: center;
  .optionsGearIcon {
    width: 18px;
    height: 18px;
    margin: 0 20px 0 0;
    padding: 3px;
  }
`;

const AccordionTitle = styled.div`
  margin-left: 8px;
  font-family: Pretendard;
  font-size: 13px;
  font-weight: 500;
  color: #bcbecf;
  position: absolute;
  left: 35px;
  display: flex;
  justify-content: space-between;
`;

const OptionContainer = styled.div`
  padding: 10px 0px 15px;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 250px;
`;

const OptionListWrapper = styled.div`
  height: 100%;
  width: 100%;
  color: #ffff;

  border: dashed;
  border-radius: 20px;
  &:hover {
    opacity: 0.8;
  }
`;

const ImportClick = styled.span`
  cursor: pointer;
  text-decoration: underline;
  color: #0081af;
  &:hover {
    opacity: 0.8;
  }
`;

const FileUploadTitle = styled.div`
  font-size: 15px;
`;

const DeidentifyToggleContainer = styled.div<{ $checked: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  width: 130px;
  label {
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 10px;

    color: ${({ $checked }) => ($checked ? "white" : "gray")};
    &:hover {
      opacity: 0.8;
    }
  }
  img {
    filter: ${({ $checked }) => ($checked ? "grayscale(0)" : "grayscale(1)")};
    background-color: transparent;
    cursor: pointer;
    &:hover {
      opacity: 0.8;
    }
  }
`;

const Instructions = styled.div`
  text-align: left;
  font-size: 12px;
  color: #bcbecf;
  margin-top: 10px;
  li {
    list-style: initial;
    margin-left: 10px;
  }
`;

const StepsContainer = styled.div`
  width: 100%;
  padding: 10px 20px;

  .ant-steps-item-title {
    color: white !important;
  }
  .ant-steps-item-wait {
    .ant-steps-item-title {
      color: #bcbecf !important;
      &::after {
        background-color: #bcbecf !important;
      }
      &:hover {
        color: #0081af !important;
      }
    }
    .ant-steps-item-icon {
      background-color: #bcbecf !important;
    }
  }

  .ant-steps-item-process {
    .ant-steps-item-title {
      color: white !important;
      &::after {
        background-color: white !important;
      }
    }
    .ant-steps-item-icon {
      background-color: #0081af !important;
    }
  }
  .ant-steps-item-finish {
    .ant-steps-item-title {
      color: white !important;
      &::after {
        background-color: #0081af !important;
      }
      &:hover {
        color: #0081af !important;
      }
    }
    .ant-steps-item-icon {
      background-color: white !important;
    }
  }
`;

const ContentContainer = styled.div`
  margin-top: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  gap: 10px;
`;

const ClearButtonContainer = styled.button`
  display: flex;
  width: 200px;
  height: 30px;
  gap: 5px;
  border-radius: 5px;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-weight: bold;
  border: 0px;
  color: white;
  background-color: #0081af;
  cursor: pointer;
`;
