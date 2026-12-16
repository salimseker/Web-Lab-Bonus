import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getCourses } from '../api/courses.js';
import { getTasks } from '../api/tasks.js';
import Pagination from '../components/Pagination.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskList from '../components/TaskList.jsx';

const PAGE_SIZE = 5;

export default function TasksPage() {
  // The filters and the page live in the URL (?status=todo&page=2), so they
  // survive a refresh and can be bookmarked.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const course = searchParams.get('course') ?? '';
  const page = Number(searchParams.get('page') ?? 1);

  const [courses, setCourses] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    // If the filters change again before the answer arrives, the old
    // answer is ignored.
    let isCurrent = true;
    setIsLoading(true);
    setError('');

    getTasks({ status, course, page, limit: PAGE_SIZE })
      .then((data) => isCurrent && setResult(data))
      .catch((err) => isCurrent && setError(err.message))
      .finally(() => isCurrent && setIsLoading(false));

    return () => {
      isCurrent = false;
    };
  }, [status, course, page]);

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

  // A new filter starts again at page 1.
  function handleFilterChange(changes) {
    changeSearchParams({ ...changes, page: 1 });
  }

  return (
    <section>
      <h2>Tasks</h2>
      <TaskFilters status={status} course={course} courses={courses} onChange={handleFilterChange} />

      {error && <p className="error">{error}</p>}
      {isLoading && <p className="muted">Loading tasks...</p>}

      {result && !isLoading && !error && (
        <>
          <p className="muted">{result.total} task(s)</p>
          <TaskList tasks={result.items} />
          <Pagination
            page={result.page}
            limit={result.limit}
            total={result.total}
            onPageChange={(newPage) => changeSearchParams({ page: newPage })}
          />
        </>
      )}
    </section>
  );
}
