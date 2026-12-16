import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getCourses } from '../api/courses.js';
import CourseManager from '../components/CourseManager.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskResults from '../components/TaskResults.jsx';
import useTasks from '../hooks/useTasks.js';

const PAGE_SIZE = 5;

const byName = (a, b) => a.name.localeCompare(b.name);

export default function TasksPage() {
  // The filters and the page live in the URL (?status=todo&page=2), so they
  // survive a refresh and can be bookmarked.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const course = searchParams.get('course') ?? '';
  const page = Number(searchParams.get('page') ?? 1);

  const [courses, setCourses] = useState([]);
  const [coursesError, setCoursesError] = useState(null);

  useEffect(() => {
    getCourses().then(setCourses).catch(setCoursesError);
  }, []);

  // Builds new search params from the old ones. An empty value and page 1
  // are removed, so the URL stays short.
  function changeSearchParams(changes) {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value === 1) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    setSearchParams(next);
  }

  const goToPage = (newPage) => changeSearchParams({ page: newPage });
  const tasks = useTasks({ status, course, page, limit: PAGE_SIZE, goToPage });

  // A new filter starts again at page 1.
  function handleFilterChange(changes) {
    changeSearchParams({ ...changes, page: 1 });
  }

  function handleCourseCreated(created) {
    setCourses((previous) => [...previous, created].sort(byName));
  }

  function handleCourseDeleted(id) {
    setCourses((previous) => previous.filter((item) => item.id !== id));
    if (course === id) {
      handleFilterChange({ course: '' });
    }
  }

  return (
    <>
      <section>
        <h2>Tasks</h2>
        <ErrorMessage error={coursesError} />
        <TaskForm courses={courses} onCreated={tasks.handleCreated} />
        <TaskFilters status={status} course={course} courses={courses} onChange={handleFilterChange} />
        <TaskResults tasks={tasks} onPageChange={goToPage} />
      </section>

      <CourseManager
        courses={courses}
        onCreated={handleCourseCreated}
        onDeleted={handleCourseDeleted}
      />
    </>
  );
}
