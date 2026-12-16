import { useState } from 'react';
import { Link } from 'react-router';
import { createCourse, deleteCourse } from '../api/courses.js';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_COURSE = { name: '', code: '' };

// Lists the courses and lets the user add and delete them.
export default function CourseManager({ courses, onCreated, onDeleted }) {
  const [course, setCourse] = useState(EMPTY_COURSE);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setCourse((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const created = await createCourse(course);
      setCourse(EMPTY_COURSE);
      onCreated(created);
    } catch (err) {
      setError(err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(courseToDelete) {
    if (!window.confirm(`Delete the course ${courseToDelete.code}?`)) {
      return;
    }
    setError(null);
    try {
      await deleteCourse(courseToDelete.id);
      onDeleted(courseToDelete.id);
    } catch (err) {
      // For example 409: the course still has tasks.
      setError(err);
    }
  }

  return (
    <section>
      <h2>Courses</h2>
      <ul className="course-list">
        {courses.map((item) => (
          <li key={item.id}>
            <Link to={`/courses/${item.id}`}>
              {item.code}: {item.name}
            </Link>
            <button type="button" onClick={() => handleDelete(item)}>
              Delete
            </button>
          </li>
        ))}
      </ul>

      <form className="form" onSubmit={handleSubmit}>
        <h3>Add a course</h3>
        <input name="name" placeholder="Name" aria-label="Course name" value={course.name} onChange={handleChange} />
        <input name="code" placeholder="Code, e.g. WEB101" aria-label="Course code" value={course.code} onChange={handleChange} />
        <button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Add course'}
        </button>
      </form>
      <ErrorMessage error={error} />
    </section>
  );
}
