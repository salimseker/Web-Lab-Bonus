import { useState } from 'react';
import { createTask } from '../api/tasks.js';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_TASK = { title: '', course: '', dueDate: '' };

// Form to add a task. "fixedCourse" is used on a course page, where the
// course is already known and no select is shown.
export default function TaskForm({ courses, fixedCourse, onCreated }) {
  const [task, setTask] = useState({ ...EMPTY_TASK, course: fixedCourse ?? '' });
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setTask((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      // Empty inputs are not sent: no course gives "Course is required"
      // from the server, and no date means "no due date".
      await createTask({
        ...task,
        course: task.course || undefined,
        dueDate: task.dueDate || undefined,
      });
      setTask((previous) => ({ ...previous, title: '', dueDate: '' }));
      onCreated();
    } catch (err) {
      setError(err);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h3>Add a task</h3>
      <input name="title" placeholder="Title" aria-label="Title" value={task.title} onChange={handleChange} />
      {!fixedCourse && (
        <select name="course" aria-label="Course of the task" value={task.course} onChange={handleChange}>
          <option value="">Choose a course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code}: {course.name}
            </option>
          ))}
        </select>
      )}
      <input name="dueDate" type="date" aria-label="Due date" value={task.dueDate} onChange={handleChange} />
      <button type="submit" disabled={isSaving}>
        {isSaving ? 'Saving...' : 'Add task'}
      </button>
      <ErrorMessage error={error} />
    </form>
  );
}
