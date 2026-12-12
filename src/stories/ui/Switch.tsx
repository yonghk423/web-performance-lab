import React from "react";
import * as RadixSwitch from "@radix-ui/react-switch";
import styled from "styled-components";

const Switch = () => (
  <Container>
    <Label htmlFor="airplane-mode">Denoised</Label>
    <SwitchRoot id="airplane-mode">
      <SwitchThumb />
    </SwitchRoot>
  </Container>
);

export default Switch;

// 스타일드 컴포넌트 정의
const Container = styled.div`
  display: flex;
  align-items: center;
`;

const Label = styled.label`
  font-size: 15px;
  line-height: 1;
  padding-right: 15px;
  color: black;
`;

const SwitchRoot = styled(RadixSwitch.Root)`
  all: unset;
  width: 42px;
  height: 25px;
  background-color: #c4c4c4;
  border-radius: 9999px;
  position: relative;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
  cursor: pointer;

  &[data-state="checked"] {
    background-color: #2c3340;
  }
`;

const SwitchThumb = styled(RadixSwitch.Thumb)`
  display: block;
  width: 21px;
  height: 21px;
  background-color: white;
  border-radius: 50%;
  transition: transform 100ms;
  transform: translateX(2px);
  will-change: transform;

  &[data-state="checked"] {
    transform: translateX(19px);
  }
`;
