import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { AuthProvider } from "react-oidc-context";

const oidcConfig = {
  //  auth0
  authority: import.meta.env.VITE_OIDC_AUTHORITY,
  client_id: import.meta.env.VITE_OIDC_CLIENT_ID,
  //  keycloak
  // authority: "https://192.168.8.154:30141/realms/clariplatform",
  // client_id: "clariplatform",
  redirect_uri: import.meta.env.VITE_OIDC_REDIRECT_URI,
  post_logout_redirect_uri: import.meta.env.VITE_OIDC_REDIRECT_URI,
  extraQueryParams: {
    audience: "clariplatform-webportal",
  },
  scope: "openid profile",
  onSigninCallback: () => {
    // 로그인 콜백 처리 후 리다이렉트 처리
    window.history.replaceState({}, document.title, window.location.pathname);
  },
};

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      if (registrations.length > 0) {
        registrations.forEach((registration) => {
          registration
            .unregister()
            .then(() => {
              console.log("서비스 워커가 해제되었습니다.", registration);
            })
            .catch((error) => {
              console.log("서비스 워커 해제 실패:", error);
            });
        });
      } else {
        console.log("등록된 서비스 워커가 없습니다.");
      }
    })
    .catch((error) => {
      console.log("서비스 워커 등록 조회 실패:", error);
    });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider {...oidcConfig}>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
