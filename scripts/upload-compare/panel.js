const byId = id => document.getElementById(id);
const frame = byId("app");
const count = byId("count");
const run = byId("run");
const statusText = message => { byId("status").textContent = message; };
const duration = ms => (ms / 1000).toFixed(2) + "초";
const format = n => n.toLocaleString("ko-KR");
const selected = new URLSearchParams(location.search).get("count");
if ([...count.options].some(option => option.value === selected)) count.value = selected;
function syncLink() {
  const url = new URL(byId("other").href);
  url.searchParams.set("count", count.value);
  byId("other").href = url;
}
count.onchange = syncLink;
syncLink();

function makeFiles(total) {
  const bytes = Uint8Array.from(atob(fixture.data), character => character.charCodeAt(0));
  const encoder = new TextEncoder();
  const transfer = new DataTransfer();
  for (let i = 0; i < total; i++) {
    const series = encoder.encode(String(1001 + Math.floor(i / fixture.perSeries)));
    const instance = encoder.encode(String(10001 + i % fixture.perSeries));
    for (const offset of fixture.seriesOffsets) bytes.set(series, offset);
    for (const offset of fixture.instanceOffsets) bytes.set(instance, offset);
    transfer.items.add(new File([bytes], `sample-${i + 1}.dcm`, {
      type: "application/dicom", lastModified: 0,
    }));
  }
  return transfer.files;
}

let active = false;
let interrupted = false;
document.addEventListener("visibilitychange", () => {
  if (active && document.hidden) interrupted = true;
});

function reset() {
  // A fresh iframe clears the old module-level DataFrame as well as React state.
  const url = new URL(location.href);
  url.searchParams.set("count", count.value);
  frame.contentWindow.onbeforeunload = null;
  location.replace(url.href);
}
byId("reset").onclick = reset;

function init(input, counter) {
  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  const checkbox = doc.querySelector('.workListContent label input[type="checkbox"]');
  let start, parseStart, parseEnd, listEnd;
  let lastProgress;
  let previous, maxGap = 0, changes = 0, valid = 0;
  const totalFiles = () => Number(count.value);
  const render = () => {
    byId("valid").textContent = format(valid) + " / " + format(totalFiles());
    byId("gap").textContent = Math.round(maxGap) + " ms";
    byId("updates").textContent = format(changes) + "회";
    if (parseEnd) byId("parse").textContent = duration(parseEnd - parseStart);
    if (listEnd) byId("list").textContent = duration(listEnd - start);
  };

  // Reuse the timer present in both historical and current UploadService.
  const originalTime = win.console.time.bind(win.console);
  const originalEnd = win.console.timeEnd.bind(win.console);
  win.console.time = (label, ...args) => {
    if (active && label === "FileHandler") {
      parseStart = performance.now();
      win.performance.mark("upload-parse-start");
    }
    originalTime(label, ...args);
  };
  win.console.timeEnd = (label, ...args) => {
    if (active && label === "FileHandler") {
      parseEnd = performance.now();
      win.performance.measure("Upload · FileHandler", "upload-parse-start");
      rows.observe(doc.querySelector(".workListContent"), { subtree: true, childList: true });
    }
    originalEnd(label, ...args);
  };

  const progress = new MutationObserver(() => {
    const current = Number(counter.textContent.match(/Valid DICOM files:\s*(\d+)/)?.[1]);
    if (Number.isFinite(current) && valid !== current) {
      valid = current;
      changes++;
      lastProgress = performance.now();
    }
  });
  const rows = new MutationObserver(() => {
    const n = doc.querySelectorAll(".workListContent tbody tr").length;
    if (n !== Math.ceil(totalFiles() / fixture.perSeries)) return;
    listEnd = performance.now();
    win.performance.measure("Upload · 목록 생성", "upload-import-start");
    rows.disconnect();
  });

  function tick() {
    const now = performance.now();
    maxGap = Math.max(maxGap, now - previous);
    previous = now;
    render();
    if (!listEnd && now - lastProgress < 60000) return requestAnimationFrame(tick);
    active = false;
    rows.disconnect();
    progress.disconnect();
    if (interrupted) statusText("탭 전환으로 기록 무효 · 초기화 후 다시 실행하세요.");
    else if (!listEnd || valid !== totalFiles()) statusText("미완료 · 파일 수와 콘솔을 확인하세요.");
    else statusText("측정 완료 · 다시 측정하려면 초기화하세요.");
  }

  run.onclick = async () => {
    if (!input.isConnected || !counter.textContent.includes("Total files scanned: 0,")) {
      statusText("측정 전에 초기화를 눌러주세요.");
      return;
    }
    // Only the generated test cases skip the optional de-identification stage.
    if (checkbox?.checked) checkbox.click();
    run.disabled = count.disabled = true;
    statusText("합성 파일 준비 중…");
    try {
      await new Promise(resolve => setTimeout(resolve, 30));
      input.files = makeFiles(totalFiles());
      await new Promise(requestAnimationFrame);
      statusText("파일 읽는 중…");
      progress.observe(counter, { childList: true, characterData: true, subtree: true });
      active = true;
      win.performance.mark("upload-import-start");
      lastProgress = previous = start = performance.now();
      requestAnimationFrame(tick);
      input.dispatchEvent(new win.Event("change", { bubbles: true }));
    } catch (error) {
      console.error(error);
      statusText("파일 준비 실패 · Chrome에서 다시 시도하세요.");
    }
  };
  run.disabled = false;
  statusText("준비 완료");
}

frame.onload = () => {
  const began = performance.now();
  const ready = setInterval(() => {
    const doc = frame.contentDocument;
    const input = doc.querySelector('.workListContent input[type="file"]:not([webkitdirectory])');
    const counter = [...doc.querySelectorAll(".workListContent *")].find(el =>
      el.firstChild?.nodeType === Node.TEXT_NODE && el.firstChild.textContent.includes("Total files scanned:")
    );
    if (input && counter) {
      clearInterval(ready);
      init(input, counter);
    } else if (performance.now() - began > 45000) {
      clearInterval(ready);
      statusText("Upload 화면을 열 수 없습니다. 초기화를 눌러주세요.");
    }
  }, 150);
};
frame.src = "/web/upload?accessToken=local-fixture";
