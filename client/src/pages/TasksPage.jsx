import { useEffect, useState } from 'react';
import { getTasks } from '../api/tasks.js';

// First version: shows the first page of tasks. Filters come next.
export default function TasksPage() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getTasks()
      .then(setResult)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <p className="error">{error}</p>;
  }
  if (!result) {
    return <p>Loading tasks...</p>;
  }

  return (
    <section>
      <h2>Tasks ({result.total})</h2>
      <ul>
        {result.items.map((task) => (
          <li key={task.id}>
            {task.title} ({task.course.code}, {task.status})
          </li>
        ))}
      </ul>
    </section>
  );
}
