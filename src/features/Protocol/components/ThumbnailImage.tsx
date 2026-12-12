import React, { useState, useEffect, useRef, useContext } from "react";
import styled from "styled-components";
import { useUserInfo, useSeries, useRendered } from "@/react-query-hook";

const ThumbnailImage = ({
  studyUID,
  seriesUID,
  instanceUID,
  instance,
  dataSourceId,
}) => {
  const { data: rendered } = useRendered(
    studyUID,
    seriesUID,
    instanceUID,
    { Modality: instance.Modality },
    null,
    dataSourceId
  );

  if (!rendered) {
    return (
      <ThumbnailPlaceholder>
        <span>Loading...</span>
      </ThumbnailPlaceholder>
    );
  }

  return (
    <img
      src={rendered}
      alt="thumbnail"
      style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
    />
  );
};

export default ThumbnailImage;

const ThumbnailPlaceholder = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #1e2530;
  color: #acafb8;
  font-size: 14px;
`;
