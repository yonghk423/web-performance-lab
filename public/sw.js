const CACHE_NAME = "axios-cache-v1"; // 캐시 이름을 정의
const CACHE_URLS = []; // 필요한 경우 미리 캐싱할 URL 목록

// 설치 단계에서 캐싱할 리소스를 정의할 수 있음
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Opened cache");
      return cache.addAll(CACHE_URLS); // 필요한 경우 초기 캐시 설정
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    // clients.claim()을 호출하여 모든 클라이언트를 즉시 제어합니다
    clients.claim()
  );
  console.log("clients Claim");
});

var isNotLocalDevelopment = ["localhost"].indexOf(location.hostname) === -1;

if (isNotLocalDevelopment) {
  regex = new RegExp(`.`);
} else {
  // const regex = new RegExp(`(.+)\\/dicomWeb\\/(.+)(\\/instances\\/)((\\d|\\.)+.*)`)
  regex = new RegExp(`(.+)\\/dicomWeb\\/(.+)`);
}

// fetch 이벤트를 가로채서 요청을 캐싱하거나 캐시에서 응답
self.addEventListener("fetch", (event) => {
  console.log("matched = ", event.request.url, regex.test(event.request.url));
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // 캐시된 응답이 있으면 그 응답을 반환하고, 없으면 네트워크 요청

      if (cachedResponse) {
        // console.log('Serving from cache:', event.request.url);
        return cachedResponse;
      }

      // 네트워크 요청을 진행하고, 응답을 캐싱
      return fetch(event.request).then((networkResponse) => {
        // 응답을 유효한 상태일 때 캐싱
        if (
          !networkResponse ||
          networkResponse.status !== 200 ||
          event.request.method === "OPTION" ||
          !regex.test(event.request.url)
        ) {
          return networkResponse;
        }

        // 응답을 캐시에 저장
        const responseToCache = networkResponse.clone();
        caches
          .open(CACHE_NAME)
          .then((cache) => {
            cache.put(event.request, responseToCache);
          })
          .catch((e) => {
            console.error(e);
          });

        return networkResponse;
      });
    })
  );
});
