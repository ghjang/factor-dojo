# 개발 환경

이 레포를 개발할 때 필요한 도구와, 설치한 Node가 공식 원본인지 확인하는 방법.

> 개인 PC에 대한 메모는 `docs/DEV_SETUP.local.md`처럼 `*.local.md` 이름으로 두면 레포에 올라가지 않는다 (`.gitignore`).

## 요구 사항

| 도구 | 버전 | 이유 |
|---|---|---|
| Node.js | **22.17 이상** (LTS 권장) | SvelteKit 3이 Node 22.17 이상을 요구 |
| npm | Node에 포함된 것 | |
| git, gh | 아무 최신 버전 | GitHub 레포·Pages 작업 |

## Node 설치

공식 설치 파일(nodejs.org)이나 패키지 관리자로 설치한다.

- **윈도우**: scoop(`scoop install nodejs-lts`) 또는 winget(`winget install OpenJS.NodeJS.LTS`)
  - **scoop**: 윈도우용 오픈소스 명령줄 설치 관리자 (맥의 Homebrew 같은 것). 관리자 권한 없이 사용자 폴더에 설치하고, 각 프로그램의 공식 다운로드 주소에서 받아 해시를 검사한다.
  - **winget**: 마이크로소프트의 공식 명령줄 설치 관리자. 윈도우 기본 앱 "앱 설치 관리자"(App Installer)에 들어 있고, Microsoft Store가 업데이트한다.
- **맥**: Homebrew(`brew install node`) 또는 Node 버전 관리자(nvm, fnm, volta 등)

설치 후 `node --version`으로 22.17 이상인지 확인한다.

## Node 설치 파일이 공식 원본인지 확인하는 방법

공급망 공격이 걱정될 때 쓴다 (Git Bash 기준). `v<버전>`은 설치한 버전으로, `<node 경로>`는 `command -v node`(맥·리눅스) 또는 `where.exe node`(윈도우)로 찾은 경로로 바꾼다.

1. **체크섬 비교**: 설치된 `node` 실행 파일의 SHA-256을 공식 체크섬과 비교한다.

   ```
   sha256sum "<node 경로>"
   curl -sS https://nodejs.org/dist/v<버전>/SHASUMS256.txt | grep "win-x64/node.exe"
   ```

   (맥·리눅스는 `grep` 대상을 해당 플랫폼 압축 파일로 바꾸고, 압축 파일 자체의 체크섬을 비교한다.)

2. **체크섬 파일의 서명 확인**: 체크섬 파일 자체를 Node 릴리스 담당자가 서명했는지 본다. 키는 공식 `nodejs/release-keys` 레포에서 받는다.

   ```
   curl -sSO https://nodejs.org/dist/v<버전>/SHASUMS256.txt
   curl -sSO https://nodejs.org/dist/v<버전>/SHASUMS256.txt.sig
   curl -sSL -o keys.kbx https://github.com/nodejs/release-keys/raw/HEAD/gpg-only-active-keys/pubring.kbx
   gpg --no-default-keyring --keyring ./keys.kbx --verify SHASUMS256.txt.sig SHASUMS256.txt
   ```

   `Good signature`가 나오면 통과. "not certified with a trusted signature" 경고는 내가 그 키를 개인적으로 인증하지 않았다는 뜻일 뿐이라 무시해도 된다.

3. **윈도우 코드 서명**: `node.exe`가 OpenJS Foundation 서명인지 본다 (PowerShell).

   ```powershell
   Get-AuthenticodeSignature (Get-Command node).Source | Format-List Status, SignerCertificate
   ```

   `Status : Valid`, 서명자 `CN=OpenJS Foundation`이면 통과.

4. **보안 패치 상태**: https://nodejs.org/dist/index.json 에서 쓰는 메이저 버전의 최신 릴리스와 `security: true`인 릴리스를 확인한다. 지금 버전이 마지막 보안 릴리스보다 같거나 새로우면 된다.

## npm 공급망 공격 대비

규칙은 [AGENTS.md](../AGENTS.md)의 "의존성 규칙"에 있다. 요약: 의존성 최소화, `package-lock.json` 커밋 + `npm ci`, `.npmrc`에 `ignore-scripts=true`, 업데이트할 때 `npm audit`.
