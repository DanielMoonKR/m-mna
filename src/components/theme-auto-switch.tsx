"use client";

import { useEffect } from "react";
import { THEME_COLORS, themeForHour } from "@/lib/theme";

// 화면을 켜 둔 채 밤 9시나 아침 7시를 넘겨도 테마가 바뀌도록 1분마다 확인한다.
export function ThemeAutoSwitch() {
  useEffect(() => {
    const apply = () => {
      const theme = themeForHour(new Date().getHours());
      const root = document.documentElement;
      if (root.dataset.theme !== theme) root.dataset.theme = theme;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", THEME_COLORS[theme]);
    };
    apply();
    const id = window.setInterval(apply, 60_000);
    const onVisible = () => document.visibilityState === "visible" && apply();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
