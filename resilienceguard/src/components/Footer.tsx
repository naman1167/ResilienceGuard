import React from 'react'

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-gray-100 mt-16">
      <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="text-sm text-gray-600">© {new Date().getFullYear()} ResilienceGuard — Distributed Circuit Breaker System</div>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <a href="#" className="hover:underline">Documentation</a>
          <a href="#" className="hover:underline">Source</a>
          <a href="#" className="hover:underline">Contact</a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
