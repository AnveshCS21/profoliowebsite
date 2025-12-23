import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Loader2, AlertCircle, ChevronLeft, ChevronRight, Github, ExternalLink, Linkedin, Mail } from 'lucide-react'
import ProjectCard from '../components/ProjectCard'
import { projectsAPI, profileAPI } from '../services/api'

import { useAuth } from '../context/AuthContext'

export default function Projects() {
  const { isAuthenticated } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [profile, setProfile] = useState(null)

  // Fetch profile for social links
  useEffect(() => {
    const fetchProfile = async () => {
      if (isAuthenticated) {
        try {
          const res = await profileAPI.get()
          setProfile(res.data)
        } catch (error) {
          console.error("Failed to fetch profile", error)
        }
      }
    }
    fetchProfile()
  }, [isAuthenticated])

  const [useStaticData, setUseStaticData] = useState(false)

  // Static fallback data
  const staticProjects = [
    {
      id: 1,
      title: 'Behance Portfolio',
      description: 'Creative portfolio showcase featuring UI/UX designs and digital artwork',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&h=400&fit=crop',
      tags: ['UI/UX', 'Design', 'Behance'],
      liveUrl: 'https://www.behance.net/denvor',
      views: 1234
    },
    {
      id: 2,
      title: 'GitHub Projects',
      description: 'Open source contributions and personal development projects',
      image: 'https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=600&h=400&fit=crop',
      tags: ['Code', 'GitHub', 'Open Source'],
      githubUrl: 'https://github.com/Denvor',
      views: 856
    },
    {
      id: 3,
      title: 'Pinterest Inspiration',
      description: 'Curated collection of design inspiration and creative ideas',
      image: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=600&h=400&fit=crop',
      tags: ['Inspiration', 'Design', 'Pinterest'],
      liveUrl: 'https://www.pinterest.com/Denvor',
      views: 2341
    },
    {
      id: 4,
      title: 'E-Commerce Dashboard',
      description: 'Modern admin dashboard for managing online store operations',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=400&fit=crop',
      tags: ['React', 'Dashboard', 'UI'],
      liveUrl: '#',
      githubUrl: '#',
      views: 567
    },
    {
      id: 5,
      title: 'Mobile App UI Kit',
      description: 'Comprehensive UI kit for mobile application development',
      image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&h=400&fit=crop',
      tags: ['Mobile', 'UI Kit', 'Figma'],
      liveUrl: '#',
      views: 1892
    },
    {
      id: 6,
      title: 'Brand Identity Design',
      description: 'Complete brand identity package including logo and guidelines',
      image: 'https://images.unsplash.com/photo-1626785774625-ddcddc3445e9?w=600&h=400&fit=crop',
      tags: ['Branding', 'Logo', 'Identity'],
      liveUrl: '#',
      views: 723
    }
  ]

  // External platform links
  const platforms = [
    {
      name: 'LINKEDIN',
      icon: Linkedin,
      url: profile?.linkedin,
      color: 'bg-blue-700'
    },
    {
      name: 'GITHUB',
      icon: Github,
      url: profile?.github,
      color: 'bg-gray-800'
    },
    {
      name: 'GMAIL',
      icon: Mail,
      url: profile?.email ? `mailto:${profile.email}` : null,
      color: 'bg-red-600'
    }
  ]

  // Fetch projects from API
  useEffect(() => {
    const fetchProjects = async () => {
      // If not authenticated, use sample data immediately
      if (!isAuthenticated) {
        setProjects(staticProjects)
        setTotalPages(1)
        setUseStaticData(true)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        const response = await projectsAPI.getAll(currentPage, 6)
        const data = response.data

        setProjects(data.projects || [])
        setTotalPages(data.totalPages || 1)
        setUseStaticData(false)
      } catch (err) {
        console.error('Failed to fetch projects:', err)
        // Use static data as fallback
        setProjects(staticProjects)
        setTotalPages(1)
        setUseStaticData(true)
      } finally {
        setLoading(false)
      }
    }

    fetchProjects()
    fetchProjects()
  }, [currentPage, isAuthenticated])

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">
            Experiences
          </h1>
          <div className="w-24 h-1 bg-primary mx-auto rounded-full" />
        </motion.div>

        {/* Platform Links */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <div className="flex flex-wrap gap-4 justify-center">
            {platforms.map((platform) => (
              <a
                key={platform.name}
                href={isAuthenticated && platform.url ? platform.url : '#'}
                onClick={(e) => {
                  if (!isAuthenticated) {
                    e.preventDefault()
                    alert("This is a demo portfolio. Please login to view contact details.")
                  } else if (!platform.url) {
                    e.preventDefault()
                    alert(`${platform.name} link not provided.`)
                  }
                }}
                target={isAuthenticated && platform.url ? "_blank" : undefined}
                rel={isAuthenticated && platform.url ? "noopener noreferrer" : undefined}
                className={`flex items-center gap-3 px-6 py-3 ${platform.color} text-white rounded-xl hover:opacity-90 transition-all duration-200 hover:-translate-y-1`}
              >
                {typeof platform.icon === 'string' ? (
                  <span className="font-bold text-lg">{platform.icon}</span>
                ) : (
                  <platform.icon className="w-5 h-5" />
                )}
                <span className="font-medium">{platform.name}</span>
                <ExternalLink className="w-4 h-4 opacity-70" />
              </a>
            ))}
          </div>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
            <p className="text-muted">Loading projects...</p>
          </div>
        )}

        {/* Error State */}
        {error && !useStaticData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="p-4 bg-danger/10 rounded-full mb-4">
              <AlertCircle className="w-12 h-12 text-danger" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">Failed to load projects</h3>
            <p className="text-muted mb-4">{error}</p>
            <button
              onClick={() => setCurrentPage(1)}
              className="px-6 py-2 bg-primary text-background rounded-xl hover:bg-primary-hover transition-colors"
            >
              Try Again
            </button>
          </motion.div>
        )}

        {/* Projects Grid */}
        {!loading && (projects || []).length > 0 && (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {(projects || []).map((project, index) => (
                <ProjectCard key={project.id || index} project={project} index={index} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && !useStaticData && (
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-xl bg-surface border border-border hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-1">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => handlePageChange(i + 1)}
                      className={`w-10 h-10 rounded-xl font-medium transition-all ${currentPage === i + 1
                        ? 'bg-primary text-background'
                        : 'bg-surface hover:bg-surface-hover text-foreground border border-border'
                        }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-xl bg-surface border border-border hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Pagination dots for static data */}
            {useStaticData && (
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4].map((dot) => (
                  <button
                    key={dot}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${dot === 1 ? 'bg-primary' : 'bg-border hover:bg-muted'
                      }`}
                    aria-label={`Page ${dot}`}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {!loading && (projects || []).length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted text-lg">No projects found.</p>
          </div>
        )}
      </div>
    </div>
  )
}
