# QFD House of Quality Tool

품질기능전개(Quality Function Deployment) 도구입니다.

## GitHub Pages 배포 방법

### 1. GitHub 저장소 생성
1. GitHub에 로그인
2. "New repository" 클릭
3. Repository name: `qfd-tool` (원하는 이름)
4. Public 선택
5. "Create repository" 클릭

### 2. 파일 업로드
1. 생성된 저장소에서 "uploading an existing file" 클릭
2. 이 폴더의 모든 파일을 드래그 앤 드롭:
   - `index.html`
   - `styles.css`
   - `app.js`
3. "Commit changes" 클릭

### 3. GitHub Pages 활성화
1. 저장소의 "Settings" 탭 클릭
2. 왼쪽 메뉴에서 "Pages" 클릭
3. Source에서 "Deploy from a branch" 선택
4. Branch에서 "main" 선택, 폴더는 "/ (root)" 선택
5. "Save" 클릭

### 4. 접속
- 약 1-2분 후 `https://[사용자명].github.io/[저장소명]/` 으로 접속 가능
- 예: `https://username.github.io/qfd-tool/`

## 기능
- 고객 요구사항 (VOC) 입력
- 기술 특성 정의
- 경쟁사 비교 분석
- House of Quality 매트릭스 생성
- Excel/HTML/이미지 내보내기
