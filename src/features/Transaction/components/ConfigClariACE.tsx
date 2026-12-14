import type { ConfigProps, SolutionConfig } from "../services/transactionConfig";
import { Switch } from "antd";
import React, { useEffect, useState } from "react";
import styled from "styled-components";

import { denoiseStrengths, formatStrength, strengthLevel } from "../services/transactionConfig";

const ConfigClariACE: React.FC<ConfigProps> = ({ setGetConfig, config }) => {
  const [applyDenoise, setApplyDenoise] = useState<boolean>(true);
  const [denoiseDefault, setDenoiseDefault] = useState<boolean>(true);
  const [denoiseLevel, setDenoiseLevel] = useState<number | undefined>(10);
  const [edgeDefault, setEdgeDefault] = useState<boolean>(true);
  const [edgeStrength, setEdgeStrength] = useState<number | undefined>(0);
  const [boostDefault, setBoostDefault] = useState<boolean>(true);
  const [boostStrength, setBoostStrength] = useState<number>();

  useEffect(() => {
    if (config) {
      setApplyDenoise(config.denoise_processing !== false);
      if (config.denoise_strength !== undefined) {
        setDenoiseDefault(false);
        setDenoiseLevel(strengthLevel(config.denoise_strength));
      }
      if (config.edge_strength !== undefined) {
        setEdgeDefault(false);
        setEdgeStrength(Number(config.edge_strength) * 10);
      }
      if (config.boost_strength !== undefined) {
        setBoostDefault(false);
        setBoostStrength(Number(config.boost_strength) * 10);
      }
    }
  }, [config]);

  useEffect(() => {
    setGetConfig(() => () => {
      const config: SolutionConfig = {};
      config.denoise_processing = applyDenoise;
      if (applyDenoise && !denoiseDefault && denoiseLevel !== undefined) {
        config.denoise_strength = denoiseStrengths[denoiseLevel];
      }
      if (!edgeDefault && edgeStrength !== undefined)
        config.edge_strength = formatStrength(edgeStrength);
      if (!boostDefault && boostStrength !== undefined)
        config.boost_strength = formatStrength(boostStrength);
      return config;
    });
  }, [
    setGetConfig,
    boostStrength,
    boostDefault,
    applyDenoise,
    denoiseDefault,
    denoiseLevel,
    edgeDefault,
    edgeStrength,
  ]);

  return (
    <ConfigContainer>
      <h2>ClariACE Config</h2>
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>Apply Denoise Processing</h3>
          <div style={{ flexGrow: "1" }}></div>
          <span>{applyDenoise ? "Yes" : "No"}</span>
          <Switch
            checked={applyDenoise}
            onChange={(checked) => setApplyDenoise(checked)}
          />
        </ConfigTitleWrapper>
      </ConfigSection>
      {applyDenoise && (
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
      )}
      <hr />
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>Boost Strength</h3>
          <div style={{ flexGrow: "1" }}></div>
          <span>{boostDefault ? "Default" : "Custom"}</span>
          <Switch
            checked={!boostDefault}
            onChange={(checked) => setBoostDefault(!checked)}
          />
        </ConfigTitleWrapper>
        {!boostDefault && (
          <>
            <label>
              value: {boostDefault ? "Default" : boostStrength ?? "Default"}
            </label>
            <input
              disabled={boostDefault}
              type="range"
              min={0}
              max={10}
              step={1}
              value={boostStrength ?? ""}
              onChange={(e) => setBoostStrength(Number(e.target.value))}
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

export default ConfigClariACE;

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
