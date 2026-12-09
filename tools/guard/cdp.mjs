// 헤드리스 크롬(CDP) 작은 도우미 — 새 탭 하나를 열고 오류·경고·네트워크 실패를 모은다
export async function openTab({ port = 9333, url = "about:blank" } = {}) {
  const c = await (await fetch(`http://127.0.0.1:${port}/json/new?` + encodeURIComponent(url), { method: "PUT" })).json();
  const ws = new WebSocket(c.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pend = new Map();
  const T = { errors: [], warns: [], net: [], stage: "init" };
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id) return pend.get(d.id)?.(d), pend.delete(d.id);
    const p = d.params;
    if (d.method === "Runtime.exceptionThrown") T.errors.push(T.stage + " | " + String(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).split("\n")[0].slice(0, 300));
    else if (d.method === "Runtime.consoleAPICalled" && (p.type === "error" || p.type === "warning")) T.warns.push(T.stage + " | " + p.type + " " + p.args.map((a) => a.value ?? a.description ?? "").join(" ").split("\n")[0].slice(0, 300));
    else if (d.method === "Network.responseReceived" && p.response.status >= 400) T.net.push(T.stage + " | " + p.response.status + " " + p.response.url.replace(/^https?:\/\/[^/]+/, ""));
    else if (d.method === "Network.loadingFailed" && !p.canceled && !/ERR_ABORTED/.test(p.errorText)) T.net.push(T.stage + " | FAIL " + p.errorText);
    else if (d.method === "Page.javascriptDialogOpening") T.send("Page.handleJavaScriptDialog", { accept: true });
  };
  T.send = (m, p = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method: m, params: p })); });
  T.ev = async (e) => {
    const r = (await T.send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result;
    if (r?.exceptionDetails) throw new Error("page: " + String(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 400));
    return r?.result?.value;
  };
  T.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  T.until = async (e, ms = 60000, step = 250) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await T.ev("!!(" + e + ")")) return true; } catch {} await T.sleep(step); } return false; };
  T.shot = async () => Buffer.from((await T.send("Page.captureScreenshot", { format: "png" })).result.data, "base64");
  T.key = async (key, code, vk, hold = 90) => {
    await T.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk });
    await T.sleep(hold);
    await T.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk });
  };
  T.click = async (x, y) => {
    await T.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await T.sleep(60);
    await T.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  };
  T.close = async () => { try { await T.send("Page.close"); } catch {} ws.close(); };
  return T;
}
export const KEYS = { Enter: ["Enter", "Enter", 13], Escape: ["Escape", "Escape", 27], Tab: ["Tab", "Tab", 9], m: ["m", "KeyM", 77], v: ["v", "KeyV", 86], d: ["d", "KeyD", 68], a: ["a", "KeyA", 65], " ": [" ", "Space", 32], b: ["b", "KeyB", 66] };
