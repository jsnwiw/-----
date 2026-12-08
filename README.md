# Genshin Tracker — 원신 기원 트래커 & 도감

[Star Rail Station 워프 트래커](https://starrailstation.com/kr/warp#import) 스타일로 구성한 원신 기원(뽑기) 트래커 및 캐릭터 도감입니다.

## 실행

### 방법 1: 원클릭 실행 (Windows 권장, 별도 프로그램 불필요)

폴더 안의 **`실행하기.bat`**을 더블클릭하면 내장 PowerShell 로컬 서버가 실행되고 브라우저에서 `http://127.0.0.1:8765/#import`가 자동으로 열립니다.
로컬 서버 모드에서는 **원클릭 자동 추출 & 가져오기** 버튼도 함께 활성화됩니다.

### 방법 2: 정적 웹 서버로 실행

```bash
python -m http.server 8000
```

실행 후 아래 주소로 접속하세요:
- 트래커 메인: `http://localhost:8000/#wishes`
- 가져오기 모달 바로 열기: `http://localhost:8000/#import`

### 방법 3: GitHub Pages 배포

`.github/workflows/pages.yml`은 `main` 또는 `master` 브랜치에 변경사항이 올라오면 GitHub Pages를 활성화하고 정적 사이트를 배포합니다.

`main` 또는 `master` 브랜치에 변경사항을 푸시하거나 Actions에서 워크플로를 직접 실행하세요. 워크플로가 Pages를 활성화하지 못하면 저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정한 뒤 다시 실행하세요.

저장소 이름을 `genshin-tracker`로 변경하면 사이트 주소는 `https://jsnwiw.github.io/genshin-tracker/`가 됩니다.
정적 배포에서는 브라우저에서 직접 동작하는 기능을 사용할 수 있으며, PC 자동 URL 추출 기능은 로컬 PowerShell 서버로 실행해야 합니다.

## 주요 기능

- **Star Rail Station 스타일 `#import` (모든 기기 지원)**
  - **기기 자동 감지**: 접속한 기기에 따라 `Windows PC` · `iOS` · `Android` · `Mac · 콘솔` 탭 자동 선택
  - **Windows PC**: `실행하기.bat` 원클릭 자동 추출 또는 1줄 PowerShell 명령 (`get-genshin-wish-url.ps1`)
  - **iOS / Android / Mac**: Stream / PCAPdroid / PlayCover 추출 안내 + 패킷 로그 전체 텍스트·`gs.hoyoverse.com` 웹뷰 URL·`getGachaLog` API URL 모두 자동 파싱(`+` 기호 보존)
  - **외부 웹(GitHub Pages) / 모바일 CORS 대응**: 개인 Cloudflare Worker 프록시 설정, UIGF v2~v4 파일, 클라우드 백업(`#cloud`) 복원 지원
- **배너별 천장 & 통계 대시보드**
  - 캐릭터 이벤트 기원(`301`/`400` 통합 90천장), 무기 이벤트 기원(`302` 80천장), 상시 기원(`200` 90천장), 묶음 기원(`500` 90천장), 초보자 기원(`100`)
  - 5성 / 4성 천장 게이지, 캐릭터 이벤트 50/50 승률 및 다음 5성 확정 천장 표시
  - 5성 천장 히스토리 칩(조기/보통/하드 색상 및 픽뚫/승리/확정 배지)과 천장 구간 분포 그래프
  - 브라우저 `localStorage` 로컬 저장 및 UID별 기록 병합(6개월 지난 과거 기록 보존)
- **캐릭터 도감 & 계정 보유 캐릭터 쇼케이스**
  - 최신 원신 한국어 캐릭터 도감(`gi.yatta.moe`, 2048×1024 일러스트, 특성 상세) 및 내 명단 즐겨찾기
  - 기원 기록 + Enka.Network 공개 진열장 + GOOD JSON + 수동 체크를 통합한 **계정 보유 캐릭터 및 돌파(0~6돌) 관리**
- **본인 클라우드 백업 & 동기화 (`#cloud`)**
  - **GitHub 비공개 Gist**: `gist` 권한 토큰만으로 본인 GitHub 비공개 Gist(`teyvat-station-backup.json`)에 저장/복원 및 자동 동기화
  - **Google Drive**: 본인 Google OAuth Client ID 연동(`drive.file` 범위)으로 내 드라이브에 직접 저장/복원
  - **클라우드 폴더 · 통합 백업 파일**: OneDrive / Google Drive / iCloud 동기화 폴더에 기원·보유 캐릭터·내 명단을 한 번에 저장 및 복원
