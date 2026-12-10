import { useCallback, useEffect, useState } from "react";

interface UseCallTimerOptions {
  initialSeconds?: number;
  autoStart?: boolean;
}

export default function useCallTimer({
  initialSeconds = 0,
  autoStart = false,
}: UseCallTimerOptions = {}) {
  const [seconds, setSeconds] = useState(
    Math.max(0, initialSeconds)
  );

  const [isRunning, setIsRunning] = useState(autoStart);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const start = useCallback(() => {
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback((newSeconds = 0) => {
    setIsRunning(false);
    setSeconds(Math.max(0, newSeconds));
  }, []);

  return {
    seconds,
    isRunning,
    start,
    stop,
    reset,
  };
}