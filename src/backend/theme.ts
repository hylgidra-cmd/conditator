/**
 * Rejim (yorugʻ/tungi). Tanlov ikki joyda saqlanadi:
 * - localStorage (`THEME_STORAGE_KEY`): asosiy manba, <head> dagi skript birinchi chizishdan oldin oʻqiydi;
 * - cookie (`THEME_COOKIE`): server HTML ga data-theme ni oldindan qoʻyadi (localStorage bloklangan boʻlsa ham miltillamaydi).
 * Standart rejim — yorugʻ ("light") Neo-Editorial Emerald dizayn tizimi.
 */
export const THEME_COOKIE = "candidator_theme_v3";
export const THEME_STORAGE_KEY = "candidator-theme-v3";

export type Theme = "light" | "dark";

export function parseTheme(
  value: string | null | undefined,
): Theme | undefined {
  if (value === "dark") return "dark";
  if (value === "light") return "light";
  return undefined;
}

/** <head> ga qoʻyiladigan kichik skript: localStorage yoki cookie dan rejimni oʻqib birinchi chizishdan oldin qoʻllaydi. */
export const THEME_INIT_SCRIPT = `(function(){var t="light";try{var s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(s==="dark"||s==="light"){t=s;}}catch(e){}var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t;})();`;

/** Tanlangan rejimni (light / dark) qoʻllaydi va saqlaydi. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // localStorage mavjud emas.
  }
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}
