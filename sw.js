/**
 * @fileoverview 티바트 스테이션 PWA 서비스 워커.
 * 앱 셸 정적 자원 프리캐싱과 이미지(Cache-First) 및 앱 리소스(Network-First) 캐시 전략을 관리합니다.
 */

// 캐시 버전 식별자 및 초기 설치 시 프리캐싱할 정적 자산 목록
const CACHE_NAME = "teyvat-station-v55";
const APP_SHELL = [
  "./",
  "./index.html",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/banner-char.png",
  "./assets/banner-weapon.png",
  "./assets/banner-standard.png",
  "./assets/banner-chronicled.png"
];

// 설치 단계: 앱 셸 자산을 캐시하고 대기 없이 즉시 활성화
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

// 활성화 단계: 구버전 캐시를 모두 정리하고 열려 있는 클라이언트 제어권 확보
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// 네트워크 요청 가로채기: 캐시 정책에 따라 정적 이미지와 앱 문서를 분기 처리
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // 외부 도메인 및 로컬 API·실행 스크립트·동적 Firebase 설정 파일은 캐시하지 않고 직접 통과
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.endsWith(".ps1") || url.pathname.endsWith(".exe") || url.pathname.endsWith("/firebase-config.json")) {
    return;
  }

  // /assets/ 경로의 이미지 자산은 Cache-First 전략으로 빠른 로딩 보장
  const isAssetImage = url.pathname.includes("/assets/");
  if (isAssetImage) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // HTML·JS·CSS 등 일반 요청은 Network-First 전략 적용, 오프라인 시 캐시 또는 index.html 폴백
  event.respondWith(
    fetch(req.url, { cache: "no-cache" })
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
