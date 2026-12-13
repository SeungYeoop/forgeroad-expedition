// 융합 무기 설명창 짧은 글 (12/14): 긴 설명 글 → 특성 · 특수 한 줄씩 (무기+무기는 wwshort.js 손글, 나머지는 첫 동작만 남겨 끝맺음)
//   설명 모양: "<요약>. <특성 …>. 특수(「이름」): <특수 …> — <덧말>" · 무기+기술은 "<무기 공격> — <바뀐 점>. 특수: …"

const H0 = 0xac00;
const MAX = 24; // 한 줄 목표 길이(글자)
// "부수고" → "부순다", "받고" → "받는다", "걸고" → "건다", "하고" → "한다"
function finish(stem) {
  if (!stem) return stem;
  const last = stem[stem.length - 1], c = last.charCodeAt(0) - H0;
  if (c < 0 || c > 11171) return stem + "다";
  const jong = c % 28, base = c - jong;
  if (jong === 0) return stem.slice(0, -1) + String.fromCharCode(H0 + base + 4) + "다"; // ㄴ받침
  if (jong === 8) return stem.slice(0, -1) + String.fromCharCode(H0 + base + 4) + "다"; // ㄹ → ㄴ
  return stem + "는다";
}
// 이어지는 말끝(고 · 며 · 면서 · 다가)을 끝맺는 말로
function close(s) {
  s = s.replace(/\s*\([^)]*\)\s*/g, " ").replace(/[.,\s]+$/, "").trim();
  if (/다$/.test(s)) return s;
  const m = s.match(/^(.*?)(면서|다가|고|며)$/);
  if (m) return finish(m[1].replace(/었$|았$/, ""));
  return s;
}
// 너무 길면 앞쪽 "…고 / …며 / …면서" 자리에서 끊는다 (조건 "…면"으로 끝나는 앞마디는 남기지 않음)
function trim(s) {
  if (s.length <= MAX) return s;
  const re = /(\S+?(?:면서|고|며))\s/g;
  let m, best = null;
  while ((m = re.exec(s))) {
    const end = m.index + m[1].length, head = s.slice(0, end);
    if (head.length < 8) continue;
    if (/(?:하면|으면|이면)$/.test(head)) continue;
    best = head;
    if (head.length >= 10) break;
  }
  return best ? close(best) : s;
}
// 첫 마디 (쉼표 · 줄표 앞). "…하면 …"처럼 조건으로 시작하면 다음 마디까지
export function firstClause(s) {
  const t = String(s ?? "").split(" — ")[0].replace(/\s*\([^)]*\)/g, "").trim();
  const parts = t.split(/,\s*/);
  let out = parts[0];
  for (let i = 1; i < parts.length && (/면$/.test(out) || out.length < 8); i++) out += ", " + parts[i];
  return trim(close(out));
}

const sentences = (s) => String(s ?? "").split(/(?<=다)\.\s+/).map((q) => q.replace(/[.\s]+$/, "")).filter(Boolean);

// 무기+마법 · 무기+기술 설명 → { trait, sp }
export function shortFused(desc) {
  const [pre = "", spName, sp = ""] = String(desc ?? "").split(/\s*특수(?:\s*「([^」]+)」)?\s*:\s*/);
  const parts = pre.split(" — ");
  let trait;
  if (parts.length > 1 && sentences(parts[0]).length === 1 && !/다$/.test(parts[0].trim())) trait = firstClause(parts.slice(1).join(" — ")); // 무기+기술: 바뀐 점
  else {
    const S = sentences(pre);
    // 첫 문장이 짧은 요약이면 그것만
    trait = S[0] && close(S[0].split(" — ")[0]).length <= MAX ? close(S[0].split(" — ")[0]) : firstClause(S[0] ?? "");
  }
  return { spName, sp: firstClause(sp), trait };
}
