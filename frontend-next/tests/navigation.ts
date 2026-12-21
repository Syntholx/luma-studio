import { useLocation, useParams } from "react-router-dom";
import { vi } from "vitest";

export const replace = vi.fn();

export { useParams };
export function usePathname() {
  return useLocation().pathname;
}
export function useSearchParams() {
  return new URLSearchParams(useLocation().search);
}
export function redirect(path: string): never {
  throw new Error("Redirect:" + path);
}
export function useRouter() {
  return { replace };
}
