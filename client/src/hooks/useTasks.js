import { useEffect, useState } from 'react';
import { deleteTask, getTasks, updateTask } from '../api/tasks.js';

// Loads one page of tasks and offers the actions on them. Used by the tasks
// page and by the course page. "goToPage" changes the page in the URL.
export default function useTasks({ status, course, page, limit, goToPage }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Increased after a change, so that the effect loads the tasks again.
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the filters change again before the answer arrives, the old
    // answer is ignored.
    let isCurrent = true;
    setIsLoading(true);
    setError(null);

    getTasks({ status, course, page, limit })
      .then((data) => isCurrent && setResult(data))
      .catch((err) => isCurrent && setError(err))
      .finally(() => isCurrent && setIsLoading(false));

    return () => {
      isCurrent = false;
    };
  }, [status, course, page, limit, reloadCount]);

  function reload() {
    setReloadCount((count) => count + 1);
  }

  // The newest task is shown first, so after adding one we go to page 1.
  function handleCreated() {
    if (page === 1) {
      reload();
    } else {
      goToPage(1);
    }
  }

  async function handleStatusChange(task, newStatus) {
    try {
      const updated = await updateTask(task.id, { status: newStatus });
      if (status) {
        // The task may not match the status filter anymore.
        reload();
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

  async function handleDelete(task) {
    if (!window.confirm(`Delete the task "${task.title}"?`)) {
      return;
    }
    try {
      await deleteTask(task.id);
      const wasLastOnPage = result.items.length === 1 && page > 1;
      if (wasLastOnPage) {
        goToPage(page - 1);
      } else {
        reload();
      }
    } catch (err) {
      setError(err);
    }
  }

  return { result, error, isLoading, handleCreated, handleStatusChange, handleDelete };
}
