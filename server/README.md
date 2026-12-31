# 경매장 서버 (Cloudflare Workers 무료 요금제)

장비와 맡긴 골드의 장부예요. 게임 저장은 여전히 각자의 브라우저에 있어요.

- `src/rules.js` 규칙 · 숫자 · 값 검사 — `src/house.js` 거래 장부 — `src/duel.js` 결투장(분신 등록 · 결과 · 순위) — `src/index.js` 요청 받기 — `src/admin.html` 관리 페이지
- 시험: `npm install` 뒤 `npm test` (장부) · 저장소 맨 위에서 `node tools/test/auction.js` (브라우저 두 개)

## 처음 올리기
1. dash.cloudflare.com에 가입해요 (무료).
2. Workers & Pages → 만들기 → **저장소 가져오기(Import a repository)** → GitHub 연결 → 이 저장소를 골라요.
3. 이름 `dungeon-breaker-auction` · 가지 `dungeon-breaker` · 빌드 명령은 비움 · 배포 명령 `npx wrangler deploy` · 루트 폴더 `server`.
4. 올라간 뒤 설정 → 변수 및 비밀(Variables and Secrets)에서 종류 **Secret**, 이름 `ADMIN_PW`, 값은 길고 어려운 비밀번호. **비밀번호는 저장소 · 채팅 · 다른 사람에게 적지 않아요.**
5. `https://dungeon-breaker-auction.<내 이름>.workers.dev/admin`에서 초대 코드를 만들어요.
6. `js/auction.js`의 `AUC_URL`에 그 주소(`/admin` 빼고)를 적으면 잡화점에 경매 게시판이 나타나요.
