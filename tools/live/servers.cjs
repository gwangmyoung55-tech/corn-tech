// 시험용 서버 둘(경매장 · 방)을 이 컴퓨터 안에만 띄워요. 비밀번호는 매번 새로 지어 임시 폴더에만 둬요
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const ROOT = path.join(__dirname, '../..'), BIN = path.join(ROOT, 'server-rooms/node_modules/.bin/wrangler');
const port = () => new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
async function boot({ origin = 'http://game.test', ice = [], vars = {} } = {}) {
  if (!fs.existsSync(BIN)) throw new Error('server-rooms에서 npm install을 먼저 해 주세요');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-')), pw = 'test-' + Math.random().toString(36).slice(2, 12), P = await port(), Q = await port(), I = await port(), I2 = await port();
  for (const [from, to] of [['server', 'auc'], ['server-rooms', 'rooms']]) { fs.mkdirSync(path.join(dir, to)); fs.cpSync(path.join(ROOT, from, 'src'), path.join(dir, to, 'src'), { recursive: true }); fs.copyFileSync(path.join(ROOT, from, 'wrangler.jsonc'), path.join(dir, to, 'wrangler.jsonc')); fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'server-rooms/node_modules')), path.join(dir, to, 'node_modules')); }
  fs.writeFileSync(path.join(dir, 'auc/.dev.vars'), `ADMIN_PW=${pw}\nORIGINS=${origin}\n`); fs.writeFileSync(path.join(dir, 'rooms/.dev.vars'), Object.entries({ ORIGINS: origin, ICE_TEST: JSON.stringify(ice), ...vars }).map(([k, v]) => `${k}='${v}'\n`).join(''));
  const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', NO_PROXY: 'localhost,127.0.0.1', WRANGLER_REGISTRY_PATH: path.join(dir, 'reg') }, kids = [], log = [];
  const run = (sub, p, i) => { const k = spawn(BIN, ['dev', '--port', String(p), '--inspector-port', String(i)], { cwd: path.join(dir, sub), env, detached: true }); k.stdout.on('data', d => log.push(sub + ' ' + d)); k.stderr.on('data', d => log.push(sub + ' ' + d)); kids.push(k); };
  const close = async () => { for (const k of kids) try { process.kill(-k.pid, 'SIGTERM'); } catch (e) {} await new Promise(r => setTimeout(r, 300)); fs.rmSync(dir, { recursive: true, force: true }); };
  const up = async (u, ok) => { for (let i = 0; i < 120; i++) { try { if (ok(await fetch(u))) return; } catch (e) {} await new Promise(r => setTimeout(r, 250)); } await close(); throw new Error('서버가 안 떠요\n' + log.join('').slice(-1500)); };
  run('auc', P, I); await up(`http://localhost:${P}/`, r => r.status === 404); run('rooms', Q, I2); await up(`http://localhost:${Q}/`, r => r.status === 404);
  const admin = async b => (await fetch(`http://localhost:${P}/admin/api`, { method: 'POST', headers: { origin: `http://localhost:${P}`, authorization: 'Bearer ' + pw, 'content-type': 'application/json' }, body: JSON.stringify(b) })).json();
  const api = async (code, b) => (await fetch(`http://localhost:${P}/api`, { method: 'POST', headers: { origin, authorization: 'Bearer ' + code, 'content-type': 'application/json' }, body: JSON.stringify(b) })).json();
  const person = async nick => { const code = (await admin({ op: 'new', n: 1 })).codes[0]; const r = await api(code, { op: 'join', nick }); if (!r.ok) throw new Error('join ' + r.err); return { code, pid: r.pid, nick }; };
  return { ws: `ws://localhost:${Q}/ws`, http: `http://localhost:${Q}`, api: `http://localhost:${P}/api`, origin, admin, person, log, close };
}
module.exports = { boot };
