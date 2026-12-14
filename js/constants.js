/**
 * @fileoverview 애플리케이션 전역 상수 정의 모듈.
 * 외부 API 엔드포인트, localStorage 키, 테마/버전 메타데이터, 기원 배너 규칙 및 HoYoverse API 호스트 정보를 포함합니다.
 */

// 캐릭터·무기·초상화 데이터 조회용 외부 API 및 에셋 기본 URL
export const YATTA_API_BASE = "https://gi.yatta.moe/api/v2/kr";
export const YATTA_ASSET_BASE = "https://gi.yatta.moe/assets/UI";
export const ENKA_ASSET_BASE = "https://enka.network/ui";
export const DEFAULT_ENKA_RELAY_URL = "https://enka-proxy.teyvat-station.workers.dev";
export const PRIMARY_API_BASE = "https://genshin-db-api.vercel.app/api/v5";
export const FALLBACK_API_BASE = "https://genshin.jmp.blue";
export const LANG = "ko";

// Yatta API 원소 영문 키 -> 한국어 원소명 매핑
export const YATTA_ELEMENTS = {
  Ice: "얼음",
  Wind: "바람",
  Electric: "번개",
  Water: "물",
  Fire: "불",
  Rock: "바위",
  Grass: "풀"
};

// Yatta API 무기군 코드 -> 한국어 무기명 매핑
export const YATTA_WEAPONS = {
  WEAPON_SWORD_ONE_HAND: "한손검",
  WEAPON_CATALYST: "법구",
  WEAPON_CLAYMORE: "양손검",
  WEAPON_BOW: "활",
  WEAPON_POLE: "장병기"
};

// Yatta API 지역/소속 코드 -> 한국어 지역명 매핑
export const YATTA_REGIONS = {
  MONDSTADT: "몬드",
  LIYUE: "리월",
  INAZUMA: "이나즈마",
  SUMERU: "수메르",
  FONTAINE: "폰타인",
  NATLAN: "나타",
  SNEZHNAYA: "스네즈나야",
  SNEZHNAYA_STAR: "스네즈나야",
  NODKRAI: "노드크라이",
  NODKRAI_ZIBAI: "노드크라이",
  FATUI: "우인단",
  RANGER: "이세계",
  OMNI_SCOURGE: "심연",
  MAINACTOR: "티바트",
  HVISION: "티바트"
};

// 브라우저 localStorage 영속화 키 목록
export const FAVORITES_KEY = "teyvat-archive-favorites";
export const WISHES_STORAGE_KEY = "teyvat-station-wishes-v1";
export const OWNED_STORAGE_KEY = "teyvat-station-owned-v1";
export const CLOUD_STORAGE_KEY = "teyvat-station-cloud-v1";
export const FIREBASE_STORAGE_KEY = "teyvat-station-firebase-v1";
export const CALC_STORAGE_KEY = "teyvat-station-calc-v1";
export const THEME_STORAGE_KEY = "teyvat-station-theme-v1";
export const NATION_STORAGE_KEY = "teyvat-station-nation-v1";
export const DAYPHASE_STORAGE_KEY = "teyvat-station-dayphase-v1";
// 화면 시간대(여명/낮/황혼/밤) 테마 옵션
export const DAY_PHASES = {
  auto: { id: "auto", label: "현재 시각 자동", icon: "🕒" },
  dawn: { id: "dawn", label: "새벽 여명", icon: "🌅" },
  day: { id: "day", label: "화창한 낮", icon: "☀" },
  sunset: { id: "sunset", label: "황혼 노을", icon: "🌇" },
  night: { id: "night", label: "별빛 밤", icon: "🌙" }
};
// 티바트 국가별 UI 테마 옵션
export const NATION_THEMES = {
  default: { id: "default", label: "티바트 기본", shortLabel: "티바트", icon: "✦" },
  mondstadt: { id: "mondstadt", label: "몬드 · 자유의 바람", shortLabel: "몬드", icon: "🍃" },
  liyue: { id: "liyue", label: "리월 · 계약의 황금", shortLabel: "리월", icon: "🪨" },
  inazuma: { id: "inazuma", label: "이나즈마 · 영원의 번개", shortLabel: "이나즈마", icon: "⚡" },
  sumeru: { id: "sumeru", label: "수메르 · 지혜의 숲", shortLabel: "수메르", icon: "🌿" },
  fontaine: { id: "fontaine", label: "폰타인 · 정의의 물", shortLabel: "폰타인", icon: "💧" },
  natlan: { id: "natlan", label: "나타 · 성화의 불", shortLabel: "나타", icon: "🔥" },
  snezhnaya: { id: "snezhnaya", label: "스네즈나야 · 서리의 극광", shortLabel: "스네즈나야", icon: "❄" },
  nodkrai: { id: "nodkrai", label: "노드크라이 · 달빛의 변경", shortLabel: "노드크라이", icon: "🌒" }
};
// 리딤 코드 및 배너 아트 캐시 키
export const REDEEM_STORAGE_KEY = "teyvat-station-redeem-v1";
export const BANNER_ART_CACHE_KEY = "teyvat-station-banner-art-v1";
// 별빛 포착(Capturing Radiance) 시스템이 도입된 v5.0 시작 시각 (KST 기준 기록 비교용)
export const CAPTURING_RADIANCE_START = "2024-08-28 00:00:00";

// 원신 주요 버전별 업데이트 시작일 (v1.0 ~ v5.8, 타임라인 버전 분류에 사용)
export const GENSHIN_VERSION_DATES = [
  { version: "1.0", start: "2020-09-28" },
  { version: "1.1", start: "2020-11-11" },
  { version: "1.2", start: "2020-12-23" },
  { version: "1.3", start: "2021-02-03" },
  { version: "1.4", start: "2021-03-17" },
  { version: "1.5", start: "2021-04-28" },
  { version: "1.6", start: "2021-06-09" },
  { version: "2.0", start: "2021-07-21" },
  { version: "2.1", start: "2021-09-01" },
  { version: "2.2", start: "2021-10-13" },
  { version: "2.3", start: "2021-11-24" },
  { version: "2.4", start: "2022-01-05" },
  { version: "2.5", start: "2022-02-16" },
  { version: "2.6", start: "2022-03-30" },
  { version: "2.7", start: "2022-05-31" },
  { version: "2.8", start: "2022-07-13" },
  { version: "3.0", start: "2022-08-24" },
  { version: "3.1", start: "2022-09-28" },
  { version: "3.2", start: "2022-11-02" },
  { version: "3.3", start: "2022-12-07" },
  { version: "3.4", start: "2023-01-18" },
  { version: "3.5", start: "2023-03-01" },
  { version: "3.6", start: "2023-04-12" },
  { version: "3.7", start: "2023-05-24" },
  { version: "3.8", start: "2023-07-05" },
  { version: "4.0", start: "2023-08-16" },
  { version: "4.1", start: "2023-09-27" },
  { version: "4.2", start: "2023-11-08" },
  { version: "4.3", start: "2023-12-20" },
  { version: "4.4", start: "2024-01-31" },
  { version: "4.5", start: "2024-03-13" },
  { version: "4.6", start: "2024-04-24" },
  { version: "4.7", start: "2024-06-05" },
  { version: "4.8", start: "2024-07-17" },
  { version: "5.0", start: "2024-08-28" },
  { version: "5.1", start: "2024-10-09" },
  { version: "5.2", start: "2024-11-20" },
  { version: "5.3", start: "2025-01-01" },
  { version: "5.4", start: "2025-02-12" },
  { version: "5.5", start: "2025-03-26" },
  { version: "5.6", start: "2025-05-07" },
  { version: "5.7", start: "2025-06-18" },
  { version: "5.8", start: "2025-07-30" }
];

// 클라우드 백업 파일명 및 기본 Firebase 연동 설정
export const CLOUD_BACKUP_FILENAME = "teyvat-station-backup.json";

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyA345FG2Kzx5Q6M62lN-4UOAafnQnJySAY",
  authDomain: "genshin-tracker-384f3.firebaseapp.com",
  projectId: "genshin-tracker-384f3",
  googleClientId: "906500222679-me0adln7org5eb18sri63b9mp7nj9b6i.apps.googleusercontent.com"
};

// 기원 이력 테이블 페이지당 행 수 및 기원 풀(301/302/200/500/100) 천장 메타데이터
export const PAGE_SIZE = 10;

export const WISH_POOLS = {
  "301": {
    label: "캐릭터 이벤트 기원",
    shortLabel: "캐릭터 이벤트",
    sub: "캐릭터 이벤트 기원",
    bannerImage: "./assets/banner-char.png",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 1
  },
  "302": {
    label: "무기 이벤트 기원",
    shortLabel: "무기 이벤트",
    sub: "신의 주조",
    bannerImage: "./assets/banner-weapon.png",
    hardPity: 80,
    softPity: 63,
    costPerPull: 160,
    order: 2
  },
  "200": {
    label: "상시 기원",
    shortLabel: "상시 기원",
    sub: "세상 여행",
    bannerImage: "./assets/banner-standard.png",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 3
  },
  "500": {
    label: "묶음 기원",
    shortLabel: "묶음 기원",
    sub: "아득한 바람의 시",
    bannerImage: "./assets/banner-chronicled.png",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 4
  },
  "100": {
    label: "초보자 기원",
    shortLabel: "초보자 기원",
    sub: "초행자의 추천",
    bannerImage: "./assets/banner-standard.png",
    hardPity: 20,
    softPity: 10,
    costPerPull: 128,
    order: 5
  }
};

// 캐릭터 이벤트 기원 픽뚫(50/50 패배) 판별용 상시 5성 캐릭터 이름 집합 (한/영)
export const STANDARD_5STAR_NAMES = new Set([
  "진", "다이루크", "모나", "각청", "치치", "타이나리", "데히야", "유메미즈키 미즈키", "미즈키",
  "jean", "diluc", "mona", "keqing", "qiqi", "tighnari", "dehya", "yumemizuki mizuki"
]);

// 허용된 HoYoverse 공식 기원 API 호스트 -> 실제 요청 Base URL 매핑
export const WISH_API_HOSTS = {
  "hk4e-api-os.hoyoverse.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "hk4e-api-os.mihoyo.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "public-operation-hk4e-sg.hoyoverse.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "hk4e-api.mihoyo.com": "https://public-operation-hk4e.mihoyo.com/",
  "public-operation-hk4e.mihoyo.com": "https://public-operation-hk4e.mihoyo.com/"
};

// 인게임 웹뷰 URL에서 추출 가능한 공식 웹뷰 호스트 집합
export const WISH_WEBVIEW_HOSTS = new Set([
  "gs.hoyoverse.com",
  "webstatic-sea.hoyoverse.com",
  "webstatic.hoyoverse.com",
  "webstatic.mihoyo.com",
  "webstatic-sea.mihoyo.com"
]);

// 공식 getGachaLog API 호출 시 전달할 허용 쿼리 파라미터 키 목록
export const WISH_API_QUERY_KEYS = [
  "authkey", "authkey_ver", "sign_type", "auth_appid", "game_biz", "region",
  "game_uid", "device_type", "plat_type", "platform", "lang", "timezone", "timestamp"
];

// 기원 조회 순서 (캐릭터 이벤트 -> 무기 -> 상시 -> 묶음 -> 초보자)
export const WISH_GACHA_TYPES = ["301", "302", "200", "500", "100"];

// 만료되지 않는 상시 리딤 코드 목록
export const PERMANENT_REDEEM_CODES = [
  { code: "GENSHINGIFT", rewards: ["원석 ×50", "영웅의 경험 ×3"], permanent: true, source: "상시" }
];
