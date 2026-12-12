import { Switch } from "antd";
import React, { useEffect, useState } from "react";
import styled from "styled-components";

const denoiseLevelTable = [
  { label: 10, strength: 1 },
  { label: 9, strength: 0.9 },
  { label: 8, strength: 0.85 },
  { label: 7, strength: 0.8 },
  { label: 6, strength: 0.75 },
  { label: 5, strength: 0.7 },
  { label: 4, strength: 0.65 },
  { label: 3, strength: 0.6 },
  { label: 2, strength: 0.55 },
  { label: 1, strength: 0.5 },
  { label: 0, strength: 0 },
];

const ConfigClariACE: React.FC = ({ setGetConfig, config }) => {
  const [applyDenoise, setApplyDenoise] = useState<boolean>(true);
  const [denoiseDefault, setDenoiseDefault] = useState<boolean>(true);
  const [denoiseLevel, setDenoiseLevel] = useState<number | undefined>(10);
  const [edgeDefault, setEdgeDefault] = useState<boolean>(true);
  const [edgeStrength, setEdgeStrength] = useState<number | undefined>(0);
  const [boostDefault, setBoostDefault] = useState<boolean>(true);
  const [boostStrength, setBoostStrength] = useState<number>(undefined);

  useEffect(() => {
    if (config) {
      if (!config.denoise_processing) {
        setApplyDenoise(false);
      } else {
        if (config.denoise_strength !== undefined) {
          setDenoiseDefault(false);
          setDenoiseLevel(
            denoiseLevelTable.find(
              (level) => level.strength == config.denoise_strength
            )?.label
          );
        }
      }
      if (config.edge_strength !== undefined) {
        setEdgeDefault(false);
        setEdgeStrength(config.edge_strength * 10);
      }
      if (config.boost_strength !== undefined) {
        setBoostDefault(false);
        setBoostStrength(config.boost_strength * 10);
      }
    }
  }, [config]);

  useEffect(() => {
    setGetConfig(() => () => {
      const config = {};
      config.denoise_processing = applyDenoise;
      if (applyDenoise) {
        if (!denoiseDefault && denoiseLevel !== undefined)
          config.denoise_strength = denoiseLevelTable.find(
            (level) => level.label == denoiseLevel
          )?.strength;
      } else {
        delete config.denoise_strength;
      }
      if (!edgeDefault && edgeStrength !== undefined)
        config.edge_strength = (Number(edgeStrength) * 0.1).toPrecision(1);
      if (!boostDefault && boostStrength !== undefined)
        config.boost_strength = (Number(boostStrength) * 0.1).toPrecision(1);
      return config;
    });
  }, [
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
              value: {boostDefault ? "Default" : String(boostStrength)}
            </label>
            <input
              disabled={boostDefault}
              type="range"
              min={0}
              max={10}
              step={1}
              value={boostStrength}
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
