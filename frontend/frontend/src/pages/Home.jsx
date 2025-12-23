import React, { useEffect, useState, useContext } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Download, Sparkles, Camera, Loader2, Linkedin, Github } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ToastContext } from '../App'

import { profileAPI } from '../services/api'

export default function Home() {
  const [displayText, setDisplayText] = useState('')
  const [profile, setProfile] = useState(null)
  const { isAuthenticated, user } = useAuth()
  const toast = useContext(ToastContext)
  const [uploading, setUploading] = useState(false)

  const fullText = profile?.workType || "Freelance/Fulltime"

  // Fetch profile data
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (isAuthenticated) {
          const res = await profileAPI.get()
          if (res.data && Object.keys(res.data).length > 0) {
            setProfile(res.data)
          } else {
            setProfile({ name: user?.name || 'User', workType: 'User' })
          }
        } else {
          // Public mode - Show sample/default data
          setProfile({
            name: 'Sample User',
            workType: 'Fullstack Developer',
            yearsOfExperience: '0',
            projectsCompleted: '0',
            happyClients: '0',
            awardsWon: '0',
            photoUrl: null
          })
        }
      } catch (error) {
        console.error("Failed to load profile", error)
        setProfile({ name: 'Sample User', workType: 'Fullstack Developer' })
      }
    }
    fetchProfile()
  }, [isAuthenticated, user])

  // Typing animation effect
  useEffect(() => {
    let index = 0
    const interval = setInterval(() => {
      if (index <= fullText.length) {
        setDisplayText(fullText.slice(0, index))
        index++
      } else {
        clearInterval(interval)
      }
    }, 50)
    return () => clearInterval(interval)
  }, [fullText])

  const handleDownloadCV = async () => {
    if (!isAuthenticated) {
      alert("This is a demo portfolio. Please login to view the actual Resume.")
      return
    }

    try {
      const response = await profileAPI.downloadCVPublic()
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${profile?.name || 'Resume'}_CV.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      console.error('Failed to download CV:', error)
      alert('Resume not available for download yet. Please upload your resume in the admin dashboard.')
    }
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await profileAPI.uploadPhoto(formData)
      toast?.success('Photo updated successfully!')
      // Refresh profile data
      if (isAuthenticated) {
        const profileRes = await profileAPI.get()
        setProfile(profileRes.data)
      }
    } catch (err) {
      toast?.error('Failed to upload photo')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background texture */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=1920&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'grayscale(100%)'
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-background/90" />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-32 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="order-2 md:order-1"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6"
              >
                <Sparkles className="w-4 h-4" />
                Hey There!
              </motion.div>

              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4">
                I'm <span className="text-primary">{profile?.name?.split(' ')[0] || 'Denvor'}</span>
              </h1>

              <div className="h-8 mb-6">
                <p className="text-muted text-lg md:text-xl">
                  {displayText}
                  <span className="inline-block w-0.5 h-5 bg-primary ml-1 animate-pulse" />
                </p>
              </div>

              <div className="flex flex-wrap gap-4 mt-8">
                <button
                  onClick={handleDownloadCV}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-background font-semibold rounded-xl hover:bg-primary-hover transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30"
                >
                  <Download className="w-4 h-4" />
                  Download CV
                </button>
                {/* Gmail Button */}
                <a
                  href={isAuthenticated ? `mailto:${profile?.email}` : '#'}
                  onClick={(e) => {
                    if (!isAuthenticated) {
                      e.preventDefault()
                      alert("This is a demo portfolio. Please login to contact the user.")
                    }
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 border border-border text-foreground font-semibold rounded-xl hover:bg-surface transition-all duration-300"
                >
                  <Sparkles className="w-4 h-4" />
                  Gmail
                </a>
                {/* GitHub Button */}
                {profile?.github && (
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 border border-border text-foreground font-semibold rounded-xl hover:bg-surface transition-all duration-300"
                  >
                    <Github className="w-4 h-4" />
                    GitHub
                  </a>
                )}
              </div>

              {/* Social Links */}
              <div className="flex gap-4 mt-8">
                {profile?.linkedin && (
                  <a
                    href={profile.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-surface border border-border rounded-lg text-muted hover:text-primary hover:border-primary transition-all"
                  >
                    <Linkedin className="w-5 h-5" />
                  </a>
                )}
                {profile?.github && (
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-surface border border-border rounded-lg text-muted hover:text-primary hover:border-primary transition-all"
                  >
                    <Github className="w-5 h-5" />
                  </a>
                )}
              </div>
            </motion.div>

            {/* Right Content - Profile Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="order-1 md:order-2 flex justify-center"
            >
              <div className="relative">
                {/* Glow effect */}
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl animate-pulse" />

                {/* Image container */}
                <div className="relative w-64 h-64 md:w-80 md:h-80 lg:w-96 lg:h-96 rounded-2xl overflow-hidden border-2 border-primary/30 animate-float bg-surface shadow-2xl">
                  {profile?.photoUrl ? (
                    <img
                      src={profile.photoUrl.startsWith('data:') || profile.photoUrl.startsWith('http') ? profile.photoUrl : `http://localhost:8000${profile.photoUrl}`}
                      alt={`${profile?.name || 'User'} - Photo`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                      <Sparkles className="w-20 h-20 opacity-20" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/20 to-transparent" />

                  {/* Photo Upload Overlay (only when logged in) */}
                  {isAuthenticated && (
                    <label className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity cursor-pointer group">
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        disabled={uploading}
                      />
                      {uploading ? (
                        <Loader2 className="w-10 h-10 text-white animate-spin" />
                      ) : (
                        <>
                          <Camera className="w-10 h-10 text-white mb-2 group-hover:scale-110 transition-transform" />
                          <span className="text-white text-sm font-medium">Update Photo</span>
                        </>
                      )}
                    </label>
                  )}
                </div>

                {/* Decorative elements */}
                <div className="absolute -top-4 -right-4 w-24 h-24 border-2 border-primary/30 rounded-2xl" />
                <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-primary/20 rounded-xl" />
              </div>
            </motion.div>
          </div>
        </div >
      </section >

      {/* Stats Section */}
      < section className="relative py-16 px-4 border-t border-border" >
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: profile?.yearsOfExperience ? `${profile.yearsOfExperience}+` : '0+', label: 'Years Experience' },
              { value: profile?.projectsCompleted ? `${profile.projectsCompleted}+` : '0+', label: 'Projects Completed' },
              { value: profile?.happyClients ? `${profile.happyClients}+` : '0+', label: 'Happy Clients' },
              { value: profile?.awardsWon ? `${profile.awardsWon}+` : '0+', label: 'Awards Won' }
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="text-center"
              >
                <div className="font-display text-3xl md:text-4xl font-bold text-primary mb-2">
                  {stat.value}
                </div>
                <div className="text-muted text-sm">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section >
    </div >
  )
}
