import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, User, LogOut, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

import { profileAPI } from '../services/api'

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (isAuthenticated) {
          const res = await profileAPI.get()
          if (res.data && Object.keys(res.data).length > 0) {
            setProfile(res.data)
          } else {
            setProfile({ name: user?.name || 'User' })
          }
        } else {
          // Public mode - Show generic title
          setProfile({ name: 'Portfolio' })
        }
      } catch (error) {
        console.error("Failed to load profile", error)
        setProfile({ name: 'Portfolio' })
      }
    }
    fetchProfile()
  }, [isAuthenticated, user])

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setIsOpen(false)
  }, [location])

  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/about', label: 'About Me' },
    { path: '/projects', label: 'Experiences' },
    { path: '/contact', label: 'Contact Me' }
  ]

  const isActive = (path) => location.pathname === path

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-background/95 backdrop-blur-md shadow-lg shadow-black/20' : 'bg-transparent'
      }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link
            to="/"
            className="font-display text-2xl font-bold text-foreground hover:text-primary transition-colors"
          >
            {profile?.name?.split(' ')[0] || 'My Portfolio'}
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${isActive(link.path)
                  ? 'text-primary'
                  : 'text-muted hover:text-foreground hover:bg-surface'
                  }`}
              >
                {link.label}
              </Link>
            ))}

            {/* Auth Buttons */}
            {isAuthenticated ? (
              <div className="flex items-center ml-4 space-x-2">
                <Link
                  to="/admin"
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-foreground bg-surface hover:bg-surface-hover rounded-lg transition-all"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/10 rounded-lg transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-4 flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-background bg-primary hover:bg-primary-hover rounded-xl transition-all duration-200 shadow-lg shadow-primary/25"
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-lg text-foreground hover:bg-surface transition-colors"
            aria-label="Toggle menu"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        <div className={`md:hidden transition-all duration-300 overflow-hidden ${isOpen ? 'max-h-96 pb-4' : 'max-h-0'
          }`}>
          <div className="flex flex-col space-y-1 pt-2">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${isActive(link.path)
                  ? 'text-primary bg-primary/10'
                  : 'text-muted hover:text-foreground hover:bg-surface'
                  }`}
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated ? (
              <>
                <Link
                  to="/admin"
                  className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-foreground hover:bg-surface rounded-lg transition-all"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-danger hover:bg-danger/10 rounded-lg transition-all text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 mx-4 mt-2 px-5 py-3 text-sm font-medium text-background bg-primary hover:bg-primary-hover rounded-xl transition-all"
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
