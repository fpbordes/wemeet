import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import CreatePollPage from './pages/CreatePollPage'
import PollPage from './pages/PollPage'
import PollAdminPage from './pages/PollAdminPage'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/new" element={<CreatePollPage />} />
        <Route path="/p/:token" element={<PollPage />} />
        <Route path="/p/:token/admin/:adminToken" element={<PollAdminPage />} />
      </Routes>
    </div>
  )
}

export default App
