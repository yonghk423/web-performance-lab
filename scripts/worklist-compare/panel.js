const byId = id => document.getElementById(id);
const frame = byId("app");
const worklistUrl = "/web/worklist?accessToken=local-fixture";
const format = number => number.toLocaleString("ko-KR");
let round = 0;
let cumulative = false;
let running = false;
let waiting = false;
let nextTimer;
let lastFrame;
let peak = 0;
let maximum = 0;
let started = performance.now();
window.batch = 1;

byId("note").textContent =
  `합성 데이터 · 회당 ${format(workload.series)}건 · 최대 ${format(workload.series * workload.rounds)}건 · 탭 전환 시 중지`;
for (let i = 0; i < workload.rounds; i++) {
  const cell = document.createElement("span");
  cell.title = `${i + 1}회차`;
  cell.textContent = "–";
  byId("history").append(cell);
}

function finish(message) {
  running = false;
  clearTimeout(nextTimer);
  byId("status").textContent = message;
  byId("stop").disabled = true;
}

function measureFrame(time) {
  if (running && lastFrame && !document.hidden) {
    const gap = Math.round(time - lastFrame);
    if (gap > peak) {
      peak = gap;
      maximum = Math.max(maximum, peak);
      byId("gap").textContent = peak + " ms";
      byId("maxgap").textContent = maximum + " ms";
      const cell = byId("history").children[round - 1];
      cell.textContent = peak;
      cell.className = peak >= 100 ? "long" : peak >= 50 ? "slow" : "normal";
    }
  }
  lastFrame = time;
  byId("pulse").style.transform = `translateX(${(time % 2200) / 2200 * 1150}%)`;
  requestAnimationFrame(measureFrame);
}

function reloadButton() {
  return Array.from(frame.contentDocument.querySelectorAll("button"))
    .find(button => button.textContent.trim() === "Reload");
}

function nextRound() {
  if (round === workload.rounds) return finish(`${round}회 완료 · 초기화 가능`);
  round++;
  window.batch = cumulative ? round : 1;
  started = performance.now();
  waiting = true;
  peak = 0;
  byId("status").textContent = `${cumulative ? "누적" : "고정"} ${round} / ${workload.rounds}`;
  if (round === 1) {
    frame.src = worklistUrl;
  } else {
    const button = reloadButton();
    if (!button || button.disabled) return finish("새로고침 불가 · 초기화 필요");
    button.click();
  }
}

function start(grow) {
  if (round) return;
  byId("grow").disabled = byId("fixed").disabled = true;
  running = true;
  cumulative = grow;
  byId("stop").disabled = false;
  nextRound();
}

function checkProgress() {
  const heap = performance.memory?.usedJSHeapSize;
  byId("heap").textContent = heap ? Math.round(heap / 1048576) + " MiB" : "지원 안 됨";
  if (!running && round) return;

  const text = frame.contentDocument?.querySelector(".workListContent")?.innerText || "";
  const studies = Number(text.match(/([\d,]+) studies/i)?.[1].replaceAll(",", ""));
  const elapsed = performance.now() - started;
  const ready = studies === window.batch * workload.studies && reloadButton()?.disabled === false;
  if (ready) byId("count").textContent = format(window.batch * workload.series);
  if (!round) {
    if (ready) {
      byId("status").textContent = "준비 완료";
      byId("grow").disabled = byId("fixed").disabled = false;
    } else if (elapsed > 20000) {
      byId("status").textContent = "목록 준비 지연 · 초기화 필요";
    }
    return;
  }

  if (heap > 650 * 1048576) return finish("메모리 상한으로 중지");
  if (!waiting) return;
  if (elapsed > 20000) return finish("응답 지연으로 중지");
  if (ready && elapsed > 500) {
    waiting = false;
    nextTimer = setTimeout(nextRound, Math.max(250, 1000 - elapsed));
  }
}

function observeClicks() {
  const win = frame.contentWindow;
  const rowSelector = ".workListContent tbody tr";
  const details = 'td[colspan="5"]';
  let lastClick;
  win.document.addEventListener("click", event => {
    const row = event.target.closest(rowSelector);
    if (!row || row.closest(details)) return;
    lastClick = event.timeStamp;
    const isOpen = () => Boolean(row.nextElementSibling?.querySelector(details));
    const opening = !isOpen();
    byId("latency").textContent = "–";
    byId("delay").textContent = Math.round(win.performance.now() - event.timeStamp) + " ms";
    byId("result").textContent = "확인 중";
    win.setTimeout(() => {
      if (event.timeStamp !== lastClick) return;
      let result = opening ? "펼쳐짐" : "접힘";
      if (!row.isConnected) result = "행 교체됨";
      else if (isOpen() !== opening) result = "상태 불일치";
      byId("result").textContent = result;
    }, 1000);
  }, true);

  if (!win.PerformanceObserver?.supportedEntryTypes.includes("event")) return;
  new win.PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.name !== "click" || !entry.target?.closest?.(rowSelector)) continue;
      if (entry.startTime < lastClick - 1) continue;
      byId("latency").textContent = entry.duration + " ms";
      byId("delay").textContent = Math.round(entry.processingStart - entry.startTime) + " ms";
    }
  }).observe({ type: "event", durationThreshold: 16 });
}

byId("grow").onclick = () => start(true);
byId("fixed").onclick = () => start(false);
byId("stop").onclick = () => finish("중지됨 · 초기화 가능");
byId("reset").onclick = () => location.reload();
document.addEventListener("visibilitychange", () => {
  lastFrame = undefined;
  if (document.hidden && running) finish("탭 전환으로 중지");
});
frame.addEventListener("load", observeClicks);
frame.src = worklistUrl;
setInterval(checkProgress, 120);
requestAnimationFrame(measureFrame);
