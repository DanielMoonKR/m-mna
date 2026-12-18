// 다크 모드 시간 규칙: 기기 시간 기준 밤 9시(21시)부터 아침 7시 전까지 다크.
export const DARK_START_HOUR = 21;
export const DARK_END_HOUR = 7;

export const THEME_COLORS = { light: "#FAF6EE", dark: "#1C1A17" } as const;

// 첫 화면이 그려지기 전에 실행되는 스크립트. 밝은 화면이 번쩍이는 것을 막는다.
// 같은 규칙을 ThemeAutoSwitch가 1분마다 다시 확인한다.
export const THEME_INIT_SCRIPT = `(function(){try{var h=new Date().getHours();var d=h>=${DARK_START_HOUR}||h<${DARK_END_HOUR};var r=document.documentElement;r.dataset.theme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"${THEME_COLORS.dark}":"${THEME_COLORS.light}");}catch(e){}})();`;

export function themeForHour(hour: number): "dark" | "light" {
  return hour >= DARK_START_HOUR || hour < DARK_END_HOUR ? "dark" : "light";
}
