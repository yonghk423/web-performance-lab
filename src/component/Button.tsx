import React from "react";
import "./Button.css";

export const Button = ({ label, onClick, className }) => {
  return (
    <button className={`custom-button ${className}`} onClick={onClick}>
      {label}
    </button>
  );
};
