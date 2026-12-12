import React from "react";

const Colors = () => {
  const primaryColors = [
    { name: "blue-100", hex: "#f7f8f9" },
    { name: "blue-200", hex: "#f0f3f7" },
    { name: "blue-300", hex: "#bcd6f4" },
    { name: "blue-400", hex: "#6ab0ff" },
    { name: "blue-500", hex: "#4b94fa" },
    { name: "blue-600", hex: "#2f72bd" },
    { name: "blue-700", hex: "#18508f" },
    { name: "blue-800", hex: "#0a335f" },
    { name: "blue-900", hex: "#071e36" },
    { name: "blue-950", hex: "#03121f" }, // 추가된 색상
  ];

  const secondaryColors = [
    { name: "Primary", hex: "#007bff" },
    { name: "Secondary", hex: "#6c757d" },
    { name: "Success", hex: "#28a745" },
    { name: "Danger", hex: "#dc3545" },
    { name: "Warning", hex: "#ffc107" },
    { name: "Info", hex: "#17a2b8" },
    { name: "Light", hex: "#f8f9fa" },
    { name: "Dark", hex: "#343a40" },
  ];

  // 색상의 밝기(농도) 계산 함수
  const getLuminance = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b;
  };

  // 밝기 기준으로 색상 정렬
  const sortedPrimaryColors = [...primaryColors].sort(
    (a, b) => getLuminance(a.hex) - getLuminance(b.hex)
  );

  const sortedSecondaryColors = [...secondaryColors].sort(
    (a, b) => getLuminance(a.hex) - getLuminance(b.hex)
  );

  const boxStyle = {
    width: "100px",
    height: "100px",
    padding: "10px",
    margin: "5px",
    flex: "1 1 calc(50% - 10px)",
    boxSizing: "border-box",
    transition: "box-shadow 0.3s",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  };

  const hoverStyle = {
    boxShadow: "0 4px 8px rgba(0, 0, 0, 0.3)",
  };

  return (
    <div>
      <h2>주요 컬러</h2>
      <h3>네이비와 파랑색 계열의 색상을 농도 순으로 정렬하여 보여줍니다.</h3>
      <div
        style={{
          width: "500px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        {sortedPrimaryColors.map((color) => {
          const luminance = getLuminance(color.hex);
          const textColor = luminance > 200 ? "#000" : "#d0d0d0"; // 밝기가 200 이상이면 검정 텍스트 사용

          return (
            <div
              key={color.name}
              style={{
                ...boxStyle,
                backgroundColor: color.hex,
                color: textColor,
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.boxShadow = hoverStyle.boxShadow)
              }
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
            >
              {color.name}: {color.hex}
            </div>
          );
        })}
      </div>

      <h2>보조 컬러</h2>
      <h3>
        배경색으로 사용하거나 성공, 경고 등 사용자에게 시각적인 피드백을 제공할
        때 사용합니다.
      </h3>
      <div
        style={{
          width: "500px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        {sortedSecondaryColors.map((color) => {
          const luminance = getLuminance(color.hex);
          const textColor = luminance > 200 ? "#000" : "#d0d0d0"; // 밝기가 200 이상이면 검정 텍스트 사용

          return (
            <div
              key={color.name}
              style={{
                ...boxStyle,
                backgroundColor: color.hex,
                color: textColor,
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.boxShadow = hoverStyle.boxShadow)
              }
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
            >
              {color.name}: {color.hex}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Colors;
