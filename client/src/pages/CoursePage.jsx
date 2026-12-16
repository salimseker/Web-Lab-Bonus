import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { getCourse } from '../api/courses.js';

// First version: shows the course. Its tasks come in a later step.
export default function CoursePage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getCourse(id)
      .then(setCourse)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return <p className="error">{error}</p>;
  }
  if (!course) {
    return <p>Loading course...</p>;
  }

  return (
    <section>
      <h2>
        {course.code}: {course.name}
      </h2>
    </section>
  );
}
