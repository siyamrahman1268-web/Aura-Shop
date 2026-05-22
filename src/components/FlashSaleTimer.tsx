import React, { useState, useEffect } from "react";
import { Flame } from "lucide-react";

export default function FlashSaleTimer() {
  const [timeLeft, setTimeLeft] = useState({
    hours: 7,
    minutes: 42,
    seconds: 15,
  });

  useEffect(() => {
    // Generate a fixed target date (e.g., 7 hours 42 minutes 15 seconds from now or simple tick down) Let's use standard ticking
    const totalSecondsInitial = 7 * 3600 + 42 * 60 + 15;
    let currentSeconds = totalSecondsInitial;

    const timer = setInterval(() => {
      if (currentSeconds <= 0) {
        currentSeconds = totalSecondsInitial; // reset loop for preview consistency
      } else {
        currentSeconds -= 1;
      }

      const h = Math.floor(currentSeconds / 3600);
      const m = Math.floor((currentSeconds % 3600) / 60);
      const s = currentSeconds % 60;

      setTimeLeft({ hours: h, minutes: m, seconds: s });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatUnit = (num: number) => {
    return num.toString().padStart(2, "0");
  };

  return (
    <div id="flash-sale-timer-comp" className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 select-none">
      <div className="flex items-center gap-1.5 text-orange-500 font-bold tracking-tight animate-pulse text-sm sm:text-base">
        <Flame className="w-5 h-5 fill-orange-500" />
        <span>ENDING SOON</span>
      </div>
      
      <div className="flex items-center gap-1.5">
        {/* Hours */}
        <div className="flex flex-col items-center">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shadow-md">
            <span className="font-mono text-white text-base sm:text-lg font-extrabold tracking-widest leading-none drop-shadow-md">
              {formatUnit(timeLeft.hours)}
            </span>
          </div>
        </div>

        <span className="text-slate-400 font-bold text-lg leading-none">:</span>

        {/* Minutes */}
        <div className="flex flex-col items-center">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shadow-md">
            <span className="font-mono text-white text-base sm:text-lg font-extrabold tracking-widest leading-none drop-shadow-md">
              {formatUnit(timeLeft.minutes)}
            </span>
          </div>
        </div>

        <span className="text-slate-400 font-bold text-lg leading-none">:</span>

        {/* Seconds */}
        <div className="flex flex-col items-center">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-orange-500 border border-orange-400 flex items-center justify-center shadow-lg shadow-orange-500/20">
            <span className="font-mono text-white text-base sm:text-lg font-extrabold tracking-widest leading-none drop-shadow-md">
              {formatUnit(timeLeft.seconds)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
