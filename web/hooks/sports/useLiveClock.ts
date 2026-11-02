"use client";

import {
  useEffect,
  useState,
} from "react";

export function useLiveClock() {
  const [now, setNow] = useState(
    () => Date.now()
  );

  useEffect(() => {
    const update = () => {
      setNow(Date.now());
    };

    update();

    const timer = window.setInterval(
      update,
      1000
    );

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return now;
}