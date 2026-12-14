import type { ConfigProps, SolutionConfig, Threshold } from "../services/transactionConfig";
import { ColorPicker, Switch } from "antd";
import React, { useEffect, useState } from "react";
import styled from "styled-components";

type ClariPulmoConfig = Omit<Threshold, "min" | "max"> & {
  min: string | number;
  max: string | number;
};

function numericThreshold(value: ClariPulmoConfig): Threshold {
  return { ...value, min: Number(value.min), max: Number(value.max) };
}

const laaDefaultValue: ClariPulmoConfig = {
  max: "-950",
  min: "-1024",
  name: "LAA",
  color: [255, 165, 0],
};
const haa1DefaultValue: ClariPulmoConfig = {
  max: "-300",
  min: "-642",
  name: "HAA1",
  color: [255, 255, 0],
};
const haa2DefaultValue: ClariPulmoConfig = {
  max: "193",
  min: "-300",
  name: "HAA2",
  color: [255, 0, 0],
};

const ConfigClariPulmo: React.FC<ConfigProps> = ({ setGetConfig, config }) => {
  const [applyDenoise, setApplyDenoise] = useState<boolean>(true);
  const [useDefault, setUseDefault] = useState<boolean>(true);
  const [laa, setLaa] = useState<ClariPulmoConfig>(laaDefaultValue);
  const [haa1, setHaa1] = useState<ClariPulmoConfig>(haa1DefaultValue);
  const [haa2, setHaa2] = useState<ClariPulmoConfig>(haa2DefaultValue);

  useEffect(() => {
    if (config?.denoise_processing === false) {
      setApplyDenoise(false);
    }
    if (config?.laa && config.haa_1 && config.haa_2) {
      setUseDefault(false);
      setLaa(config.laa);
      setHaa1(config.haa_1);
      setHaa2(config.haa_2);
    }
  }, [config]);

  useEffect(() => {
    setGetConfig(() => () => {
      const config: SolutionConfig = {};
      config.denoise_processing = applyDenoise;
      if (!useDefault) {
        config.laa = numericThreshold(laa);
        config.haa_1 = numericThreshold(haa1);
        config.haa_2 = numericThreshold(haa2);
      }
      return config;
    });
  }, [setGetConfig, laa, haa1, haa2, useDefault, applyDenoise]);

  return (
    <ConfigContainer>
      <h2>ClariPulmo Config</h2>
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
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>Use Default Threshold</h3>
          <div style={{ flexGrow: "1" }}></div>
          <span>{useDefault ? "Default" : "Custom"}</span>
          <Switch
            checked={useDefault}
            onChange={(checked) => setUseDefault(checked)}
          />
        </ConfigTitleWrapper>
      </ConfigSection>
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>LAA</h3>
          <div style={{ flexGrow: "1" }}></div>
        </ConfigTitleWrapper>
        <ThresholdValue>
          <label>min:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={laa.min}
            onChange={(e) => setLaa({ ...laa, min: e.target.value })}
          />
          <div style={{ flexGrow: "1" }}></div>
          <label>max:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={laa.max}
            onChange={(e) => setLaa({ ...laa, max: e.target.value })}
          />
        </ThresholdValue>
        <ThresholdValue>
          <label>label:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={laa.name}
            onChange={(e) => setLaa({ ...laa, name: e.target.value })}
          />
          <div style={{ flexGrow: "1" }}></div>
          <label>color:</label>
          <div style={{ width: "100px" }}></div>
          <ColorPicker
            disabled={useDefault}
            format="rgb"
            value={`rgb(${laa.color[0]}, ${laa.color[1]}, ${laa.color[2]})`}
            onChange={(color) =>
              setLaa({
                ...laa,
                color: [color.toRgb().r, color.toRgb().g, color.toRgb().b],
              })
            }
          />
        </ThresholdValue>
      </ConfigSection>
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>HAA1</h3>
          <div style={{ flexGrow: "1" }}></div>
        </ConfigTitleWrapper>
        <ThresholdValue>
          <label>min:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={haa1.min}
            onChange={(e) => setHaa1({ ...haa1, min: e.target.value })}
          />
          <div style={{ flexGrow: "1" }}></div>
          <label>max:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={haa1.max}
            onChange={(e) => setHaa1({ ...haa1, max: e.target.value })}
          />
        </ThresholdValue>
        <ThresholdValue>
          <label>label:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={haa1.name}
            onChange={(e) => setHaa1({ ...haa1, name: e.target.value })}
          />
          <div style={{ flexGrow: "1" }}></div>
          <label>color:</label>
          <div style={{ width: "100px" }}></div>
          <ColorPicker
            disabled={useDefault}
            format="rgb"
            value={`rgb(${haa1.color[0]}, ${haa1.color[1]}, ${haa1.color[2]})`}
            onChange={(color) =>
              setHaa1({
                ...haa1,
                color: [color.toRgb().r, color.toRgb().g, color.toRgb().b],
              })
            }
          />
        </ThresholdValue>
      </ConfigSection>
      <ConfigSection>
        <ConfigTitleWrapper>
          <h3>HAA2</h3>
          <div style={{ flexGrow: "1" }}></div>
        </ConfigTitleWrapper>
        <ThresholdValue>
          <label>min:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={haa2.min}
            onChange={(e) => setHaa2({ ...haa2, min: e.target.value })}
          />
          <div style={{ flexGrow: "1" }}></div>
          <label>max:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={haa2.max}
            onChange={(e) => setHaa2({ ...haa2, max: e.target.value })}
          />
        </ThresholdValue>
        <ThresholdValue>
          <label>label:</label>
          <div style={{ flexGrow: "1" }}></div>
          <input
            disabled={useDefault}
            type="text"
            value={haa2.name}
            onChange={(e) => setHaa2({ ...haa2, name: e.target.value })}
          />
          <div style={{ flexGrow: "1" }}></div>
          <label>color:</label>
          <div style={{ width: "100px" }}></div>
          <ColorPicker
            disabled={useDefault}
            format="rgb"
            value={`rgb(${haa2.color[0]}, ${haa2.color[1]}, ${haa2.color[2]})`}
            onChange={(color) =>
              setHaa2({
                ...haa2,
                color: [color.toRgb().r, color.toRgb().g, color.toRgb().b],
              })
            }
          />
        </ThresholdValue>
      </ConfigSection>
      <hr />
    </ConfigContainer>
  );
};

export default ConfigClariPulmo;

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

const ThresholdValue = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  input {
    width: 100px;
    text-align: right;
    // border: 1px solid #ccc;
    border-radius: 4px;
    // padding: 4px;
    margin-left: 10px;
  }
`;
