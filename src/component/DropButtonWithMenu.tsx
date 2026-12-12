import React, { useState, MouseEvent, useEffect } from "react";
import styled from "styled-components";
import { ChevronDownIcon } from "@radix-ui/react-icons";

interface MenuOption {
  label: string;
  value: string | number;
}

interface DropButtonWithMenuProps {
  label: string;
  menuOptions: MenuOption[];
  onButtonClick: () => void;
  onSelect: (value: string | number) => void;
}

export default function DropButtonWithMenu ({
  label,
  menuOptions,
  onButtonClick,
  onSelect,
  value,
}: DropButtonWithMenuProps) {
  const [open, setOpen] = useState(false);

  const handleButtonClick = () => {
    // 버튼 전체 영역 클릭 시 동작
    onButtonClick();
  };

  const handleMenuIconClick = (e: MouseEvent) => {
    // 드롭다운 아이콘 부분 클릭 시 메뉴 열고 닫기
    e.stopPropagation(); // 부모 버튼 클릭 이벤트 막기
    setOpen(!open);
  };

  const handleOptionClick = (value: string | number) => {
    onSelect(value);
    setOpen(false);
  };

  return (
    <Container
      onClick={handleButtonClick}
      $selected={menuOptions.some((option) => option.value === value)}
    >
      {/* 왼쪽 버튼 영역 */}
      <Label>{label}</Label>
      {/* 메뉴 아이콘 (우측) */}
      <IconWrapper onClick={handleMenuIconClick}>
        <ChevronDownIcon />
      </IconWrapper>
      {/* 드롭다운 메뉴 영역 */}
      {open && (
        <MenuContainer>
          {menuOptions.map((option) => (
            <MenuItem
              $selected={option.value === value}
              key={option.value}
              onClick={(e) => {
                e.stopPropagation();
                handleOptionClick(option.value);
              }}
            >
              {option.label}
            </MenuItem>
          ))}
        </MenuContainer>
      )}
    </Container>
  );
}

const Container = styled.div<{ $selected: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 5px 6px;
  gap: 5px;
  border-radius: 2px;
  background: #2c3340;
  color: #fff;
  cursor: pointer;
  border: solid 1px #3f4859;
  z-index: 999;
  ${({ $selected }) => $selected && `border: solid 2px #0081af;`}
  ${({ $selected }) => $selected && `background-color: #3f4859;`}
`;

const Label = styled.span`
  font-size: 10px;
  &:hover {
    opacity: 0.8;
  }
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  cursor: pointer;
  &:hover {
    opacity: 0.8;
  }
`;

const MenuContainer = styled.div`
  width: 100%;
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  background-color: #2c3340;
  border: 1px solid #3f4859;
  border-radius: 2px;
`;

const MenuItem = styled.div<{ $selected: boolean }>`
  padding: 6px 10px;
  font-size: 12px;
  cursor: pointer;
  &:hover {
    background-color: #3f4859;
  }
  ${({ $selected }) => $selected && `background-color: #3f4859;`}
  ${({ $selected }) => $selected && `border: solid 2px #0081af;`}
`;
