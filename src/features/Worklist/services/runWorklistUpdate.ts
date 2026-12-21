// Check the time between stages so small lists still finish in the current task.
// The effect cancels unfinished work when the query, filter or sort order changes.
export function runWorklistUpdate(steps: Generator<void>) {
  let timer: number | undefined;
  function resume() {
    const deadline = performance.now() + 8;
    while (!steps.next().done) {
      if (performance.now() >= deadline) {
        timer = window.setTimeout(resume, 0);
        return;
      }
    }
  }

  resume();
  return () => {
    window.clearTimeout(timer);
    steps.return(undefined);
  };
}
