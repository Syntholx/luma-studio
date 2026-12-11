import { useLocation, useParams } from "react-router-dom";
export { useParams };
export function usePathname() {
  return useLocation().pathname;
}
export function redirect(path: string): never {
  throw new Error("Redirect:" + path);
}
