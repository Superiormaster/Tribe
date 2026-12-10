import { useEffect, useRef, useState } from "react";
import { Text } from "react-native";

interface H2HTimerProps {
  endsAt: string | null;
  running?: boolean;
  onExpire?: () => void;
}

export default function H2HTimer({
  endsAt,
  running = true,
  onExpire,
}: H2HTimerProps) {
  const [remaining, setRemaining] = useState(0);

  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  // Keep the latest callback without restarting the timer.
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expiredRef.current = false;

    if (!endsAt) {
      setRemaining(0);
      return;
    }

    const deadline = new Date(endsAt).getTime();

    if (Number.isNaN(deadline)) {
      setRemaining(0);
      return;
    }

    const updateTimer = () => {
      const seconds = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );

      setRemaining(seconds);

      // A paused timer must not trigger expiration.
      if (
        running &&
        seconds <= 0 &&
        !expiredRef.current
      ) {
        expiredRef.current = true;
        onExpireRef.current?.();
      }
    };

    updateTimer();

    if (!running) {
      return;
    }

    const interval = setInterval(updateTimer, 250);

    return () => {
      clearInterval(interval);
    };
  }, [endsAt, running]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <Text className="text-gray-400 dark:text-white/35">
      {String(minutes).padStart(2, "0")}:
      {String(seconds).padStart(2, "0")}
    </Text>
  );
}