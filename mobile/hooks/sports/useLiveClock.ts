import {
  useEffect,
  useState,
} from "react";

export function useLiveClock() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const update = () => {
      setNow(Date.now());
    };

    update();

    const timer = setInterval(update, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  return now;
}