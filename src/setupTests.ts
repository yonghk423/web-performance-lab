import "@testing-library/jest-dom";

// 예시: fetch API 모킹
global.fetch = jest.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({}),
  })
);

// 예시: 타이머 모킹
jest.useFakeTimers();

// 기타 전역 설정 추가 가능
