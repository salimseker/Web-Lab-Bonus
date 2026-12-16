import { Link } from 'react-router';

// Shows a list of tasks. Used on the tasks page and on the course page.
export default function TaskList({ tasks }) {
  if (tasks.length === 0) {
    return <p className="muted">No tasks found.</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id} className="task">
          <span className={`status status-${task.status}`}>{task.status}</span>
          <span className="task-title">{task.title}</span>
          <Link to={`/courses/${task.course.id}`}>{task.course.code}</Link>
          {/* The API sends an ISO date: the first 10 characters are YYYY-MM-DD. */}
          {task.dueDate && <span className="muted">due {task.dueDate.slice(0, 10)}</span>}
        </li>
      ))}
    </ul>
  );
}
