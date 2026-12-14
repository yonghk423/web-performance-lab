import type { ConfigProps, SolutionConfig } from "../services/transactionConfig";
import { Switch } from "antd";
import React, { useEffect, useState } from "react";
import styled from "styled-components";

import { denoiseStrengths, formatStrength, strengthLevel } from "../services/transactionConfig";

const ConfigClariCTAI: React.FC<ConfigProps> = ({ setGetConfig, config }) => {
  const [denoiseDefault, setDenoiseDefault] = useState<boolean>(true);
  const [denoiseLevel, setDenoiseLevel] = useState<number | undefined>(
    10
  );
  const [edgeDefault, setEdgeDefault] = useState<boolean>(true);
  const [edgeStrength, setEdgeStrength] = useState<number | undefined>(0);

  useEffect(() => {
    if (config) {
      if (config.denoise_strength !== undefined) {
        setDenoiseDefault(false);
        setDenoiseLevel(strengthLevel(config.denoise_strength));
      }
      if (config.edge_strength !== undefined) {
        setEdgeDefault(false);
        setEdgeStrength(Number(config.edge_strength) * 10);
      }
    }
  }, [config]);

  useEffect(() => {
    setGetConfig(() => () => {
      const config: SolutionConfig = {};
      if (!denoiseDefault && denoiseLevel !== undefined) {
        config.denoise_strength = denoiseStrengths[denoiseLevel];
      }
      if (!edgeDefault && edgeStrength !== undefined)
        config.edge_strength = formatStrength(edgeStrength);
      return config;
    });
  }, [setGetConfig, denoiseLevel, edgeStrength, denoiseDefault, edgeDefault]);

  return (
    <ConfigContainer>
      <h2>ClariCT.AI Config</h2>
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>Denoise Strength</h3>
          <div style={{ flexGrow: "1" }}></div>
          <span>{denoiseDefault ? "Default" : "Custom"}</span>
          <Switch
            checked={!denoiseDefault}
            onChange={(checked) => setDenoiseDefault(!checked)}
          />
        </ConfigTitleWrapper>
        {!denoiseDefault && (
          <>
            <label>
              value: {denoiseDefault ? "Default" : String(denoiseLevel)}
            </label>
            <input
              disabled={denoiseDefault}
              type="range"
              min={0}
              max={10}
              step={1}
              value={denoiseLevel}
              onChange={(e) => setDenoiseLevel(Number(e.target.value))}
            />
          </>
        )}
      </ConfigSection>
      <hr />
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>Edge Strength</h3>
          <div style={{ flexGrow: "1" }}></div>
          <span>{edgeDefault ? "Default" : "Custom"}</span>
          <Switch
            checked={!edgeDefault}
            onChange={(checked) => setEdgeDefault(!checked)}
          />
        </ConfigTitleWrapper>
        {!edgeDefault && (
          <>
            <label>
              value: {edgeDefault ? "Default" : String(edgeStrength)}
            </label>
            <input
              disabled={edgeDefault}
              type="range"
              min={0}
              max={10}
              step={1}
              value={edgeStrength}
              onChange={(e) => setEdgeStrength(Number(e.target.value))}
            />
          </>
        )}
      </ConfigSection>
    </ConfigContainer>
  );
};

export default ConfigClariCTAI;

const ConfigContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 20px;
`;

const ConfigSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const ConfigTitleWrapper = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;
