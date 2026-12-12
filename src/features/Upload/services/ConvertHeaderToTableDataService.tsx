import React from "react";
import TagDictionaryService from "./TagDictionaryService";

const ConvertHeaderToTableData = (dicomObj) => {
  const convertTag = (xtag) => {
    const groupNum = xtag.slice(1, 5).toUpperCase();
    const elementNum = xtag.slice(5).toUpperCase();
    const tagKey = `(${groupNum},${elementNum})`;

    return tagKey;
  };

  const tableData = [];

  Object.entries(dicomObj?.data?.elements || {}).forEach(([k, v]) => {
    const convertedTag = convertTag(v.tag);
    let value = null;
    if (v.tag === "x7fe00010") {
      value = "Pixel Data...";
    } else {
      value = dicomObj.data.string(v?.tag) || dicomObj.data.uint16(v?.tag);
    }

    const obj = {
      key: v?.tag,
      label:
        convertedTag in TagDictionaryService
          ? convertedTag + " " + TagDictionaryService[convertTag(v?.tag)].name
          : convertedTag + " " + "Unknown tag",
      value,
    };
    tableData.push(obj);
  });

  return tableData;
};

export default ConvertHeaderToTableData;
