// cypress.config.ts - 수정된 버전
import { defineConfig } from "cypress";

export default defineConfig({
  // 🎯 전역 리포터 설정
  reporter: "cypress-mochawesome-reporter",
  reporterOptions: {
    reportDir: "cypress/reports",
    overwrite: false,
    html: true,
    json: true,
    charts: true,
    reportPageTitle: "의료 영상 플랫폼 E2E 테스트 리포트",
    embeddedScreenshots: true,
    inlineAssets: true,
  },

  component: {
    devServer: {
      framework: "react",
      bundler: "vite",
    },
    supportFile: "cypress/support/component.ts",
    specPattern: "src/**/*.cy.{js,jsx,ts,tsx}",
  },

  e2e: {
    baseUrl: "http://localhost:5173",
    supportFile: "cypress/support/e2e.ts",
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",

    // 🎯 e2e에도 리포터 설정 추가
    reporter: "cypress-mochawesome-reporter",
    reporterOptions: {
      reportDir: "cypress/reports",
      overwrite: false,
      html: true,
      json: true,
      charts: true,
    },

    // 타임아웃 설정
    defaultCommandTimeout: 10000,
    requestTimeout: 15000,
    responseTimeout: 15000,
    pageLoadTimeout: 30000,

    // 뷰포트 설정
    viewportWidth: 1280,
    viewportHeight: 720,

    // 스크린샷 및 비디오
    screenshotOnRunFailure: true,
    screenshotsFolder: "cypress/screenshots",
    videosFolder: "cypress/videos",
    video: false, // CI에서만 활성화

    // 테스트 실행 설정
    watchForFileChanges: false,
    chromeWebSecurity: false,
    experimentalOriginDependencies: true,

    // 세션 및 쿠키 유지 설정
    testIsolation: false,

    // 재시도 설정
    retries: {
      runMode: 2,
      openMode: 0,
    },

    // 환경 변수
    env: {
      // 기본 환경변수들 (실제 값은 cypress.env.json에서 관리)
      platformUrl: "http://localhost:5173",
      platformLandingUrl: "https://claripi.com",
      authDomain: "clariplatform-dev.us.auth0.com",

      // 테스트 사용자 계정
      userEmail: "", // 일반 사용자 계정
      userPassword: "",
      adminEmail: "", // 관리자 계정
      adminPassword: "",

      // 회원가입 테스트용
      signupName: "Test User",
      signupPhone: "010-1234-5678",
      signupCompany: "Test Company",
      signupCountry: "South Korea",
      signupPassword: "TestPassword123!",
    },

    setupNodeEvents(on, config) {
      // 🎯 플러그인 등록
      require("cypress-mochawesome-reporter/plugin")(on);

      // 테스트 결과 리포터 설정
      on("task", {
        log(message) {
          console.log(message);
          return null;
        },

        // 테스트 데이터 초기화 태스크
        clearTestData() {
          // 필요시 테스트 데이터 정리 로직 추가
          console.log("테스트 데이터 정리 완료");
          return null;
        },

        // 환경별 설정 로드
        loadEnvConfig(environment) {
          const envConfigs = {
            dev: {
              platformUrl: "http://localhost:5173",
              authDomain: "clariplatform-dev.us.auth0.com",
            },
            staging: {
              platformUrl: "https://staging.claripi.com",
              authDomain: "clariplatform-staging.us.auth0.com",
            },
            production: {
              platformUrl: "https://app.claripi.com",
              authDomain: "clariplatform.us.auth0.com",
            },
          };

          return envConfigs[environment] || envConfigs.dev;
        },
      });

      // 브라우저 설정
      on("before:browser:launch", (browser, launchOptions) => {
        if (browser.name === "chrome") {
          launchOptions.args.push("--disable-dev-shm-usage");
          launchOptions.args.push("--no-sandbox");
          launchOptions.args.push("--disable-web-security");
          launchOptions.args.push("--allow-running-insecure-content");
        }

        return launchOptions;
      });

      // 테스트 실패 시 스크린샷 자동 저장
      on("after:screenshot", (details) => {
        console.log("스크린샷 저장됨:", details.path);
      });

      return config;
    },
  },
});
