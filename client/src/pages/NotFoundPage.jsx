import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section>
      <h2>Page not found</h2>
      <Link to="/">Back to the tasks</Link>
    </section>
  );
}
