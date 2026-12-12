import React, { useEffect, useState } from "react";
import styled from "styled-components";
import slidersHorizontal from "@/assets/slidersHorizontal.png";
import aiSolutions from "@/assets/aiSolutions.json";
import { useUserInfo } from "@/react-query-hook";
import useStore from "@/store/store";

const NewTransactionAiSolution = ({
  aiSolution,
  handleCheckboxChange,
  seriesUID,
  includeNone = false,
}) => {
  const [solutionOptions, setSolutionOptions] = useState([]);
  const { data: userInfo } = useUserInfo();
  const [solutionOpeningConfig, setSolutionOpeningConfig] = useState<
    string | null
  >(null);
  const { setConfigModal, isDemo } = useStore();

  useEffect(() => {
    if (userInfo) {
      let solutions = [];
      if (isDemo) {
        solutions = aiSolutions.filter((m) => m.id <= 6);
      } else {
        solutions = userInfo.license_app_list.map((a, i) => {
          const mocks = aiSolutions.filter((m) => m.app_name == a.app_name);
          if (mocks.length) return mocks[0];
          return {
            id: 100 + i,
            app_name: a.app_name,
            description: a.app_name,
          };
        });
      }
      solutions.sort((a, b) => a.id - b.id);
      if (includeNone) {
        solutions.unshift({
          app_name: "None",
          description: "Upload without AI processing",
        });
      }
      setSolutionOptions(solutions);
    }
  }, [userInfo]);

  const handleOpenConfig = (aiSolution: string) => {
    setSolutionOpeningConfig(aiSolution);
    setConfigModal((s) => {
      return {
        ...s,
        isOpen: true,
      };
    });
  };

  const handleCloseConfig = () => {
    setConfigModal((s) => {
      return {
        ...s,
        isOpen: false,
      };
    });
  };

  useEffect(() => {
    setConfigModal((s) => {
      return {
        ...s,
        aiSolution: solutionOpeningConfig,
        onClose: handleCloseConfig,
        seriesUID,
      };
    });
  }, [solutionOpeningConfig, seriesUID]);

  return (
    <>
      <AiOptionsWrapper>
        {solutionOptions.map((solution) => {
          return (
            <AiOption
              onClick={() => handleCheckboxChange(solution)}
              key={solution.app_name}
            >
              <input
                className="aiOptionCheckbox"
                type="checkbox"
                checked={aiSolution?.app_name === solution.app_name}
                onChange={() => handleCheckboxChange(solution)}
              />
              <div className="solutionBox">
                <div className="solutionTitle">{solution.app_name}</div>
                <div className="solutionDes">{solution.description}</div>
              </div>
              {solution.supports_config && !isDemo && (
                <ConfigButton
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenConfig(solution.app_name);
                  }}
                >
                  <img
                    style={{ width: "20px", height: "20px" }}
                    src={slidersHorizontal}
                    alt="sliders icon"
                  />
                </ConfigButton>
              )}
            </AiOption>
          );
        })}
      </AiOptionsWrapper>
    </>
  );
};

export default NewTransactionAiSolution;

const ConfigButton = styled.button`
  display: flex;
  background-color: rgba(0, 0, 0, 0);
  border: 0;
  &:hover {
    opacity: 0.4;
  }
`;

// 스타일 정의
const AiOptionsWrapper = styled.div`
  padding-bottom: 10px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-bottom: 2px solid #171d25;
  overflow: auto;
  min-height: 100px;
`;

const AiOption = styled.div`
  margin: 5px;
  padding: 10px;
  border-radius: 5px;
  background-color: #3f4859;
  color: #fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  cursor: pointer;

  &:hover {
    background-color: #4d5769;
  }

  .solutionBox {
    display: flex;
    flex-direction: column;
    justify-content: start;
    flex-grow: 1;
    width: 150px;

    .solutionTitle {
      color: #ffff;
      font-size: 14px;
    }

    .solutionDes {
      color: #acafb8;
      font-size: 10px;
    }
  }

  img {
    flex-shrink: 0;
  }

  input {
    cursor: pointer; // input 자체도 클릭 가능하도록 유지
  }
`;
