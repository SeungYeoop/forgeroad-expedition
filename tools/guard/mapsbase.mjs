// 지형 기준을 "다른 커밋"에서 뽑아 base/maps.json으로 (지금 코드가 바뀐 뒤 전부 비교하고 싶을 때)
//   node tools/guard/mapsbase.mjs <커밋> [all]
//   임시 작업 트리(git worktree)를 만들어 그 커밋의 natgen으로 설계 → 해시 저장 → 작업 트리 지움
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [rev = "HEAD", all] = process.argv.slice(2);
const wt = fs.mkdtempSync(path.join(os.tmpdir(), "fr-guard-"));
execFileSync("git", ["worktree", "add", "--detach", wt, rev], { cwd: ROOT, stdio: "pipe" });
try {
  // 이 도구(node.mjs)는 지금 것을 쓰고, 지형 코드만 그 커밋 것을 쓴다
  fs.mkdirSync(path.join(wt, "tools/guard"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "tools/guard/node.mjs"), path.join(wt, "tools/guard/node.mjs"));
  const out = execFileSync(process.execPath, ["--import", pathToFileURL(path.join(ROOT, "tools/json-hook.mjs")).href, "--input-type=module", "-e",
    `import { mapSnap } from ${JSON.stringify(pathToFileURL(path.join(wt, "tools/guard/node.mjs")).href)}; process.stdout.write(JSON.stringify(await mapSnap({ all: ${all === "all"} })));`], { cwd: wt, maxBuffer: 1 << 26 }).toString();
  const v = JSON.parse(out);
  fs.writeFileSync(path.join(ROOT, "tools/guard/base/maps.json"), JSON.stringify(v, null, 1) + "\n");
  console.log(`지형 기준 ${Object.keys(v).length}곳 (${rev})`);
} finally {
  execFileSync("git", ["worktree", "remove", "--force", wt], { cwd: ROOT, stdio: "pipe" });
}
