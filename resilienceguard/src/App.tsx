import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Navbar } from './layouts/Navbar'
import { HomePage } from './pages/HomePage'
import { ArchitecturePage } from './pages/ArchitecturePage'
import { SimulatorPage } from './pages/SimulatorPage'
import { JourneyPage } from './pages/JourneyPage'
import { LaboratoryPage } from './pages/LaboratoryPage'
import { RegionsPage } from './pages/RegionsPage'
import { MonitoringPage } from './pages/MonitoringPage'
import { DatabasePage } from './pages/DatabasePage'
import { GalleryPage } from './pages/GalleryPage'
import { ShowcasePage } from './pages/ShowcasePage'

const pageVariants = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
  exit:    { opacity: 0, y: -10, transition: { duration: 0.2, ease: 'easeIn' } },
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <Routes location={location}>
          <Route path="/"             element={<HomePage />}        />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/simulator"    element={<SimulatorPage />}   />
          <Route path="/journey"      element={<JourneyPage />}     />
          <Route path="/laboratory"   element={<LaboratoryPage />}  />
          <Route path="/regions"      element={<RegionsPage />}     />
          <Route path="/monitoring"   element={<MonitoringPage />}  />
          <Route path="/database"     element={<DatabasePage />}    />
          <Route path="/gallery"      element={<GalleryPage />}     />
          <Route path="/showcase"     element={<ShowcasePage />}    />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <main className="flex-1">
          <AnimatedRoutes />
        </main>
      </div>
    </BrowserRouter>
  )
}
