import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getCourses } from '../api/courses.js';
import { deleteTask, getTasks, updateTask } from '../api/tasks.js';
import CourseManager from '../components/CourseManager.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Pagination from '../components/Pagination.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';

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
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Increased after a change, so that the effect below loads the tasks again.
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    getCourses().then(setCourses).catch(setError);
  }, []);

  useEffect(() => {
    // If the filters change again before the answer arrives, the old
    // answer is ignored.
    let isCurrent = true;
    setIsLoading(true);
    setError(null);

    getTasks({ status, course, page, limit: PAGE_SIZE })
      .then((data) => isCurrent && setResult(data))
      .catch((err) => isCurrent && setError(err))
      .finally(() => isCurrent && setIsLoading(false));

    return () => {
      isCurrent = false;
    };
  }, [status, course, page, reloadCount]);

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

  function reloadTasks() {
    setReloadCount((count) => count + 1);
  }

  // A new filter starts again at page 1.
  function handleFilterChange(changes) {
    changeSearchParams({ ...changes, page: 1 });
  }

  // The newest task is shown first, so after adding one we go to page 1.
  function handleTaskCreated() {
    if (page === 1) {
      reloadTasks();
    } else {
      changeSearchParams({ page: 1 });
    }
  }

  async function handleStatusChange(task, newStatus) {
    try {
      const updated = await updateTask(task.id, { status: newStatus });
      if (status) {
        // The task may not match the status filter anymore.
        reloadTasks();
      } else {
        setResult((previous) => ({
          ...previous,
          items: previous.items.map((item) => (item.id === updated.id ? updated : item)),
        }));
      }
    } catch (err) {
      setError(err);
    }
  }

  async function handleDeleteTask(task) {
    if (!window.confirm(`Delete the task "${task.title}"?`)) {
      return;
    }
    try {
      await deleteTask(task.id);
      const wasLastOnPage = result.items.length === 1 && page > 1;
      if (wasLastOnPage) {
        changeSearchParams({ page: page - 1 });
      } else {
        reloadTasks();
      }
    } catch (err) {
      setError(err);
    }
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
        <TaskForm courses={courses} onCreated={handleTaskCreated} />
        <TaskFilters status={status} course={course} courses={courses} onChange={handleFilterChange} />

        <ErrorMessage error={error} />
        {isLoading && <p className="muted">Loading tasks...</p>}

        {result && !isLoading && (
          <>
            <p className="muted">{result.total} task(s)</p>
            <TaskList
              tasks={result.items}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteTask}
            />
            <Pagination
              page={result.page}
              limit={result.limit}
              total={result.total}
              onPageChange={(newPage) => changeSearchParams({ page: newPage })}
            />
          </>
        )}
      </section>

      <CourseManager
        courses={courses}
        onCreated={handleCourseCreated}
        onDeleted={handleCourseDeleted}
      />
    </>
  );
}
