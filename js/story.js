// 던전 브레이커 — 이야기: 글 · 대화창(TALK) · 엔딩 화면 · 다시 보기 목록
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요 (render.js · records.js 다음).
// 본 장면은 칸마다 slot.sto (records.js STORY_KEYS). 대화창이 떠 있으면 main.js가 게임을 멈춰요.
/* ───────── 글 (docs/superpowers/specs/2026-12-22-story-book.md) ─────────
   한 줄 = [말하는 이, 글, 표정?]. 말하는 이: 'n' 해설 · 'h' 주인공 · 주민 id(folk.js) · 'aren' · 'mujin' · 'serin'(그 캐릭터로 놀고 있으면 내 이름 · 얼굴) · SPK.
   {n} = 칸 이름, {n:은} = 이름 + 은/는, {n:아} = 부르는 말. 글이 { aren, mujin, serin }이면 캐릭터마다 달라요.
   해설의 규칙: spire_truth 전까지 해설은 모두 공허의 왕이에요. 보이는 것은 사실대로, 까닭만 슬쩍 틀리게 말해요. */
// 세 캐릭터가 같이 쓰는 앞부분 · 뒷부분 · 온 장면
const STORY_PRE = {
  forest_in: [['n', '땅속 깊은 곳에서 무언가가 깨어나고 있다. 숲의 몬스터들이 마을로 몰려온다.']],
  lava_boss: [['flamelord', '어리석은… 나는 태우는 자가 아니다. 덮어 두는 자다.']],
  ending: [['n', '불이 꺼졌다. 땅의 떨림도 멎었다.']],
  temple_in: [['n', '바닷가 절벽 아래로 오래 잠겨 있던 신전이 떠올랐다. 미친 무녀가 그 안에 있었다.']],
  temple_boss: [['priestess', '너도… 그 목소리에 이끌려 왔구나.']],
  spire_in: [['n', '구름 위로 첨탑이 솟아 있었다. 바람이 거세게 불었지만, 걸음을 멈출 수는 없었다.']],
  spire_boss: [['titan', '불을 끄고, 물을 가르고, 이제 바람까지…'], ['titan', '묻겠다. 누가 너희를 여기로 이끌었느냐?']],
};
const STORY_POST = {
  ending: [
    ['n', '그때, 꺼진 불 자리에 검은 금이 쩍 갈라졌다.'],
    ['n', '불은 네 봉인 가운데 하나였다. 그리고 물의 봉인지기가 미쳐, 남은 봉인마저 부수려 하고 있었다.'],
    ['h', { aren: '봉인을 부순다고? 막아야 해!', mujin: '봉인을 부순다고? …막아야 한다.', serin: '봉인을 부순다고? 막아야 해!' }],
    ['n', '그래. 가야 한다. 바다로.'],
  ],
};
const STORY_ALL = {
  spire_truth: [
    ['n', '거신이 쓰러졌다. 이제 문은 하나 남았다.'],
    ['h', { aren: '…잠깐. 지금 말하는 거, 누구야?', mujin: '…잠깐. 지금 말하는 자, 누구냐.', serin: '…잠깐. 지금 말하는 거, 누구야?' }],
    ['n', '이상하구나. 이제야 묻다니.'],
    ['n', '처음부터 내가 말해 주지 않았느냐. 땅속 깊은 곳에서 무언가가 깨어나고 있다고.'],
    ['king', '고맙다, {n}. 여기까지 내 말을 잘 따라와 주었구나.', 1],   // 1 = 가면이 벗겨지는 줄: 해설 상자에 금이 가고 이름이 떠올라요
    ['king', '마을이 가장 먼저 잊을 것이다. 나를 잊은 것처럼.'],
    ['h', { aren: '마을… 안 돼!', mujin: '마을을… 그렇게 둘 수는 없다!', serin: '마을… 안 돼!' }],
  ],
  home: [
    ['bau', '셋이 나갔고… 셋이 돌아왔군. 다행이야. 그런데 자네들, 서로 아는 사이였나?'],
    ['aren', '아니. 하지만 첨탑에서 내려오는 길에 만났어. 셋 다, 같은 얼굴을 하고 있더라.'],
    ['mujin', '같은 목소리를 들은 얼굴이지.'],
    ['serin', '나도 불을 껐어. 물도, 바람도. 봉인마다 자물쇠가 셋이었대. 우리가 하나씩 푼 거야.'],
    ['aren', '마을을 지키겠다고 한 일이… 전부 내 손으로 문을 연 거였어.'],
    ['mujin', '혼자 지려 하지 마라. 나도 같은 문을 열었다.'],
    ['serin', '그럼 같이 닫으면 돼. 셋이서.'],
    ['euncho', '전설에는 이렇게 쓰여 있단다. "잃은 것을 되돌리려면, 잊은 것을 찾아라."', 1],
    ['euncho', '다음 쪽은… 찢겨 있구나.', 2],
    ['spirit', '옛 땅마다 기억이 갈라져 나왔어. 우리가 잊은 게, 거기 있을 거야.'],
  ],
  // 기억 조각 다섯: 앞의 기억 속 사람 줄은 고요한 기억에서 걸으며 듣고, 나머지는 끝에서 대화창으로 (memory.js)
  mem_forest: [
    ['child2', '여기 이름을 새기자! 늙어도 안 잊어버리게!'],
    ['child', '나는 여기! …야, 너 글씨 진짜 못 쓴다.'],
    ['spirit', '저 아이야. 나에게 처음으로 인사해 준 아이. …나는 왜 이름이 기억나지 않을까.'],
    ['serin', '부끄러워하지 마세요. 우리가 같이 찾으면 돼요.'],
  ],
  forget: [
    ['h', { aren: '아저씨, 저 왔어요.', mujin: '검을 봐 주십시오.', serin: '아저씨, 저 왔어요.' }],
    ['duchil', '어서 오게. 처음 보는 손님이군.', 2],
    ['duchil', '…자네, 누구신가?', 2],
    ['h', '저예요. {n}.'],
    ['duchil', '{n}… 좋은 이름이군. 미안하네. 요즘 자꾸 비어. 망치 이름도, 아내 이름도…', 1],
    ['kong', '괜찮아요! 제 공책에 다 적혀 있어요. 여기, {n}! 밑줄도 쳤어요.'],
    ['duchil', '허… 그래. {n}. 내가 매일 불렀던 이름이었어.'],
  ],
  mem_mine: [
    ['youth', '누군가는 문 앞에 서야 한대요. 제가 할게요. 걸음이 제일 빠르니까, 금방 돌아올게요.'],
    ['oldman', '매일 찾아가마. 꼭.'],
    ['aren', '…나도 저렇게 말했을 거야. 내가 할게, 금방 올게.'],
    ['aren', '집을 나설 때마다, 진짜로 그렇게 말했어.'],
  ],
  mem_fort: [
    ['light', '봄에는 열 사람, 여름에는 다섯 사람. 겨울엔 문지기 할아버지 혼자 오셨어요.'],
    ['light', '괜찮아요. 다들 바쁘니까요.'],
    ['n', '기억이 흔들렸다. 문틈으로 손 하나가 보였다. 문을 안에서 붙잡은 손이었다.'],
    ['mujin', '저 손… 저 칼집. 스승님이다.'],
    ['mujin', '살아 계신다. 지금도, 혼자서.'],
  ],
  leave: [
    ['hanseol', '…역시 이 시간에 떠나는구나. 네 스승도 그랬지.', 1],
    ['mujin', '스승님을 아십니까.'],
    ['hanseol', '한결은 내 형제다. 떠나기 전날 밤, 제자에게는 비밀로 해 달라더군. 짐이 될까 봐.', 1],
    ['mujin', '제가 스승님 대신 문이 되겠습니다. 그러면 끝납니다.'],
    ['aren', '끝나긴 뭐가 끝나! 사람만 바뀌는 거잖아!'],
    ['serin', '그 아이도 그렇게 말했어. "제가 할게요." 그래서 지금 저렇게 됐잖아.'],
    ['mujin', '…그럼 어떻게 하라는 거냐. 나는 혼자 하는 법밖에 모른다.'],
    ['aren', '나도 몰랐어. 그러니까 이제 배우자고.'],
    ['serin', '우선 아침부터 먹자. 셋이서.'],
    ['bau', '셋이 나가려다… 셋이 돌아왔군. 좋아, 좋아.'],
  ],
  mem_ice: [
    ['light', '오늘도 아무도 안 왔어요. 백 번째 겨울이에요.'],
    ['light', '혼잣말이라도 해야겠어요. 이렇게요. "그는 오늘도 문 앞에 서 있었다."'],
    ['light', '…누가 말해 주는 것 같아서, 조금 덜 추워요.'],
    ['aren', '그 목소리… 해설이, 저렇게 시작된 거였어.'],
    ['mujin', '들어 줄 사람이 없어서, 스스로에게 들려준 거다.'],
  ],
  mem_lava: [
    ['granny', '저기… 여기 누가 있다고 들었는데. 할머니의 할머니가, 이름을 꼭 불러 주랬는데…'],
    ['granny', '하… 하람? 하람이었나. 아이고, 잘 모르겠네.'],
    ['haram', '네! 저예요! 저 여기 있어요! 하람이에요!'],
    ['n', '여인은 듣지 못하고 돌아섰다. 그 뒤로 아무도 오지 않았다.'],
    ['spirit', '하람… 하람. 그래, 하람이야. 어떻게 그걸 잊었을까…'],
    ['serin', '불렀는데도 못 들었어. 문이 너무 두꺼워서.'],
    ['aren', '그럼 우리가 문 안에서 불러 주면 되겠네.'],
  ],
  record: [
    ['euncho', '찢긴 쪽이 책장에 돌아와 있더구나. 끝에 다른 글씨도 있고.'],
    ['letter', '"이 문은 힘으로 닫히지 않는다. 혼자 지키는 자는 언젠가 문이 된다."'],
    ['letter', '"나는 그걸 알면서도 혼자 간다. 무진아, 미안하다. 너는 부디 혼자 오지 마라."'],
    ['mujin', '…늦지 않게 읽었습니다, 스승님. 셋이서 가겠습니다.'],
  ],
  // 4장 「공허의 틈」. 'cut' = 무대가 바뀌는 자리(연출 이름, ending.js) · 'c1' 'c2' = 내가 아닌 두 동료 · 글이 함수면 칸을 보고 정해요
  void_in: [
    ['kong', '잠깐만요! 공책 한 장 찢었어요. 셋 이름이에요. 잃어버리면 안 돼요!'],
    ['bau', '셋이 나간다. 셋이 돌아와라. 나는 여기서 세고 있을 테니.'],
    ['aren', '다녀올게. …아니, 다 같이 다녀올게.'],
    ['cut', ''],
    ['n', '틈에 들어서자 땅이 갈라지며 셋이 흩어졌다.'],
    ['c1', '{n}! 들려?'],
    ['c2', '목소리는 들리니까, 계속 말해!'],
  ],
  void_face: [
    ['king', '왔구나. 그는 오늘도 문 앞에 서 있었다. 그리고 마침내, 세 사람이 문을 열어 주었다.'],
    ['hangyeol', '…무진이냐. 오지 말라고, 그렇게 적어 두었건만.'],
    ['mujin', sl => memN(sl) >= 5 ? '"혼자 오지 마라"라고 적으셨습니다. 혼자 오지 않았습니다.' : '모시러 왔습니다, 스승님.'],
    ['hangyeol', '허… 말솜씨가 늘었구나. 문은 내가 잡고 있으마. 오래는 못 버틴다.'],
  ],
  end_normal: [
    ['king', '이걸로… 끝이라고 생각하느냐. 나는 이름이 없다. 이름 없는 것은 죽지도 않는다.'],
    ['hangyeol', '가거라. 문을 닫을 틈은 지금뿐이다.'],
    ['mujin', '스승님도 함께…!'],
    ['hangyeol', '누군가는 안에서 붙잡아야 한다. …괜찮다. 익숙하니까.'],
    ['cut', 'close'],
    ['bau', '셋이 돌아왔군. …그런데 왜 그런 얼굴들인가.'],
    ['serin', '그 사람한테도 이름이 있었을 텐데.'],
  ],
  end_true: [
    ['king', '나는 이름이 없다. 이름 없는 것은 죽지도 않는다.'],
    ['serin', '있어. 느티나무에 새겨져 있었어.'],
    ['mujin', '백 번의 겨울을 혼자 센 사람.'],
    ['aren', '하람. 이제 집에 가자.'],
    ['cut', 'shed'],
    ['haram', '…방금, 뭐라고 했어요?'],
    ['spirit', '하람아. 늦어서 미안해. 정말, 정말 미안해.'],
    ['haram', '…금방 돌아온다고 했는데. 너무 오래 걸렸죠.'],
    ['hangyeol', '이 문은… 내가 놓으면 다시 열린다. 무겁지 않으냐, 너희에게는.'],
    ['mujin', '셋이 드니 가볍습니다.'],
    ['cut', 'seal'],
    ['hangyeol', '그래. 이제 혼자가 아니구나.'],
    ['mujin', '한설 교관님이 전해 달라 하셨습니다. 밥은 먹고 다니냐고.'],
    ['hangyeol', '하하… 잘 먹었다고 전해 다오. 무진아, 좋은 칼이 되었구나. 아니, 좋은 사람이 되었어.'],
    ['hangyeol', '자, 하람. 같이 가자. 길은 내가 안다.'],
    ['haram', '저기… 제 이름, 한 번만 더 불러 줄래요?'],
    ['all', '하람!'],
    ['cut', 'light'],
    ['duchil', { aren: '어서 오게, {n}. 목도리 또 태웠군.', mujin: '어서 오게, {n}. 칼 좀 살살 쓰게.', serin: '어서 오게, {n}. 화살촉은 넉넉히 만들어 뒀네.' }],
    ['cut', 'walk'],
    ['bau', '셋이 나가서… 셋이 돌아왔다. 아니지. 둘이 더, 집에 돌아온 셈이구먼.'],
    ['cut', 'walk'],
    ['kong', '하, 람! 됐다! 이제 안 지워지게 매년 다시 새길 거예요.'],
    ['n', '아주 오래전, 이름을 잊은 아이가 있었다.'],
    ['n', '그리고 오늘, 세 사람이 그 아이를 집으로 데려다주었다.'],
  ],
};
const STORY = {
  aren: {
    forest_in: [['h', '고블린이 마을 울타리까지 왔어. 더는 못 기다려.'], ['h', '이 목도리에 걸고, 마을은 내가 지킨다!'], ['n', '발밑이 떨렸다. 떨림은 아래로, 더 아래로 그를 부르고 있었다.']],
    forest_boss: [['boss', '불… 끄면 안 된다… 그게 꺼지면…'], ['h', '불? 무슨 불 말이야? …벌써 도망갔네.'], ['h', '저놈들, 무언가에게서 도망쳐 온 얼굴이었어.']],
    mine_in: [['n', '고블린들은 버려진 광산에서 나왔다. 떨림도 그곳에서 올라오고 있었다.'], ['h', '바위가… 숨을 쉬고 있어.']],
    mine_boss: [['rockking', '돌아…가라… 아래는… 우리가… 막는다…'], ['h', '막는다고? 뭘?'], ['n', '바위의 말에 뜻이 있을 리 없었다. 그는 다시 걸음을 옮겼다.']],
    fort_in: [['h', '흑철 기사단이 광산 아래 길을 막고 있다.'], ['n', '기사단은 땅속의 불을 차지하려 했다. 불이 모든 불행의 시작이었다.'], ['h', '길을 비켜! 마을 사람들이 기다리고 있어.']],
    fort_boss: [['darkknight', '우리는… 불을 훔치러 왔다가… 불을 지키게 됐다.'], ['darkknight', '그 아래에서 무엇이 올라오는지… 봤으니까.'], ['h', '변명은 됐어. 그 불이 마을을 흔들고 있다고!']],
    ice_in: [['h', '불 아래쪽인데 얼음이라니…'], ['n', '서리 거인들이 불을 피해 숨어 있었다. 마지막 불까지는 이제 얼마 남지 않았다.']],
    ice_boss: [['icelord', '우리는… 불을 피한 게 아니다. 더 아래의 추위에서… 불 곁으로 도망쳤다.'], ['h', '불 곁으로?'], ['n', '시간이 없었다. 불은 지금도 타오르고 있었다.']],
    lava_in: [['h', '여기가 모든 일의 시작이구나.'], ['n', '불이 보였다. 저것만 끄면 모두가 편히 잠들 수 있다.'], ['h', '이 불이 마을까지 닿게 두지 않아!']],
    lava_boss: [['h', '덮어 둬? 뭘 덮었다는 거야!']],
    ending: [['h', '끝났어… 이제 마을로 돌아가면 돼.']],
    temple_in: [['h', '물이 이상하게 따뜻해. 두 번째 봉인은 내가 지킨다!']],
    temple_boss: [['h', '목소리? 당신이 봉인을 부수려 했잖아!'], ['priestess', '나는 백 년을 지켰다. 지금 막 부순 건… 네 칼이다.'], ['n', '미친 자의 말이다. 귀를 막아라.'], ['h', '…방금 누가 말한 거지?']],
    spire_in: [['h', '바람이 나를 밀어내고 있어. 들어오지 말라는 것처럼.'], ['h', '무녀의 말이 걸려. 그래도… 여기까지 와서 돌아갈 순 없어.']],
    spire_boss: [['h', '누가라니. 나는 마을을 지키려고… 떨림을 따라서… 목소리를… 따라서…']],
  },
  mujin: {
    forest_in: [['h', '…스승님을 쓰러뜨린 불꽃의 냄새. 이 숲에서도 난다.'], ['n', '스승의 원수는 저 아래에 있다. 누가 알려 준 것도 아닌데, 그는 그렇게 믿었다.'], ['h', '칼은 뽑을 때 한 번이면 족하다.']],
    forest_boss: [['boss', '아래에서… 목소리가… 너도 들리나?'], ['h', '…크게 짖는 놈일수록 약하지.'], ['n', '그는 대답하지 않았다. 들리지 않는 척했을 뿐이다.']],
    mine_in: [['h', '광산 벽에 그을린 자국… 스승님 칼에 남은 것과 같다.'], ['n', '자국은 아래로 이어졌다. 원수에게 가는 길처럼.']],
    mine_boss: [['rockking', '그 칼… 전에도… 지나갔다…'], ['h', '스승님이 여기를? 언제였지.'], ['rockking', '내려갔다… 다쳐서… 다시… 올라왔다…'], ['h', '올라왔다고? …바위가 헛소리를 하는군.']],
    fort_in: [['h', '흑철 기사단… 스승님이 마지막으로 맞선 자들.'], ['n', '여기서 칼을 멈출 이유는 없었다.']],
    fort_boss: [['h', '스승님을 쓰러뜨린 게 너희냐.'], ['darkknight', '그분은… 우리에게서 불을 지키려 했다. 불에 다친 게 아니다. 우리가… 베었다.'], ['h', '…원한으로 휘두른 칼은 무겁다고 하셨지.'], ['h', '그런데 스승님은, 왜 불을 지키셨지?']],
    ice_in: [['h', '차갑군. 덕분에 머리가 맑아진다.'], ['h', '…목소리도 조금 멀어졌다. 나는 언제부터 이 소리를 듣고 있었지?']],
    ice_boss: [['h', '쫓겨 온 자를 베는 건 내 칼이 아니다. 가라.'], ['icelord', '…그 말을, 다친 칼잡이도 했다. 위로 올라가며.'], ['h', '위로…?']],
    lava_in: [['h', '스승님. 이 칼로 끝을 보겠습니다.'], ['n', '망설일 것 없다. 베어라.'], ['h', '…방금, 누구지?']],
    lava_boss: [['h', '스승님도 이 불 앞에 서 계셨나. 등을 보이고서.']],
    ending: [['h', '스승님, 끝났습니다. …그런데 왜 마음이 가벼워지지 않습니까.']],
    temple_in: [['h', '문에 새겨진 문양… 스승님의 칼집과 같다.'], ['h', '스승님… 여기도 오셨던 겁니까.']],
    temple_boss: [['priestess', '그 문양… 봉인지기의 제자로구나.'], ['priestess', '네 스승은 불의 봉인 앞에서 쓰러졌다. 내가 아는 건 거기까지다.'], ['h', '스승님은 봉인을 지키셨다. 그런데 나는… 무엇을 하고 있지?'], ['n', '첨탑으로 가라. 답은 거기 있다.']],
    spire_in: [['h', '칼집의 바람 문양이 떨린다. 스승님이 다쳐서 올라간 곳이… 여기인가.']],
    spire_boss: [['titan', '다친 칼잡이가 저 문 안으로 걸어 들어갔다. 안에서 붙잡겠다고.'], ['h', '스승님이… 살아서, 저 안에?']],
  },
  serin: {
    forest_in: [['h', '숲이 말라 가고 있어. 짐승들은 다 어디로 간 거지?'], ['n', '흙이 뜨거웠다. 숲을 말린 것은 틀림없이 땅속의 불이었다.'], ['h', '숲을 돌려받겠어!']],
    forest_boss: [['boss', '숲이 추워졌다… 불 옆으로… 가야 했다…'], ['h', '추워? 이렇게 흙이 따뜻한데?'], ['h', '…이상해. 뿌리 쪽은 얼음처럼 차가워.']],
    mine_in: [['h', '숲으로 가던 물길이 광산 쪽에서 끊겼어. 저 안을 봐야 해.'], ['n', '물은 땅속의 열기에 말라 버린 듯했다.']],
    mine_boss: [['rockking', '물길은… 우리가 막은 게… 아니다…'], ['h', '그럼 누가 막은 거야?'], ['h', '물길 끝이 텅 비어 있어. 마른 게 아니라, 누가 마셔 버린 것처럼.']],
    fort_in: [['h', '성채 사람들이 땅속 불로 무기를 만들고 있었어…'], ['n', '그 불만 꺼지면, 숲은 다시 숨을 쉴 것이다.']],
    fort_boss: [['darkknight', '무기를 만든 건… 처음 며칠뿐이었다. 그 뒤엔… 불이 꺼지지 않게 장작을 넣었다.'], ['h', '불을 지켰다고? 숲이 저렇게 말라 가는데?'], ['n', '그녀는 고개를 저었다. 욕심쟁이의 말을 믿을 까닭은 없었다.']],
    ice_in: [['h', '숨이 하얗게 나와. 화살 끝이 얼지 않게 조심해야지.'], ['h', '이 추위… 숲의 뿌리에서 느낀 것과 같아.']],
    ice_boss: [['h', '서리 늑대들도 원래 숲 북쪽에 살던 아이들이야. 다들 집으로 돌아가면 좋겠다.'], ['icelord', '북쪽 숲은… 이제 없다. 나무도, 이름도… 텅 비었다.'], ['h', '그럴 리 없어. 불만 끄면 돌아올 거야. …그렇지?']],
    lava_in: [['h', '뜨거워… 하지만 숲을 생각하면 한 발짝도 물러설 수 없어.'], ['n', '조금만 더. 불은 저기 있다.']],
    lava_boss: [['h', '열기가 식어 가. …그런데 왜 더 추워지는 거지?']],
    ending: [['h', '이제 숲에 비가 올 거야. 꼭 올 거야.']],
    temple_in: [['h', '물속인데… 나뭇잎 냄새가 나.'], ['spirit', '…오지 마… 듣지 마…'], ['h', '숲의 정령님? 어디 계세요?']],
    temple_boss: [['spirit', '{n:아}… 불도, 물도… 숲을 지키던 거였어.'], ['h', '정령님! 그럼 숲을 말린 건…'], ['n', '첨탑에 답이 있다. 서둘러라.'], ['spirit', '저 목소리… 아는 목소리인데… 이름이, 생각나지 않아…']],
    spire_in: [['spirit', '조심하렴. 이 바람은 화가 난 게 아니야. 겁을 먹은 거야.'], ['h', '바람이 겁을 먹어요? …무엇을요?']],
    spire_boss: [['h', '숲이 말라서… 불을 끄라고… 누가 나한테 그렇게 말했지?']],
  },
};
// 주민 · 주인공이 아닌 이들: foe = 적 그림에서 얼굴 자리 [가로, 세로 가운데, 크기] (대기 첫 칸 폭 · 높이에 대한 비율)
const SPK = {
  boss: { n: '고블린 대장', col: '#a8d070', foe: 'boss' }, rockking: { n: '골렘 왕', col: '#d8a878', foe: 'rockking' }, darkknight: { n: '흑철 기사단장', col: '#c88a9a', foe: 'darkknight' },
  icelord: { n: '서리 거인 왕', col: '#9fd8ff', foe: 'icelord' }, flamelord: { n: '화염 군주', col: '#ff9a5a', foe: 'flamelord' }, priestess: { n: '심해의 무녀', col: '#7fe0d8', foe: 'priestess' }, titan: { n: '폭풍 거신', col: '#b8c8ff', foe: 'titan' },
  spirit: { n: '숲의 정령', col: '#a8f0c0' }, king: { n: '공허의 왕', col: '#b48aff' }, hangyeol: { n: '한결', col: '#d8c8a8', sil: 'master' }, all: { n: '세 사람', col: '#ffe9a0' },
  // 기억 속 사람들 (sil: 그림이 오기 전 빛나는 모습, memory.js memFig)
  child: { n: '아이 □□', col: '#ffe9b8', sil: 'child' }, child2: { n: '아이의 목소리', col: '#e8dcc8', sil: 'child' }, youth: { n: '젊은 □□', col: '#ffe0a8', sil: 'youth' }, light: { n: '□□', col: '#e8d8ff', sil: 'light' }, haram: { n: '하람', col: '#ffe9a0', sil: 'light' },
  oldman: { n: '마을 사람', col: '#c9bfe0', sil: 'man' }, granny: { n: '늙은 여인', col: '#e0cdb8', sil: 'granny' }, letter: { n: '한결의 글', col: '#e8dcc0', sil: 'letter' },
};
// 받침이 있으면 앞 말(은 · 이 · 을 · 과), 없으면 뒤 말. 한글이 아닌 이름은 "은(는)"
const JOSA = { 은: '는', 이: '가', 을: '를', 과: '와', 아: '야' };
function josa(name, j) {
  const c = String(name).charCodeAt(name.length - 1);
  if (!(c >= 0xac00 && c <= 0xd7a3)) return j === '아' ? '' : `${j}(${JOSA[j]})`;
  return (c - 0xac00) % 28 ? j : JOSA[j];
}
const storyName = (s, n) => s.replace(/\{n(?::(은|이|을|과|아))?\}/g, (m, j) => j ? n + josa(n, j) : n);
// 칸 · 장면 → [{ who, text, f }] (같이 쓰는 앞부분 + 내 이야기 + 뒷부분). 내 캐릭터가 말하는 줄은 'h'
function storyLines(sl, key) {
  const S = sl && STORY[sl.cls], own = STORY_ALL[key] || (S && S[key]); if (!S || !own) return [];
  return storyMap([...(STORY_PRE[key] || []), ...own, ...(STORY_POST[key] || [])].filter(q => q[0] !== 'cut'), sl);
}
function storyMap(rows, sl) {
  const pal = voidPals(sl.cls), W2 = { c1: pal[0], c2: pal[1] };
  return rows.map(([who, text, f]) => ({ who: who === sl.cls ? 'h' : W2[who] || who, f: f || 0, text: storyName(typeof text === 'string' ? text : typeof text === 'function' ? text(sl) : text[sl.cls], sl.name) }));
}
// 'cut'으로 나눈 묶음들 (공허의 틈 들어가기 · 두 엔딩)
function storyParts(sl, key) { const P = [[]]; for (const q of STORY_ALL[key]) if (q[0] === 'cut') P.push([]); else P[P.length - 1].push(q); return P.map(r => storyMap(r, sl)); }
const storySeen = (sl, k) => { if (!sl.sto.includes(k)) { sl.sto.push(k); sl.sto = STORY_KEYS.filter(q => sl.sto.includes(q)); writeSave(); } };
const storyOn = () => G && slot() && !DUNGEON.special && !G.tower && !G.daily;   // 일반 던전에서만 (체험 · 시험 · 수련장 · 탑 빼고)
// 던전에 처음 들어감 (newGame): 대화창을 띄우면 true — 조작 안내(next)는 이야기가 끝난 뒤에
function storyEnter(next) {
  if (!storyOn()) return false;
  const sl = slot(), key = DUNGEON.id + '_in'; if (sl.sto.includes(key)) return false;
  const L = storyLines(sl, key); storySeen(sl, key);
  return talkStart(L, next, sl);
}
// 던전을 처음 깸 (finish): 클리어 화면 전에 boss 장면. 용암 심연이면 마을로 가는 길에 엔딩
function storyBoss() {
  if (!storyOn()) return;
  const sl = slot(), key = DUNGEON.id + '_boss';
  if (DUNGEON.id === 'lava' && !sl.sto.includes('ending')) G.ending = true;
  if (sl.sto.includes(key)) return;
  const L = storyLines(sl, key); storySeen(sl, key);
  talkStart(L, DUNGEON.id === 'spire' ? () => storyTruth(sl) : null, sl);   // 첨탑: 이어서 진실
}
function storyTruth(sl, next) {
  if (sl.sto.includes('spire_truth')) { if (next) next(); return; }
  storySeen(sl, 'spire_truth'); talkStart(storyLines(sl, 'spire_truth'), next, sl);
}
// 마을에 들어올 때 (goTown): 첨탑을 깼으면 진실 → 돌아온 마을. 예전에 이미 깬 칸도 여기서 이어져요
function storyTown() {
  const sl = slot(); if (!sl || TALK || !spireDone(sl) || sl.sto.includes('home')) return;
  TOWN.open = false; storyTruth(sl, () => { storySeen(sl, 'home'); homeScene(sl); });
}
// 광장 느티나무 앞에 세 사람 · 촌장 · 문지기 · 콩이가 모여요
function homeScene(sl) {
  const [a, b] = ORDER.filter(c => c !== sl.cls); vPlace('street', 1345, 338, -1); VT.bub = null;
  VT.cast = [{ who: 'kong', x: 1130, y: 342, face: 1 }, { who: 'bau', x: 1185, y: 336, face: 1 }, { who: a, x: 1270, y: 340, face: 1 }, { who: b, x: 1420, y: 340, face: -1 }, { who: 'euncho', x: 1500, y: 336, face: -1 }, { who: 'spirit', x: 1382, y: 214 }];
  talkStart(storyLines(sl, 'home'), () => { VT.cast = null; TOWN.open = !OPT.walk; townSay('마을 사람들이 저마다 할 말이 있는 것 같아요', '#c8a8ff'); }, sl);
}
/* ───────── 대화창 (아래쪽 상자, 왼쪽 얼굴, 한 글자씩) ───────── */
let TALK = null;
const TALK_CPS = 30, TB = { x: 40, y: 372, w: 880, h: 150 };
// 글이 없으면 아무것도 안 하고 false
function talkStart(lines, onDone, sl = slot()) {
  if (!lines || !lines.length) return false;
  TALK = { lines, i: 0, c: 0, onDone, sl }; return true;
}
function talkEnd() { const f = TALK && TALK.onDone; TALK = null; if (scene === 'town') TOWN.lockT = .45; if (f) f(); }   // 마을: 마구 누른 Enter가 다시 열지 않게
function talkNext() {
  const L = TALK.lines[TALK.i];
  if (TALK.c < L.text.length) { TALK.c = L.text.length; return; }
  if (++TALK.i >= TALK.lines.length) talkEnd(); else { TALK.c = 0; sfx('coin'); }
}
// Enter · Z · Space(백스텝 키) · 클릭: 다 보여 주기 / 다음 줄. Esc: 이 장면 건너뛰기. P · O는 안 먹어요
function talkInput(dt) {
  if (!TALK) return;
  TALK.c += TALK_CPS * dt;
  if (pressed.has('esc')) { talkSkip(); return; }
  if (pressed.has('start') || pressed.has('atk') || pressed.has('dodge')) talkNext();
}
const TSKIP = { x: TB.x + TB.w - 128, y: TB.y - 42, w: 128, h: 34 };   // 건너뛰기 단추 (휴대폰은 Esc가 없어요)
function talkClick(lx, ly) { if (!TALK) return; if (lx !== undefined && vHit(TSKIP, lx, ly)) { talkSkip(); return; } talkNext(); }
function talkSkip() { if (scene === 'finale') finSkip(); else talkEnd(); }   // 엔딩은 끝 화면까지 건너뛰어요
// 얼굴 자리 (컷인 그림 폭 · 높이에 대한 비율) — 그림마다 한 번 재어 둔 값
const CUT_FACE = { aren: [.711, .30], aren_heavy: [.566, .29], aren_wind: [.602, .247], mujin: [.572, .267], mujin_frenzy: [.59, .31], mujin_shade: [.576, .213], serin: [.488, .28], serin_bow: [.423, .303], serin_xbow: [.39, .203] };
const imOk = im => !!im && im.complete && im.naturalWidth > 0;
const cutId = sl => sl.job && imOk(IMGS['cut_' + sl.cls + '_' + sl.job]) ? sl.cls + '_' + sl.job : sl.cls;
function drawCutFace(sl, x, y, s) {
  const id = cutId(sl), im = IMGS['cut_' + id]; if (!imOk(im)) return;
  const [fx, fy] = CUT_FACE[id] || [.5, .3], iw = im.naturalWidth, ih = im.naturalHeight, src = Math.min(iw, ih, ih * .7);
  const sx = clamp(fx * iw - src / 2, 0, iw - src), sy = clamp(fy * ih - src * .45, 0, ih - src);
  ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, s, s, 10); else ctx.rect(x, y, s, s); ctx.clip();
  ctx.imageSmoothingEnabled = true; ctx.drawImage(im, sx, sy, src, src, x, y, s, s); ctx.restore();
}
// 적 · 정령 · 공허의 왕 얼굴
const FOE_FACE = {};   // 적 → [가로, 세로, 크기]
function drawSpkFace(id, x, y, s, t, veil) {
  const S = SPK[id]; ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, s, s, 10); else ctx.rect(x, y, s, s); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, id === 'king' ? '#05030a' : '#26303e'); g.addColorStop(1, id === 'king' ? '#1c0f33' : '#3a2f36'); ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  if (S.foe) {
    const e = 'e_' + S.foe, f = SHEETS[e] && SHEETS[e].idle && SHEETS[e].idle[0];
    if (f && imgReady(e)) { const [sx, sy, w, h] = f, [cx, cy, z] = FOE_FACE[S.foe] || [.5, .24, .5], k = s / (z * h); ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(IMGS[e], sx, sy, w, h, x + s / 2 - cx * w * k, y + s / 2 - cy * h * k, w * k, h * k); }
  } else if (S.sil) drawMemFace(S, x, y, s, t);
  else if (id === 'all') ORDER.forEach((c, i) => { ctx.save(); ctx.beginPath(); ctx.rect(x + i * s / 3, y, s / 3 - 1, s); ctx.clip(); drawCutFace({ cls: c, job: '' }, x + i * s / 3 - s / 3, y, s); ctx.restore(); });
  else if (id === 'spirit') drawSpirit(x + s / 2, y + s / 2 + Math.sin(t * 2) * 4, 2.6, t);
  else {   // 공허의 왕: 얼굴 없는 두건과 흐린 두 눈
    ctx.globalAlpha = veil; vGlow(x + s / 2, y + s * .5, s * .6, .3, '130,80,230');
    poly('#0a0614', [[x + s * .1, y + s], [x + s * .2, y + s * .42], [x + s * .5, y + s * .1], [x + s * .8, y + s * .42], [x + s * .9, y + s]]); poly('#000', [[x + s * .3, y + s * .78], [x + s * .3, y + s * .46], [x + s * .5, y + s * .26], [x + s * .7, y + s * .46], [x + s * .7, y + s * .78]]);
    for (const q of [-1, 1]) { vGlow(x + s / 2 + q * s * .09, y + s * .53, 13, .7, '200,170,255'); rr(x + s / 2 + q * s * .09 - 5, y + s * .52, 10, 3 + Math.sin(t * 1.7), 1, '#efe4ff'); }
  }
  ctx.restore();
}
// 해설 상자에 가는 금 (k 0~1만큼 자라요)
const CRACKS = [[[40, 0], [58, 22], [50, 40], [72, 66], [64, 88]], [[330, 0], [318, 14], [336, 30], [328, 46]], [[700, 150], [712, 128], [696, 112], [716, 84], [708, 62]], [[880, 60], [856, 70], [842, 60], [820, 76]], [[470, 150], [458, 136], [470, 120]]];
function drawCrack(k) {
  ctx.save(); ctx.lineJoin = 'bevel';
  for (const [w, c] of [[6, 'rgba(140,80,255,.35)'], [2, '#d9c4ff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; for (const P of CRACKS) { const n = k * (P.length - 1); ctx.beginPath(); ctx.moveTo(TB.x + P[0][0], TB.y + P[0][1]); for (let i = 1; i < P.length && i - 1 < n; i++) { const q = Math.min(1, n - i + 1), a = P[i - 1], b = P[i]; ctx.lineTo(TB.x + a[0] + (b[0] - a[0]) * q, TB.y + a[1] + (b[1] - a[1]) * q); } ctx.stroke(); } }
  ctx.restore();
}
const heroCol = sl => { const b = jobOf(sl.cls, sl.job); return b ? b.color : CHARS[sl.cls].color; };
function drawTalk(t) {
  if (!TALK) return; const L = TALK.lines[TALK.i]; if (!L) return;
  // 말하는 이 → 이름 · 색 · 얼굴 (해설 'n'은 얼굴 없이 가운데 글)
  const sl = TALK.sl, me = L.who === 'h' && sl, folk = FOLK[L.who], pal = CHARS[L.who], spk = SPK[L.who], king = L.who === 'king', hero = me || folk || pal || spk;
  const col = me ? heroCol(sl) : folk ? folk.col : pal ? pal.color : spk ? spk.col : '#8f86a3', name = me ? sl.name : folk ? `${folk.n} · ${folk.job}` : pal ? pal.name : spk ? spk.n : '';
  const veil = king ? (L.f ? clamp(TALK.c / 24, 0, 1) : 1) : 0;   // 공허의 왕: 화면이 어두워지고 상자에 금이 가요
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${.32 + veil * .5})`; ctx.fillRect(0, 0, W, H);
  rr(TB.x, TB.y, TB.w, TB.h, 14, 'rgba(8,12,18,.95)');
  ctx.strokeStyle = col; ctx.globalAlpha = .7; ctx.lineWidth = 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(TB.x + 1, TB.y + 1, TB.w - 2, TB.h - 2, 13); else ctx.rect(TB.x + 1, TB.y + 1, TB.w - 2, TB.h - 2); ctx.stroke(); ctx.globalAlpha = 1;
  let tx = TB.x + 30, tw = TB.w - 60, ty = TB.y + 56, center = !hero;
  if (hero) {
    const P = { x: TB.x + 14, y: TB.y + 11, s: 128 };
    rr(P.x, P.y, P.s, P.s, 10, 'rgba(255,255,255,.06)'); 
    if (folk) drawFolkFace(L.who, P.x, P.y, P.s, t, L.f); else if (me) drawCutFace(sl, P.x, P.y, P.s); else if (pal) drawCutFace({ cls: L.who, job: '' }, P.x, P.y, P.s); else drawSpkFace(L.who, P.x, P.y, P.s, t, veil);
    tx = P.x + P.s + 20; tw = TB.x + TB.w - 24 - tx; ty = TB.y + 68;
    ctx.textAlign = 'left'; ctx.fillStyle = col; ctx.globalAlpha = king && L.f ? clamp((TALK.c - 14) / 16, 0, 1) : 1; fitText(name, tx, TB.y + 36, 260, 18, 13, true); ctx.globalAlpha = 1;

  }
  if (veil) drawCrack(veil);
  vBtn(TSKIP, '건너뛰기 ▶▶');
  ctx.textAlign = 'right'; ctx.font = `11px ${FONT}`; ctx.fillStyle = '#6f7a86'; ctx.fillText(`${TALK.i + 1} / ${TALK.lines.length}   Enter 다음 · Esc 건너뛰기`, TB.x + TB.w - 18, TB.y + 22);
  // 글: 줄바꿈은 다 나온 글 기준으로 정해 두고, 지금까지 나온 글자만 그려요
  ctx.font = `16px ${FONT}`; ctx.fillStyle = hero ? '#f4fbf6' : '#c9d2dd';
  const lines = wrapLines(L.text, tw).slice(0, 3); let left = Math.floor(TALK.c);
  ctx.textAlign = center ? 'center' : 'left';
  lines.forEach((ln, i) => { if (left <= 0) return; ctx.fillText(ln.slice(0, left), center ? TB.x + TB.w / 2 : tx, ty + i * 26); left -= ln.length + 1; });
  if (TALK.c >= L.text.length && Math.sin(t * 6) > -.3) { ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = col; ctx.fillText('▼', TB.x + TB.w - 28, TB.y + TB.h - 16); }
  ctx.restore();
}
/* ───────── 엔딩 화면 ───────── */
let ENDING = null;
const END_GAP = 2.4, END_FADE = 1.2;
const endFin = E => E.lines.length * END_GAP;   // 마지막 줄이 나온 뒤 포즈 · "끝"
function startEnding(replay) {
  const sl = slot(); if (!sl) return;
  storySeen(sl, 'ending');
  ENDING = { t: 0, lines: storyLines(sl, 'ending'), sl, replay: !!replay };
  scene = 'ending'; paused = false;
}
function endingDone() { const r = ENDING && ENDING.replay; ENDING = null; if (r) scene = 'town'; else goTown(); TOWN.lockT = .45; }
// Enter · Z · 클릭: 다음 줄을 바로 → 끝 화면 → 마을. Esc: 끝 화면으로
function endingKey(esc) {
  const E = ENDING; if (!E) return; const fin = endFin(E);
  if (E.t < fin) E.t = esc ? fin : Math.min(fin, (Math.floor(E.t / END_GAP) + 1) * END_GAP);
  else if (E.t < fin + END_FADE) E.t = fin + END_FADE;
  else endingDone();
}
function endingInput(dt) {
  if (!ENDING) { scene = 'town'; return; }
  ENDING.t += dt;
  if (pressed.has('esc')) endingKey(true);
  else if (pressed.has('start') || pressed.has('atk')) endingKey(false);
}
function endingClick() { endingKey(false); }
function drawEnding(t) {
  const E = ENDING; if (!E) return;
  const sl = E.sl, k = E.t, fin = endFin(E), up = clamp((k - fin) / END_FADE, 0, 1), gap = Math.min(38, 138 / Math.max(1, E.lines.length - 1)), top = 160 - up * 100;   // 줄이 많으면 촘촘히 (주인공 머리에 안 닿게)
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  E.lines.forEach((L, i) => {
    const a = clamp((k - i * END_GAP) / .9, 0, 1); if (!a) return;
    ctx.globalAlpha = a * (1 - up * .3);
    if (L.who === 'h') { ctx.fillStyle = heroCol(sl); fitText(`${sl.name}  “${L.text}”`, W / 2, top + i * gap, 860, 18, 13, true); }
    else { ctx.fillStyle = '#cfd8e3'; fitText(L.text, W / 2, top + i * gap, 860, 17, 13); }
  });
  if (up > 0) {
    ctx.globalAlpha = up;
    const vic = jobRowFor(sl.cls, sl.job, ['victory', 0])[0], vn = (SHEETS[sl.cls][vic] || []).length;
    const f = vn ? [vic, Math.min(vn - 1, Math.floor((k - fin) * 8))] : jobRowFor(sl.cls, sl.job, ['idle', 0]);
    ell(W / 2, 414, 70, 12, 'rgba(255,255,255,.06)');
    drawHeroAt(sl.cls, f, W / 2, 414, 3, up);
    ctx.globalAlpha = up; bigText('— 1장 끝 —', W / 2, 462, 30, '#fff1dc', '#2a1f18');
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText('2장 「부르는 목소리」로 이어져요 · 가라앉은 신전으로', W / 2, 492);
    if (k > fin + END_FADE && Math.sin(t * 4) > -.2) { ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffd24a'; ctx.fillText(E.replay ? 'Enter — 돌아가기' : 'Enter — 마을로', W / 2, 520); }
  }
  ctx.restore();
}
/* ───────── 기록 → 이야기: 본 장면 목록 · 다시 보기 ───────── */
const STORY_ROW = 29, STORY_ROWS = 11;
// 장: 제목 · 마지막 장면
const CHAPS = [['1장 「꺼지지 않는 불」', 'ending'], ['2장 「부르는 목소리」', 'spire_truth'], ['3장 「되돌리기」', 'record'], ['4장 「공허의 틈」', '']];
const chapOf = k => CHAPS[CHAPS.findIndex(c => !c[1] || STORY_KEYS.indexOf(k) <= STORY_KEYS.indexOf(c[1]))][0];
// 길어진 목록: 고른 줄이 늘 보이게 굴려요 (끝줄을 고르면 한 줄씩). o.so = 맨 위 줄
function storyOff(o, rows) { const n = STORY_KEYS.length; o.so = clamp(o.so || 0, Math.max(0, o.si - rows + 2), Math.max(0, o.si - 1)); return o.so = clamp(o.so, 0, Math.max(0, n - rows)); }
function storyBar(x, y, h, off, rows) { const n = STORY_KEYS.length; if (n <= rows) return; rr(x, y, 4, h, 2, 'rgba(255,255,255,.08)'); rr(x, y + h * off / n, 4, h * rows / n, 2, 'rgba(200,168,255,.7)'); }
const STORY_NAME = { ending: '1장 끝 — 불의 봉인', spire_truth: '2장 끝 — 목소리의 주인', home: '돌아온 마을',
  mem_forest: '숲의 기억 — 느티나무', forget: '이름을 잊은 두칠', mem_mine: '광산의 기억 — 약속', mem_fort: '성채의 기억 — 줄어드는 발소리', leave: '무진이 떠난 새벽', mem_ice: '얼음의 기억 — 백 번째 겨울', mem_lava: '용암의 기억 — 마지막 이름', record: '스승의 기록',
  void_in: '셋이 나가는 날', void_face: '공허의 왕 앞에서', end_normal: '끝 — 닫힌 문', end_true: '진짜 끝 — 하람' };
const storyTitle = k => STORY_NAME[k] ? STORY_NAME[k] : `${dgName(k.split('_')[0])} — ${k.endsWith('_in') ? '들어가며' : '보스를 쓰러뜨리고'}`;
function storyReplay(k) {
  const s = slot(); if (!s) return false;
  if (!s.sto.includes(k)) { townSay('아직 보지 못한 장면이에요', '#ff8a7a'); sfx('deny'); return false; }
  sfx('coin');
  if (k === 'ending') startEnding(true); else if (k.startsWith('end_')) startFinale(k, true); else talkStart(storyLines(s, k), null, s);
  return true;
}
function storyListInput() {
  if (pressed.has('left') || pressed.has('right')) { setTab(TOWN.tab + (pressed.has('left') ? -1 : 1)); return; }
  const n = STORY_KEYS.length;
  if (pressed.has('up')) REC.si = (REC.si + n - 1) % n;
  if (pressed.has('down')) REC.si = (REC.si + 1) % n;
  if (pressed.has('atk') || pressed.has('start')) storyReplay(STORY_KEYS[REC.si]);
}
function storyListClick(lx, ly) {
  const L = RECL;
  const o = storyOff(REC, STORY_ROWS); for (let i = o; i < Math.min(STORY_KEYS.length, o + STORY_ROWS); i++) { const y = L.listY + (i - o) * STORY_ROW; if (lx >= L.x + 8 && lx < L.x + L.w - 8 && ly >= y && ly < y + STORY_ROW - 3) { if (REC.si === i) storyReplay(STORY_KEYS[i]); else { REC.si = i; sfx('coin'); } return true; } }
  return false;
}
function drawStoryList(t) {
  const L = RECL, s = slot(), seen = STORY_KEYS.filter(k => s.sto.includes(k)).length;
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#e8dcff'; ctx.fillText(`이야기 ${seen} / ${STORY_KEYS.length}`, L.x + L.w - 24, L.tabY + 20);
  ctx.fillStyle = '#9f96b3'; ctx.font = `bold 13px ${FONT}`; ctx.fillText(chapOf(STORY_KEYS[REC.si]), L.x + L.w - 150, L.tabY + 20);
  const o = storyOff(REC, STORY_ROWS); storyBar(L.x + L.w - 6, L.listY, STORY_ROWS * STORY_ROW - 3, o, STORY_ROWS);
  STORY_KEYS.forEach((k, i) => {
    if (i < o || i >= o + STORY_ROWS) return; const y = L.listY + (i - o) * STORY_ROW, h = STORY_ROW - 3, on = i === REC.si, ok = s.sto.includes(k);
    rr(L.x + 8, y, L.w - 16, h, 6, on ? 'rgba(44,34,66,.96)' : 'rgba(16,14,24,.9)');
    if (on) { ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 2; ctx.strokeRect(L.x + 9, y + 1, L.w - 18, h - 2); }
    ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#8f86a3'; ctx.fillText(String(i + 1).padStart(2, '0'), L.x + 22, y + 18);
    if (!ok) { ctx.fillStyle = '#5f5a6e'; ctx.font = `bold 14px ${FONT}`; ctx.fillText('???', L.x + 54, y + 18); return; }
    ctx.fillStyle = ['ending', 'spire_truth', 'end_normal', 'end_true'].includes(k) ? '#ffd24a' : '#f1e8ff'; fitText(storyTitle(k), L.x + 54, y + 18, 280, 14, 12, true);
    const first = storyLines(s, k).find(q => q.who === 'h') || storyLines(s, k)[0];
    ctx.fillStyle = '#9f96b3'; fitText(first ? `“${first.text}”` : '', L.x + 350, y + 18, L.w - 16 - 350, 12, 10);
  });
  recHelp('↑↓ 고르기  ·  Enter 다시 보기  ·  A 업적  S 도감  D 이야기  ·  ←→ 다른 탭  ·  X 나가기');
}
