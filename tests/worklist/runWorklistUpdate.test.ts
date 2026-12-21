import { runWorklistUpdate } from "@/features/Worklist/services/runWorklistUpdate";

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllTimers();
});

test("finishes a small list without scheduling another task", () => {
  const publish = jest.fn();
  runWorklistUpdate((function* () {
    yield;
    publish();
  })());
  expect(publish).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});

test("yields to input before publishing a complete result once", () => {
  jest.spyOn(performance, "now").mockReturnValueOnce(0).mockReturnValue(12);
  const publish = jest.fn();
  runWorklistUpdate((function* () {
    const rows = [1];
    yield;
    rows.push(2);
    yield;
    publish(rows);
  })());
  expect(publish).not.toHaveBeenCalled();
  jest.runAllTimers();
  expect(publish.mock.calls).toEqual([[[1, 2]]]);
});

test("a new filter or unmount can cancel pending work before it commits", () => {
  jest.spyOn(performance, "now").mockReturnValueOnce(0).mockReturnValue(15);
  const publish = jest.fn();
  const cancel = runWorklistUpdate((function* () {
    yield;
    publish("stale");
  })());
  cancel();
  runWorklistUpdate((function* () {
    yield;
    publish("current");
  })());
  jest.runAllTimers();
  expect(publish.mock.calls).toEqual([["current"]]);
});
