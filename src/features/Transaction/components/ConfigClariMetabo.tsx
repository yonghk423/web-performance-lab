import type { ConfigProps, SolutionConfig } from "../services/transactionConfig";
import { Switch } from "antd";
import React, { useEffect, useState } from "react";
import styled from "styled-components";

const ConfigClariMetabo: React.FC<ConfigProps> = ({ setGetConfig, config }) => {
  const [applyDenoise, setApplyDenoise] = useState<boolean>(true);
  const [isBodyTiltingCompensation, setIsBodyTiltingCompensation] =
    useState<boolean>(false);

  useEffect(() => {
    setApplyDenoise(config?.denoise_processing !== false);
    setIsBodyTiltingCompensation(config?.is_body_tilting_compensation ?? false);
  }, [config]);

  useEffect(() => {
    setGetConfig(() => () => {
      const config: SolutionConfig = {};
      config.denoise_processing = applyDenoise;
      config.is_body_tilting_compensation = isBodyTiltingCompensation;
      return config;
    });
  }, [setGetConfig, isBodyTiltingCompensation, applyDenoise]);

  return (
    <ConfigContainer>
      <h2>ClariMetabo Config</h2>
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
          <h3>Apply Body Tilting Compensation</h3>
          <div style={{ flexGrow: "1" }}></div>
          <span>{isBodyTiltingCompensation ? "Yes" : "No"}</span>
          <Switch
            checked={isBodyTiltingCompensation}
            onChange={(checked) => setIsBodyTiltingCompensation(checked)}
          />
        </ConfigTitleWrapper>
      </ConfigSection>
      <hr />
    </ConfigContainer>
  );
};

export default ConfigClariMetabo;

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
