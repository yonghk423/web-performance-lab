import React, { useState, useEffect } from "react";
import "./Loading.css"; // CSS 파일을 별도로 관리

const Loading = () => {
  return (
    <div className="spinner-container">
      <div className="pulse-spinner"></div>
    </div>
  );
};

// export default Loading;

const App = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 데이터를 불러오거나, 2초 후 로딩 상태를 해제하는 예시
    setTimeout(() => setIsLoading(false), 2000);
  }, []);

  return (
    <div>{isLoading ? <Loading /> : <div>데이터가 로딩 되었습니다.</div>}</div>
  );
};

export default App;
