import '@fontsource-variable/archivo/wdth.css'
import './index.css'
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Home } from './screens/Home'
import { Maker } from './screens/Maker'

// Clubs load separately, so the maker never depends on the club code or its database.
const ClubApp = lazy(() => import('./club/ClubApp'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/make" element={<Maker />} />
        {['/club/*', '/family/*', '/join/*', '/a/*'].map((path) => (
          <Route key={path} path={path} element={<Suspense fallback={<p className="p-4">Loading…</p>}><ClubApp /></Suspense>} />
        ))}
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
