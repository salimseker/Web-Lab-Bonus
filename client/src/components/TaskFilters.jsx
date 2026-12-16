const STATUSES = ['todo', 'doing', 'done'];

// The two filters of the tasks page. An empty value means "all".
export default function TaskFilters({ status, course, courses, onChange }) {
  return (
    <div className="filters">
      <label>
        Status{' '}
        <select value={status} onChange={(event) => onChange({ status: event.target.value })}>
          <option value="">All</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
      <label>
        Course{' '}
        <select value={course} onChange={(event) => onChange({ course: event.target.value })}>
          <option value="">All</option>
          {courses.map((item) => (
            <option key={item.id} value={item.id}>
              {item.code}: {item.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
