import React from 'react'

const tech = [
  'React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Framer Motion', 'shadcn/ui', 'React Flow', 'Recharts', 'MongoDB'
]

const TechStack: React.FC = () => {
  return (
    <section className="mt-12">
      <h3 className="text-2xl font-semibold">Technology Stack</h3>
      <p className="mt-2 text-gray-600 max-w-2xl">Built with modern web technologies for interactivity, animations, and visualization.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        {tech.map(t => (
          <div key={t} className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm text-gray-700">{t}</div>
        ))}
      </div>
    </section>
  )
}

export default TechStack
