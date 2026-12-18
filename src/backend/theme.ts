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
  return value === "light" ? "light" : "light";
}

/** <head> ga qoʻyiladigan kichik skript: barcha foydalanuvchilarni yorugʻ rejimga oʻtkazadi va eski tungi rejim sozlamasini tozalaydi. */
export const THEME_INIT_SCRIPT = `(function(){try{localStorage.removeItem(${JSON.stringify(THEME_STORAGE_KEY)});}catch(e){}try{document.cookie="${THEME_COOKIE}=light; path=/; max-age=31536000; samesite=lax";}catch(e){}var r=document.documentElement;r.setAttribute("data-theme","light");r.style.colorScheme="light";})();`;

/** Doim yorugʻ rejimni qoʻllaydi. */
export function applyTheme(theme?: Theme) {
  void theme;
  const root = document.documentElement;
  root.dataset.theme = "light";
  root.style.colorScheme = "light";
  try {
    localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // localStorage mavjud emas.
  }
  document.cookie = `${THEME_COOKIE}=light; path=/; max-age=31536000; samesite=lax`;
}
