import processing from "@/assets/processing.png";

const NoData = ({ loading = false }) => (
  <div
    style={{
      width: "100%",
      height: "100px",
      backgroundColor: "#1e2530",
      color: "#d0d0d0",
      textAlign: "center",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    {loading ? (
      <div style={{ width: "100%" }}>
        <img
          src={processing}
          alt="In Progress"
          style={{
            width: "20px",
          }}
        />
      </div>
    ) : (
      <div>No data</div>
    )}
  </div>
);

export default NoData;
