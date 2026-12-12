// import React, { useEffect } from "react";
// import jsonLogic from "json-logic-js";
import jsonLogic from "./jsonLogic.js";

// "not_in" 커스텀 연산자 추가
jsonLogic.add_operation("not_in", function (a, b) {
  console.log("not_in 연산자 확인", a, b);
  if (!b || typeof b.indexOf === "undefined") return true;
  return b.indexOf(a) === -1;
});

// "first" 커스텀 연산자 추가
jsonLogic.add_operation("first", function (object, condition) {
  console.log("first 연산자 확인", object, condition);
  if (typeof object !== "object" || object === null) return false;
  return jsonLogic.truthy(jsonLogic.apply(condition, object));
});

export const ClariValidationCheckService = (data) => {
  const commonCondition = {
    and: [
      { "==": [{ var: "Modality" }, "CT"] },
      { "==": [{ var: "SOPClassUID" }, "1.2.840.10008.5.1.4.1.1.2"] },
      { in: ["AXIAL", { var: "ImageType" }] },
      { not_in: ["Clari", { var: "SeriesDescription" }] },
    ],
  };

  const conditions = [
    { name: "ClariCT.AI", condition: commonCondition },
    { name: "ClariMetabo", condition: commonCondition },
    { name: "ClariPulmo", condition: commonCondition },
    { name: "ClariQCT", condition: commonCondition },
    { name: "ClariAdipo", condition: commonCondition },
    { name: "ClariHepato", condition: commonCondition },
    { name: "ClariSarco", condition: commonCondition },
    {
      name: "ClariSIGMAM",
      condition: {
        and: [
          { "==": [{ var: "Modality" }, "MG"] },
          { "==": [{ var: "SOPClassUID" }, "1.2.840.10008.5.1.4.1.1.2"] },
        ],
      },
    },
    {
      name: "ClariACE",
      condition: {
        first: [
          { var: "dicoms" },
          {
            and: [
              {
                and: [
                  { "==": [{ var: "Modality" }, "CT"] },
                  {
                    "==": [{ var: "SOPClassUID" }, "1.2.840.10008.5.1.4.1.1.2"],
                  },
                  { in: ["AXIAL", { var: "ImageType" }] },
                  { not_in: ["Clari", { var: "SeriesDescription" }] },
                  {
                    or: [
                      {
                        and: [
                          { var: "ContrastBolusAgent" },
                          { "!=": [{ var: "ContrastBolusAgent" }, "No"] },
                        ],
                      },
                      { var: "ContrastBolusRoute" },
                      {
                        or: [
                          { in: ["ARTERY", { var: "SeriesDescription" }] },
                          { in: ["PORTAL", { var: "SeriesDescription" }] },
                          { in: ["VENOUS", { var: "SeriesDescription" }] },
                          { in: ["DELAY", { var: "SeriesDescription" }] },
                          { in: ["POST", { var: "SeriesDescription" }] },
                          { in: ["ANGIO", { var: "SeriesDescription" }] },
                          { in: ["BR", { var: "SeriesDescription" }] },
                          { in: ["ARTERIAL", { var: "SeriesDescription" }] },
                          {
                            and: [
                              {
                                or: [
                                  { in: ["CE", { var: "SeriesDescription" }] },
                                  {
                                    in: [
                                      "CONTRAST",
                                      { var: "SeriesDescription" },
                                    ],
                                  },
                                ],
                              },
                              {
                                nor: [
                                  { in: ["NON", { var: "SeriesDescription" }] },
                                  { in: ["PRE", { var: "SeriesDescription" }] },
                                ],
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ];

  // ClariACE와 다른 조건들의 결과를 저장할 별도 객체
  const resultClariACE = {};
  const resultOthers = {};

  // 각 조건을 순회하면서 jsonLogic을 적용
  conditions.forEach(({ name, condition }) => {
    console.log("condition 확인", condition);

    if (name === "ClariACE") {
      // ClariACE 조건에 대해서만 dicoms 전체에 대해 적용
      resultClariACE[name] = jsonLogic.apply(condition, {
        dicoms: data?.dataset,
      });
    } else {
      // 그 외 조건들은 dataset 배열의 첫 번째 항목에 대해 적용
      resultOthers[name] = jsonLogic.apply(condition, data?.dataset[0]);
    }
  });

  // 두 결과를 합쳐서 반환
  const combinedResults = { ...resultOthers, ...resultClariACE };
  console.log("결과 확인 combinedResults", combinedResults);
  return combinedResults;
};
