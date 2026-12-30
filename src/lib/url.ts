/**
 * 将站内以 "/" 开头的根路径拼接为带 Astro BASE_URL 前缀的安全 URL。
 * 兼容根站点 ("/") 与 GitHub Pages 项目子路径 ("/<repo>/")。
 */
export function withBase(path: string): string {
  const rawBase = import.meta.env.BASE_URL || '/';
  const base = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}
