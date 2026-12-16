import { Link, Route, Routes } from 'react-router';
import CoursePage from './pages/CoursePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import TasksPage from './pages/TasksPage.jsx';

export default function App() {
  return (
    <>
      <header className="header">
        <h1>
          <Link to="/">Study Tracker</Link>
        </h1>
      </header>
      <main className="main">
        <Routes>
          <Route path="/" element={<TasksPage />} />
          <Route path="/courses/:id" element={<CoursePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
