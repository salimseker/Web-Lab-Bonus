import ErrorMessage from './ErrorMessage.jsx';
import Pagination from './Pagination.jsx';
import TaskList from './TaskList.jsx';

// The loading and error states, the list and the page buttons of useTasks.
export default function TaskResults({ tasks, onPageChange }) {
  const { result, error, isLoading, handleStatusChange, handleDelete } = tasks;

  return (
    <>
      <ErrorMessage error={error} />
      {isLoading && <p className="muted">Loading tasks...</p>}

      {result && !isLoading && (
        <>
          <p className="muted">{result.total} task(s)</p>
          <TaskList
            tasks={result.items}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
          <Pagination
            page={result.page}
            limit={result.limit}
            total={result.total}
            onPageChange={onPageChange}
          />
        </>
      )}
    </>
  );
}
