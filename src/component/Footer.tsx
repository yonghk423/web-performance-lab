import React from "react";
import styled from "styled-components";
import locoIcon from "../assets/logoIcon.png";
import useColorStore from "@/store/colorStore";

function Footer() {
  return (
    <FooterContainer>
      <img
        style={{
          width: "30px",
        }}
        src={locoIcon}
        alt=""
      />
      <div>© 2024 ClariPi, Inc.</div>
      <div
        style={{
          cursor: "pointer",
        }}
      >
        Terms
      </div>
      <div
        style={{
          cursor: "pointer",
        }}
      >
        Privacy
      </div>
      <div
        style={{
          cursor: "pointer",
        }}
      >
        Security
      </div>
      <div
        style={{
          cursor: "pointer",
        }}
      >
        Status
      </div>
      <div
        style={{
          cursor: "pointer",
        }}
      >
        Docs
      </div>
      <div
        style={{
          cursor: "pointer",
        }}
      >
        Contact
      </div>
      <div>Do not share my personal information</div>
    </FooterContainer>
  );
}

export default Footer;

const FooterContainer = styled.div`
  color: #818385;
  font-size: 12px;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  gap: 12px;
  background-color: #1e2530;
  border-top: 1px solid #2c3340;

  /* background-color: ${(props) => props.theme.headerFooterBg}; */
  /* color: ${(props) => props.theme.color}; */
  padding: 1rem;
  text-align: center;
`;

const FooterBar = styled.footer`
  background-color: ${(props) => props.theme.headerFooterBg};
  color: ${(props) => props.theme.color};
  padding: 1rem;
  text-align: center;
`;
