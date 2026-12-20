// 구역 지형 설계(natgen planOf)를 게임 밖 스레드에서: 큰 구역은 몇 초씩 걸려 화면이 멈추지 않게
//   미리 계산한 파일이 있으면 그것을 받는다 (12/20 · tools/bake.mjs): 새 판을 올릴 때마다 폰이 전부 다시 계산하던 것
//   한 번 만든 설계는 이 기기(IndexedDB)에 남겨 두고 다음에는 바로 꺼낸다 (12/19) — 지형은 저장 파일마다 고정이라 늘 같다
import { planOf, packPlan } from "./natgen.js";
import { BY_ID } from "./zones.js";
import { gunzip, readFile } from "./planfile.js";

// 빌드마다 이 파일 이름(내용 지문)이 바뀌므로 그것을 판 번호로 쓴다 → 지형 코드가 바뀌면 옛것은 저절로 버려진다. 개발 중에는 저장하지 않는다
const VER = self.location.pathname.split("/").pop(), KEEP = !import.meta.env?.DEV, MAX = 40;
let DB = null;
const db = () => (DB ??= new Promise((ok) => {
  if (!KEEP || !self.indexedDB) return ok(null);
  try {
    const q = indexedDB.open("everholt-plans", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("p");
    q.onerror = q.onblocked = () => ok(null);
    q.onsuccess = () => ok(q.result);
  } catch { ok(null); }
}));
const run = async (mode, f) => {
  const D = await db();
  return D && new Promise((ok) => {
    try {
      const t = D.transaction("p", mode), r = f(t.objectStore("p"));
      r ? ((r.onsuccess = () => ok(r.result)), (r.onerror = () => ok(null))) : (t.oncomplete = () => ok(null));
      t.onerror = t.onabort = () => ok(null);
    } catch { ok(null); }
  });
};
// 다른 판 · 오래된 것 치우기 (키: 판|구역|씨앗…)
async function sweep() {
  const ks = (await run("readonly", (s) => s.getAllKeys())) ?? [];
  const old = ks.filter((k) => !String(k).startsWith(VER + "|")), mine = ks.length - old.length;
  mine > MAX && old.push(...ks.filter((k) => String(k).startsWith(VER + "|")).slice(0, mine - MAX));
  old.length && run("readwrite", (s) => { for (const k of old) s.delete(k); });
}

self.onmessage = async (ev) => {
  const { id, z, o, url } = ev.data, key = `${VER}|${z.id}|${o.seed}|${o.up}|${o.down}|${o.Ft}`;
  try {
    const got = url && typeof DecompressionStream !== "undefined" && (await fetch(url).then((r) => (r.ok ? gunzip(r) : null)).then((u) => u && readFile(u, o)).catch(() => null));
    if (got) return void self.postMessage({ id, data: got }, [got.d, got.gy, got.h, got.hu].filter(Boolean).map((a) => a.buffer));
    const had = await run("readonly", (s) => s.get(key));
    if (had?.d) return void self.postMessage({ id, data: had }, [had.d.buffer]);
    // 지역 정보(색·테마)가 있는 진짜 구역으로 (나무·구조물 종류가 지역마다 다르다)
    const P = planOf(BY_ID[z.id] ?? z, o);
    const { data, transfer } = packPlan(P);
    // 넘기면 이 스레드에서 사라지므로 저장을 먼저 걸어 둔다 (put은 부를 때 바로 베낀다)
    data.d instanceof Int8Array && (await Promise.race([run("readwrite", (s) => s.put(data, key)), new Promise((r) => setTimeout(r, 1500))]));
    self.postMessage({ id, data }, transfer);
    sweep();
  } catch (e) {
    self.postMessage({ id, error: String(e?.stack ?? e) });
  }
};
