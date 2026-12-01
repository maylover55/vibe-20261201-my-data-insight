# MyDataInsight

CSV 파일을 업로드하면 자동으로 컬럼 타입과 기초 통계를 분석하고, OpenAI GPT-4o 기반 AI 요약 리포트·대화형 질문 답변(Q&A)·Recharts 인터랙티브 차트 시각화를 제공하는 React + TypeScript 웹 애플리케이션입니다.

```text
CSV 업로드 / 샘플 로드 ─▶ 자동 파싱 & 타입 감지 ─▶ 테이블·통계 탐색 ─▶ GPT-4o 요약 & Q&A ─▶ 차트 시각화 & 내보내기(.md / .png)
```

---

## 🛠 기술 스택

| 구분 | 기술 / 라이브러리 | 용도 |
| :--- | :--- | :--- |
| **프레임워크** | React 19 (`^19.3.1`), Vite (`^8.4.0`) | SPA UI 및 빠른 개발/빌드 환경 |
| **언어** | TypeScript (`~7.0.2`) | 정적 타입 안전성 |
| **스타일링** | Tailwind CSS (`^3.4.19`), `@tailwindcss/typography` | 반응형 UI 및 마크다운 스타일링 |
| **상태 관리** | Zustand (`^5.1.0`) | CSV 데이터, 차트, 채팅, 요약 전역 상태 관리 |
| **라우팅** | React Router (`react-router-dom ^7.18.7`) | 홈(`/`) 및 대시보드(`/dashboard`) 페이지 전환 |
| **CSV 파싱** | Papaparse (`^5.7.1`) | 로컬 파일 및 URL 기반 CSV 파싱 |
| **시각화** | Recharts (`^3.11.3`) | 막대, 선, 파이, 산점도 반응형 차트 |
| **유틸리티** | Lodash (`^4.18.1`), html2canvas (`^1.4.1`) | 통계 연산 및 차트 PNG 이미지 캡처 |
| **마크다운 / 아이콘** | `react-markdown`, `remark-gfm`, `lucide-react` | AI 분석 결과 렌더링 및 UI 아이콘 |
| **AI 연동** | OpenAI Chat Completions API (`gpt-4o`) | 데이터 자동 요약, Q&A, 차트 추천 및 해석 |
| **린트** | oxlint (`^1.94.0`) | 코드 품질 정적 검사 |

---

## 📁 프로젝트 구조

```text
vibe-20261201-3-my-data-insight/
├── public/
│   └── sample-data.csv          # 기본 제공 샘플 매출 데이터 (35행 × 9열)
├── src/
│   ├── components/
│   │   ├── ApiKeyBanner.tsx     # API 키 미설정 안내 및 세션 임시 키 입력 배너
│   │   ├── ChartRenderer.tsx    # Recharts 막대·선·파이·산점도 렌더러
│   │   ├── ChartView.tsx        # 차트 설정 사이드바, 미리보기, PNG 저장, AI 해석
│   │   ├── ChatInterface.tsx    # AI 데이터 Q&A 채팅 및 추천 차트 생성
│   │   ├── DataSummary.tsx      # GPT 자동 요약 리포트 및 .md 다운로드
│   │   ├── DataTable.tsx        # 검색, 정렬, 50행 페이지네이션 데이터 테이블
│   │   ├── FileUpload.tsx       # 드래그 앤 드롭 업로드 및 샘플 데이터 불러오기
│   │   ├── Sidebar.tsx          # 테이블 컬럼 표시/숨김 및 통계 대상 선택 사이드바
│   │   └── StatsCard.tsx        # 핵심 지표 통계 카드
│   ├── hooks/
│   │   ├── useCSVParser.ts      # Papaparse 기반 CSV 파싱 및 메타데이터 생성 훅
│   │   ├── useChartGenerator.ts # 축 선택 및 자동 차트 타입 추천 훅
│   │   └── useGPTAnalysis.ts    # OpenAI API 호출(요약, Q&A, 차트 해석) 훅
│   ├── pages/
│   │   ├── HomePage.tsx         # CSV 업로드 랜딩 페이지 (/)
│   │   └── DashboardPage.tsx    # 4개 분석 탭을 제공하는 대시보드 (/dashboard)
│   ├── store/
│   │   └── dataStore.ts         # Zustand 전역 스토어
│   ├── types/
│   │   └── index.ts             # TypeScript 인터페이스 및 타입 정의
│   ├── utils/
│   │   ├── chartMapper.ts       # 차트 타입 추천, 데이터 집계, PNG 저장 유틸
│   │   ├── csvHelper.ts         # 파일 검증, 타입 감지, 숫자 파싱, .md 내보내기
│   │   └── statsCalculator.ts   # 컬럼별/전체 기초 통계 계산 유틸
│   ├── App.tsx                  # BrowserRouter 라우팅 설정
│   ├── index.css                # Tailwind CSS 엔트리 및 커스텀 스크롤바
│   └── main.tsx                 # React 애플리케이션 마운트 엔트리
├── .env.example                 # 환경 변수 템플릿
├── .env.local                   # 로컬 OpenAI API 키 설정 (Git 제외)
├── .gitignore                   # *.local 및 빌드 산출물 제외 설정
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## ✨ 주요 기능

### 1. CSV 업로드 및 자동 파싱
- **파일 업로드**: 드래그 앤 드롭 또는 클릭으로 UTF-8 CSV 파일 업로드 (최대 **10MB**, `.csv` 형식 검증)
- **샘플 데이터**: 별도 파일 준비 없이 **샘플 데이터 불러오기** 버튼으로 `public/sample-data.csv` 즉시 테스트 가능
- **자동 스키마 분석**: 컬럼별 상위 100개 샘플을 검사해 `number` / `date` / `string` 타입 자동 감지 및 결측치 수 계산

### 2. 테이블 탐색 및 기초 통계 (`테이블` 탭)
- **요약 카드**: 전체 행, 전체 열(표시 중 열 수), 숫자형 컬럼 수, 결측 셀 수 표시
- **검색·정렬·페이지네이션**: 전체 텍스트 검색, 컬럼 헤더 클릭 오름차순/내림차순/해제 토글, **50행** 단위 페이지 이동
- **컬럼 사이드바**: 체크박스로 표시할 컬럼 선택/숨김 및 클릭한 컬럼의 상세 통계 확인
  - 숫자형: 평균, 중앙값, 최솟값, 최댓값, 표준편차
  - 텍스트/날짜형: 고유값 개수, 최빈값 및 빈도

### 3. AI 자동 분석 요약 & 리포트 다운로드 (`요약` 탭)
- 탭 진입 시 설정된 OpenAI API 키가 있으면 자동으로 `gpt-4o` 요약 실행
- **토큰 최적화**: 전체 CSV 대신 처음 5행 샘플과 컬럼별 통계 요약만 전송
- 마크다운(`react-markdown` + `remark-gfm`) 렌더링 및 **리포트 다운로드 (.md)** 기능 제공

### 4. 인터랙티브 차트 생성 & PNG 저장 (`차트` 탭)
- **자동 차트 추천**: X/Y축 타입 조합에 따라 최적 유형 자동 선택
  - `date × number` → 선 그래프 (`line`)
  - `string × number` → 막대 그래프 (`bar`)
  - `number × number` → 산점도 (`scatter`)
- **집계 옵션**: 합계(`sum`), 평균(`avg`), 빈도(`count`) 지원 (파이 차트는 가독성을 위해 상위 8개 + `기타`로 병합)
- **내보내기 & 해석**: 실시간 미리보기 및 저장된 차트의 **PNG 이미지 저장**(`html2canvas`)과 **AI 차트 해석** 제공

### 5. 대화형 데이터 Q&A (`질문하기` 탭)
- 자연어로 데이터 질문 시 질문과 연관된 컬럼/통계 및 최대 15행 샘플을 컨텍스트로 답변 생성
- 추천 질문 버튼으로 즉시 탐색 가능
- GPT 답변에 차트 추천(`chart-suggestion`)이 포함된 경우 **이 설정으로 차트 생성하기** 버튼으로 바로 차트 생성 및 차트 탭 이동

---

## 🚀 시작하기

### 1. 사전 준비
- Node.js (v18 이상 권장) 및 npm

### 2. 의존성 설치

```bash
npm install
```

### 3. OpenAI API 키 설정

프로젝트 루트의 `.env.local` 파일(없으면 `.env.example`을 복사)에 실제 OpenAI API 키를 입력하세요.

```env
VITE_OPENAI_API_KEY=your_openai_api_key_here
```

> **참고**: `.env.local`을 수정한 뒤에는 개발 서버를 다시 시작해야 반영됩니다.  
> `.env.local`을 설정하지 않고 테스트하려면 앱 내 **요약** 또는 **질문하기** 탭 상단의 배너에 세션 임시 API 키를 입력할 수 있습니다(브라우저 메모리에만 유지되며 새로고침 시 초기화됩니다).

### 4. 실행 및 검증 명령어

```bash
# 개발 서버 실행
npm run dev

# 코드 린트 검사 (oxlint)
npm run lint

# TypeScript 타입 검사 및 프로덕션 빌드
npm run build

# 빌드 결과 로컬 미리보기
npm run preview
```

---

## 📊 기본 샘플 데이터 (`public/sample-data.csv`)

2026년 상반기 주문 매출 예시 데이터(35행 × 9열)가 포함되어 있습니다.

- `date` (날짜)
- `category`, `product`, `region` (텍스트)
- `sales`, `quantity`, `unit_price`, `profit`, `rating` (숫자)

---

## 🔒 보안 및 주의사항

- `.gitignore`에 `*.local`이 포함되어 있어 `.env.local`은 Git에 커밋되지 않습니다. 실제 키를 다른 파일에 하드코딩하지 마세요.
- 프론트엔드에서 직접 OpenAI API를 호출하는 학습/입문용 구조이므로, 외부 공개 서비스로 운영할 경우 백엔드 프록시 서버를 통해 API 키를 보호하는 것을 권장합니다.
- 업로드 파일은 브라우저 메모리 내에서만 파싱되며, 파일 크기는 **10MB**로 제한됩니다.

---

## ☁️ Vercel 배포 가이드

1. 프로젝트를 GitHub 저장소에 푸시합니다 (`.env.local` 제외).
2. [Vercel](https://vercel.com)에서 해당 저장소를 Import합니다.
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Vercel 프로젝트 설정의 **Environment Variables**에 `VITE_OPENAI_API_KEY`를 추가한 뒤 **Deploy**를 진행합니다.
