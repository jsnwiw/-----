# 티바트 스테이션 (Teyvat Station) — 원신 기원 트래커 & 캐릭터 도감

누구나 설치 없이 웹 브라우저에서 바로 사용하거나, Windows 전용 실행 파일로 간편하게 사용할 수 있는 원신 기원(뽑기) 통계 · 캐릭터 도감 · 빌드 카드 웹 앱입니다.

## 바로 사용하기

- **웹 앱 바로 열기 (PC · iPhone · Android 공용)**: https://jsnwiw.github.io/genshin_tracker/
- **Windows PC 단독 앱 다운로드**: [`티바트 스테이션.exe` 내려받기](https://github.com/jsnwiw/genshin_tracker/raw/main/%ED%8B%B0%EB%B0%94%ED%8A%B8%20%EC%8A%A4%ED%85%8C%EC%9D%B4%EC%85%98.exe) *(원클릭 기원 URL 자동 추출 및 Enka UID 조회 내장)*
- **저장소 직접 실행 (개발/로컬 서버)**: `실행하기.bat` 더블클릭 또는 `python -m http.server 8000`

## 주요 기능

- **모든 기기 기원 기록 가져오기 & 영구 보관**
  - **Windows PC**: 웹 모달의 1줄 PowerShell 명령 또는 `.exe` 원클릭 자동 추출로 공식 서버의 **최근 1년(5대 기원 전체)** 기록 수집
  - **과거 백업 병합**: **Excel(`.xlsx` · Starward · Genshin Wish Export · Snap Hutao)**, **UIGF v2/v3/v4 JSON**, **Paimon.moe JSON**, **CSV/TSV** 다중 선택 병합 및 중복 제거
  - **천장 · 별빛 포착 분석**: 301/400 통합, 302 무기, 200 상시, 500 묶음 기원 천장, v5.0 별빛 포착 카운트, 월별/버전별 소비 타임라인, DP 목표 확률 계산기
- **티바트 7개국 + 노드크라이 4K 풍경 테마**
  - 새벽 · 낮 · 노을 · 밤 시간대별 4K 풍경 배경과 사진 광원·색감 연동 대기 이펙트
- **캐릭터 도감 & 계정 보유 캐릭터 / 빌드 카드**
  - 한국어 캐릭터 도감·특성·별자리 상세, UID 기반 Enka.Network 진열장 조회, 고해상도 PNG 기원 통계 카드 · 빌드 카드 생성
- **개인별 클라우드 백업 & 모바일 PWA 동기화**
  - 각 사용자별 **이메일 / Google 로그인(Firebase)** 또는 **GitHub 비공개 Gist**, 통합 JSON 파일 백업으로 PC와 휴대폰 간 안전하게 분리 동기화
