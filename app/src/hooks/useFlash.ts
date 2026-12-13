import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A flag that turns on, then off again after `ms`: for a button that shows
 * "Saved ✓" for a moment instead of a popup.
 */
export const useFlash = (ms = 2000): [on: boolean, flash: () => void] => {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setOn(true);
    timer.current = setTimeout(() => setOn(false), ms);
  }, [ms]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return [on, flash];
};
