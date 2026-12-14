import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-sm text-muted-foreground">This page does not exist.</p>
      <Link to="/" className="mt-2 inline-block text-sm text-primary underline">
        Back to the overview
      </Link>
    </div>
  );
}
