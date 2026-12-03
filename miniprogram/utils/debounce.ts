export interface DebouncedTask<T> {
  schedule(value: T): void;
  flush(): void;
  cancel(): void;
  isPending(): boolean;
}

export function createDebouncedTask<T>(run: (value: T) => void, delayMs: number): DebouncedTask<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let queued: T | undefined = undefined;
  let hasValue = false;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function runQueued() {
    if (!hasValue) return;
    const value = queued as T;
    hasValue = false;
    run(value);
  }

  return {
    schedule: function (value: T) {
      queued = value;
      hasValue = true;
      clearTimer();
      timer = setTimeout(function () {
        timer = null;
        runQueued();
      }, delayMs);
    },
    flush: function () {
      clearTimer();
      runQueued();
    },
    cancel: function () {
      clearTimer();
      hasValue = false;
    },
    isPending: function () {
      return timer !== null;
    },
  };
}
