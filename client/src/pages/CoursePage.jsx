import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { deleteCourse, getCourse } from '../api/courses.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskResults from '../components/TaskResults.jsx';
import useTasks from '../hooks/useTasks.js';

const PAGE_SIZE = 5;

// One course with its tasks: /courses/:id
export default function CoursePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get('page') ?? 1);

  const [course, setCourse] = useState(null);
  const [courseError, setCourseError] = useState(null);

  useEffect(() => {
    setCourse(null);
    setCourseError(null);
    getCourse(id).then(setCourse).catch(setCourseError);
  }, [id]);

  const goToPage = (newPage) => setSearchParams(newPage === 1 ? {} : { page: String(newPage) });
  const tasks = useTasks({ course: id, page, limit: PAGE_SIZE, goToPage });

  async function handleDeleteCourse() {
    if (!window.confirm(`Delete the course ${course.code}?`)) {
      return;
    }
    try {
      await deleteCourse(id);
      navigate('/');
    } catch (err) {
      // For example 409: the course still has tasks.
      setCourseError(err);
    }
  }

  // Without the course (unknown or invalid id) there is nothing else to show.
  if (!course) {
    return (
      <section>
        {courseError ? <ErrorMessage error={courseError} /> : <p className="muted">Loading course...</p>}
        <Link to="/">Back to all tasks</Link>
      </section>
    );
  }

  return (
    <section>
      <Link to="/">Back to all tasks</Link>
      <div className="course-header">
        <h2>
          {course.code}: {course.name}
        </h2>
        <button type="button" onClick={handleDeleteCourse}>
          Delete course
        </button>
      </div>
      <ErrorMessage error={courseError} />

      {/* key: a new, empty form when another course is opened */}
      <TaskForm key={id} fixedCourse={id} onCreated={tasks.handleCreated} />
      <TaskResults tasks={tasks} onPageChange={goToPage} />
    </section>
  );
}
