import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import WaitingRoom from './pages/WaitingRoom.jsx'
import Brief from './pages/Brief.jsx'
import Investigation from './pages/Investigation.jsx'
import Accusation from './pages/Accusation.jsx'
import Reveal from './pages/Reveal.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/waiting" element={<WaitingRoom />} />
        <Route path="/brief" element={<Brief />} />
        <Route path="/investigation" element={<Investigation />} />
        <Route path="/accusation" element={<Accusation />} />
        <Route path="/reveal" element={<Reveal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
