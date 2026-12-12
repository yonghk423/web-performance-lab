import React, { useState } from "react";
import styled from "styled-components";
import useStore from "@/store/store";
import ConfigClariCTAI from "./ConfigClariCTAI";
import ConfigClariACE from "./ConfigClariACE";
import ConfigClariPulmo from "./ConfigClariPulmo";
import ConfigClariMetabo from "./ConfigClariMetabo";

type Props = {
  aiSolution: string;
  onClose: () => void;
};

const AiSolutionConfigModal: React.FC<Props> = () => {
  const {
    seriesSolutionConfigs,
    solutionConfigs,
    setSolutionConfig,
    setSeriesSolutionConfig,
    configModal,
  } = useStore();
  const { aiSolution, onClose, seriesUID } = configModal;
  const [getConfig, setGetConfig] = useState(() => () => {});

  const handleApply = () => {
    if (seriesUID) {
      setSeriesSolutionConfig(seriesUID, aiSolution, getConfig());
    } else {
      setSolutionConfig(aiSolution, getConfig());
    }
    onClose();
  };

  return (
    <Background>
      <ModalContainer>
        {aiSolution === "ClariCT.AI" && (
          <ConfigClariCTAI
            setGetConfig={setGetConfig}
            config={
              seriesUID
                ? seriesSolutionConfigs[seriesUID]?.[aiSolution]
                : solutionConfigs[aiSolution]
            }
          />
        )}
        {aiSolution === "ClariACE" && (
          <ConfigClariACE
            setGetConfig={setGetConfig}
            config={
              seriesUID
                ? seriesSolutionConfigs[seriesUID]?.[aiSolution]
                : solutionConfigs[aiSolution]
            }
          />
        )}
        {aiSolution === "ClariPulmo" && (
          <ConfigClariPulmo
            setGetConfig={setGetConfig}
            config={
              seriesUID
                ? seriesSolutionConfigs[seriesUID]?.[aiSolution]
                : solutionConfigs[aiSolution]
            }
          />
        )}
        {aiSolution === "ClariMetabo" && (
          <ConfigClariMetabo
            setGetConfig={setGetConfig}
            config={
              seriesUID
                ? seriesSolutionConfigs[seriesUID]?.[aiSolution]
                : solutionConfigs[aiSolution]
            }
          />
        )}
        <ButtonSection>
          <Button onClick={onClose} $primary={false}>
            Cancel
          </Button>
          <Button onClick={handleApply} $primary={true}>
            Apply
          </Button>
        </ButtonSection>
      </ModalContainer>
    </Background>
  );
};

export default AiSolutionConfigModal;

const Background = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  z-index: 1000;
`;

const ModalContainer = styled.div`
  width: 400px;
  background: #2c3340;
  color: white;
  margin: 100px auto;
  padding: 20px;
  border-radius: 8px;
`;

const ButtonSection = styled.div`
  padding-top: 20px;
  display: flex;
  justify-content: space-between;
`;

const Button = styled.button<{ $primary: boolean }>`
  padding: 3px 10px;
  background-color: ${({ $primary }) => ($primary ? "#007bff" : "#f0f0f0")};
  color: ${({ $primary }) => ($primary ? "#fff" : "#000")};
  border: none;
  border-radius: 5px;
`;
