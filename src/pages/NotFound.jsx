import { Link } from 'react-router';

export default function NotFound() {
  return <section className="grid min-h-svh content-center justify-items-start gap-6 bg-obsidian px-(--gutter)"><h1 className="type-section">This road ends here.</h1><p className="type-body max-w-md text-grey">The page you were looking for does not exist.</p><Link className="btn" to="/">Return to the GT</Link></section>;
}
