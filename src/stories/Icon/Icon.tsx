import TableAccordionIcon from "./TableAccordionIcon";

const IconWrapper = ({ children, title }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      width: "180px",
      height: "180px",
      border: "1px solid #ddd",
      borderRadius: "4px",
      margin: "10px",
    }}
  >
    {children}
    <div style={{ fontSize: "14px" }}>{title}</div>
  </div>
);

const Icon = () => {
  return (
    <div>
      <IconWrapper title="<TableAccordionbutton />">
        <TableAccordionIcon />
      </IconWrapper>
      <IconWrapper title="<OptionsIcon />"></IconWrapper>
    </div>
  );
};

export default Icon;
