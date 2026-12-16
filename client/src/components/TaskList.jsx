import { Link } from 'react-router';

const STATUSES = ['todo', 'doing', 'done'];

// Shows a list of tasks. Used on the tasks page and on the course page.
export default function TaskList({ tasks, onStatusChange, onDelete }) {
  if (tasks.length === 0) {
    return <p className="muted">No tasks found.</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id} className="task">
          <select
            aria-label={`Status of ${task.title}`}
            className={`status status-${task.status}`}
            value={task.status}
            onChange={(event) => onStatusChange(task, event.target.value)}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <span className="task-title">{task.title}</span>
          <Link to={`/courses/${task.course.id}`}>{task.course.code}</Link>
          {/* The API sends an ISO date: the first 10 characters are YYYY-MM-DD. */}
          {task.dueDate && <span className="muted">due {task.dueDate.slice(0, 10)}</span>}
          <button type="button" onClick={() => onDelete(task)}>
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
