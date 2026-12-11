import { Link } from "react-router-dom";
export default function TestLink({
  href,
  ...props
}: React.ComponentProps<"a">) {
  return <Link to={href ?? "/"} {...props} />;
}
