# 회사 PC 서버 설치 가이드 (Windows)

회사 PC 한 대를 **서버**로 쓰고, 다른 PC와 스마트폰은 인터넷 브라우저로 접속합니다.
나중에 클라우드로 옮길 때도 같은 프로그램을 그대로 씁니다 (맨 아래 참고).

```
 [서버 PC]  ← 프로그램 + 데이터베이스 (항상 켜두기)
    ▲  ▲
    │  └── 사무실 다른 PC (브라우저)  http://서버IP:3000
    └───── 외근 스마트폰 (Tailscale 연결)  http://서버의 Tailscale IP:3000
```

## 서버 PC 조건
- Windows 10/11, 메모리 8GB 이상 권장
- **절전 모드 끄기** (설정 → 시스템 → 전원 → 절전 "안 함") — 꺼지면 아무도 접속 못 합니다
- 가능하면 공유기에서 이 PC의 IP를 고정 (공유기 설정의 "DHCP 고정 할당")

---

## 1. 필요한 프로그램 설치 (한 번만)

| 프로그램 | 받는 곳 | 비고 |
|---|---|---|
| Node.js **LTS** | https://nodejs.org | 설치 중 옵션은 기본값 |
| PostgreSQL **16** | https://www.postgresql.org/download/windows/ | 설치 중 `postgres` 관리자 비밀번호를 정하고 **꼭 메모** |
| Git | https://git-scm.com/download/win | 업데이트 받을 때 사용 |

## 2. 데이터베이스 만들기
시작 메뉴 → **SQL Shell (psql)** 실행 → 엔터 4번 → postgres 비밀번호 입력 후 아래 두 줄 입력:

```sql
CREATE USER toolerp WITH PASSWORD '여기에-DB비밀번호';
CREATE DATABASE toolerp OWNER toolerp;
```

## 3. 프로그램 내려받기
명령 프롬프트(cmd)에서:

```bat
cd C:\
git clone https://github.com/gwangmyoung55-tech/corn-tech.git toolerp
```

## 4. 설치 실행
`C:\toolerp\windows\setup.bat` 더블클릭.

처음 실행하면 메모장으로 `.env` 파일이 열립니다. 아래처럼 고치고 저장한 뒤 **setup.bat 을 다시 실행**하세요.

```
DATABASE_URL=postgres://toolerp:여기에-DB비밀번호@localhost:5432/toolerp
SESSION_SECRET=아무렇게나-길게-32자이상-예시-k3j4h5g6f7d8s9a0qwerty
COOKIE_SECURE=false
```

> `SESSION_SECRET` 은 로그인 암호화 키입니다. 남에게 알려주지 마세요.

## 5. 서버 실행
`windows\start-server.bat` 더블클릭 → 검은 창이 뜨면 성공 (**창을 닫으면 서버가 꺼집니다**).

- 서버 PC에서: http://localhost:3000
- 첫 로그인: **admin / admin1234** → 오른쪽 위 이름 클릭 → **비밀번호 변경**
- **환경설정**에서 회사 정보 입력, **사용자**에서 직원 계정 만들기

## 6. 사무실 다른 PC에서 접속
1. 서버 PC에서 cmd → `ipconfig` → **IPv4 주소** 확인 (예: 192.168.0.10)
2. 방화벽 허용: 서버 PC에서 **관리자 권한** cmd 열고:
   ```bat
   netsh advfirewall firewall add rule name="ToolERP 3000" dir=in action=allow protocol=TCP localport=3000
   ```
3. 다른 PC 브라우저에서 `http://192.168.0.10:3000`

## 7. 외근 스마트폰에서 접속 — Tailscale (추천)
공유기 설정(포트포워딩) 없이, 회사 밖에서도 **암호화된 연결**로 서버에 접속하는 방법입니다.

1. https://tailscale.com 에서 회사용 계정으로 가입 (소규모 팀은 무료 요금제로 가능 — 조건은 사이트에서 확인)
2. **서버 PC**에 Tailscale 설치 후 로그인 → 표시되는 `100.x.x.x` 주소 확인
3. **직원 스마트폰**에 Tailscale 앱 설치 → 같은 계정 조직으로 로그인 (관리자가 초대)
4. 스마트폰 브라우저에서 `http://100.x.x.x:3000`
5. 브라우저 메뉴 → **홈 화면에 추가** → 앱처럼 아이콘으로 실행

> 공유기 포트포워딩으로 인터넷에 직접 여는 방법도 있지만, HTTPS 없이 열면 비밀번호가 노출될 수 있어 **권하지 않습니다.**

## 8. PC 켜면 자동 실행
1. 시작 → **작업 스케줄러** → 오른쪽 "기본 작업 만들기"
2. 이름: 공구관리서버 / 트리거: **컴퓨터를 시작할 때** (또는 로그온할 때)
3. 동작: 프로그램 시작 → `C:\toolerp\windows\start-server.bat`

## 9. 매일 자동 백업 (중요!)
1. `windows\backup.bat` 을 메모장으로 열어 `PGPASSWORD=` 를 DB 비밀번호로 수정
2. 작업 스케줄러 → 기본 작업 만들기 → 트리거 **매일** 저녁 → 동작 `backup.bat`
3. 백업 파일은 `C:\toolerp\backups` 에 쌓이고 30일 지나면 자동 삭제
4. **주 1회는 USB나 NAS 등 다른 곳에도 복사**하세요 (PC 고장 대비)

백업에서 되살리기:
```bat
"C:\Program Files\PostgreSQL\16\bin\pg_restore.exe" -U toolerp -h localhost -d toolerp --clean C:\toolerp\backups\파일이름.dump
```

## 10. 새 버전 업데이트
서버 창(start-server)을 닫고 → `windows\update.bat` 실행 (자동으로 백업 후 업데이트) → 다시 `start-server.bat`

---

## 나중에 클라우드로 옮길 때
프로그램은 그대로이고 **서버 위치와 DB만** 옮깁니다.
1. 클라우드 서버 준비 (Linux + Docker) → `docker compose up -d` 로 DB 실행
2. 회사 PC에서 `backup.bat` → 생긴 `.dump` 파일을 클라우드 서버로 복사 → `pg_restore`
3. HTTPS(도메인 + 인증서) 설정 후 `.env` 의 `COOKIE_SECURE=true`
4. 직원들은 새 주소로 접속 (Tailscale 불필요)

## 문제 해결
| 증상 | 확인할 것 |
|---|---|
| setup 중 `DATABASE_URL` 오류 | `.env` 의 DB 비밀번호, PostgreSQL 서비스 실행 여부 |
| 다른 PC에서 안 열림 | 서버 창이 켜져 있는지, 방화벽 규칙(6번), IP 주소 |
| 스마트폰에서 안 열림 | 서버 PC와 폰 모두 Tailscale "연결됨" 상태인지 |
| `SESSION_SECRET` 오류 | `.env` 에 32자 이상으로 입력 |
