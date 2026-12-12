import React from "react";
import styled from "styled-components";

const Select = ({
  title = undefined,
  value,
  options = [],
  handleSelect = () => null,
  style = {},
}) => {
  const handleSelectLocally = (e) => {
    const selectedIndex = e.target.options.selectedIndex;
    const key = e.target.options[selectedIndex].getAttribute("data-key");
    const option = options.find((e) => e.key == key);
    handleSelect(option?.value || "", option || null, e);
  };

  return (
    <SelectWrapper onChange={handleSelectLocally} style={style} value={value}>
      {title != undefined && (
        <option value="" data-key="">
          {title}
        </option>
      )}
      {options.map((option) => (
        <SelectOptionList
          key={option.key}
          data-key={option.key}
          value={option.key}
        >
          {option.label}
        </SelectOptionList>
      ))}
    </SelectWrapper>
  );
};

export default Select;

// Styled-components
const SelectContainer = styled.div``;

const SelectWrapper = styled.select`
  width: 150px;
  height: 26px;
  border-radius: 0; /* border-radius 제거 */
  border: none;
  background-color: #141b26;
  color: #acafb8;
`;

const SelectOptionList = styled.option``;
