import React, { useState, useEffect, useContext } from 'react'
import { motion } from 'framer-motion'
import {
  Plus, Edit, Trash2, Upload, BarChart, Eye, FolderOpen,
  MessageSquare, Loader2, X, Save, Image, Link as LinkIcon,
  Archive, RefreshCw, User, FileText
}
  from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { projectsAPI, dashboardAPI, profileAPI, contactAPI } from '../services/api'

import { ToastContext } from '../App'

export default function AdminDashboard() {
  const { user } = useAuth()
  const toast = useContext(ToastContext)

  const [activeTab, setActiveTab] = useState('overview')
  const [projects, setProjects] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [bulkModalOpen, setBulkModalOpen] = useState(false)

  // Project form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image: '',
    liveUrl: '',
    githubUrl: '',
    tags: ''
  })

  // Profile state
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    bio: '',
    phone: '',
    skills: '',
    linkedin: '',
    workType: 'Freelance',
    yearsOfExperience: '',
    projectsCompleted: '',
    happyClients: '',
    awardsWon: '',
    photoUrl: '',
    projects: []
  })
  const [messages, setMessages] = useState([])
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  // Fetch dashboard data
  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      // 1. Fetch projects
      const projectsRes = await projectsAPI.getAll(1, 100)
      const fetchedProjects = projectsRes.data?.projects || []
      setProjects(fetchedProjects)

      // 2. Fetch profile
      try {
        const profileRes = await profileAPI.get()
        if (profileRes.data) {
          setProfile({
            name: profileRes.data.name || '',
            email: profileRes.data.email || '',
            bio: profileRes.data.bio || '',
            phone: profileRes.data.phone || '',
            linkedin: profileRes.data.linkedin || '',
            workType: profileRes.data.workType || 'Freelance',
            yearsOfExperience: profileRes.data.yearsOfExperience || '',
            projectsCompleted: profileRes.data.projectsCompleted || '',
            happyClients: profileRes.data.happyClients || '',
            awardsWon: profileRes.data.awardsWon || '',
            photoUrl: profileRes.data.photoUrl || '',
            projects: profileRes.data.projects || [],
            skills: Array.isArray(profileRes.data.skills)
              ? profileRes.data.skills.join(', ')
              : (profileRes.data.skills || '')
          })
          if (profileRes.data.photoUrl) {
            const url = profileRes.data.photoUrl
            setPhotoPreview(url.startsWith('data:') || url.startsWith('http') ? url : `http://localhost:8000${url}`)
          }
        }
      } catch (e) {
        console.error("Profile load failed", e)
      }

      // 3. Fetch messages
      let fetchedMessages = []
      try {
        const messagesRes = await contactAPI.getAll()
        fetchedMessages = messagesRes.data || []
        setMessages(fetchedMessages)
      } catch (e) {
        console.error("Messages load failed", e)
      }

      // 4. Fetch stats via GraphQL
      try {
        const statsRes = await dashboardAPI.getStats()
        const gStats = statsRes.data?.data?.dashboardStats
        if (gStats) {
          setStats(gStats)
        } else {
          throw new Error('No stats in GraphQL response')
        }
      } catch (e) {
        console.warn('Dashboard stats fallback:', e)
        setStats({
          totalProjects: fetchedProjects.length,
          totalViews: fetchedProjects.reduce((sum, p) => sum + (p.views || 0), 0),
          totalContacts: fetchedMessages.length
        })
      }
    } catch (err) {
      console.error('Failed to fetch data:', err)
      toast?.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  // Open modal for adding/editing project
  const openModal = (project = null) => {
    if (project) {
      setEditingProject(project)
      setFormData({
        title: project.title || '',
        description: project.description || '',
        image: project.image || '',
        liveUrl: project.liveUrl || '',
        githubUrl: project.githubUrl || '',
        tags: (project.tags || []).join(', ')
      })
    } else {
      setEditingProject(null)
      setFormData({
        title: '',
        description: '',
        image: '',
        liveUrl: '',
        githubUrl: '',
        tags: ''
      })
    }
    setModalOpen(true)
  }

  // Save project
  const handleSave = async (e) => {
    e.preventDefault()

    const projectData = {
      ...formData,
      tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean)
    }

    try {
      if (editingProject) {
        await projectsAPI.update(editingProject.id, projectData)
        toast?.success('Project updated successfully')
      } else {
        await projectsAPI.create(projectData)
        toast?.success('Project created successfully')
      }
      setModalOpen(false)
      fetchData()
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Failed to save project')
    }
  }

  // Delete project
  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this project?')) return

    try {
      await projectsAPI.delete(id)
      toast?.success('Project deleted successfully')
      fetchData()
    } catch (err) {
      toast?.error('Failed to delete project')
    }
  }

  // Soft delete project
  const handleSoftDelete = async (id) => {
    try {
      await projectsAPI.softDelete(id)
      toast?.success('Project archived successfully')
      fetchData()
    } catch (err) {
      toast?.error('Failed to archive project')
    }
  }

  // Bulk upload projects
  const handleBulkUpload = async (e) => {
    e.preventDefault()
    const fileInput = e.target.querySelector('input[type="file"]')
    const file = fileInput?.files?.[0]

    if (!file) {
      toast?.error('Please select a file')
      return
    }

    try {
      const text = await file.text()
      const projects = JSON.parse(text)
      await projectsAPI.bulkUpload({ projects })
      toast?.success(`${projects.length} projects uploaded successfully`)
      setBulkModalOpen(false)
      fetchData()
    } catch (err) {
      toast?.error('Failed to parse or upload file')
    }
  }

  // Handle Profile Update
  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    try {
      // Upload photo if selected
      if (photoFile) {
        const photoFormData = new FormData()
        photoFormData.append('file', photoFile)
        const photoRes = await profileAPI.uploadPhoto(photoFormData)
        if (photoRes.data?.photoUrl) {
          const url = photoRes.data.photoUrl
          setPhotoPreview(url.startsWith('data:') || url.startsWith('http') ? url : `http://localhost:8000${url}`)
        }
      }

      // Update profile data
      const dataToSend = {
        ...profile,
        skills: profile.skills.split(',').map(s => s.trim()).filter(Boolean),
        yearsOfExperience: profile.yearsOfExperience ? parseInt(profile.yearsOfExperience) : 0,
        projectsCompleted: profile.projectsCompleted ? parseInt(profile.projectsCompleted) : 0,
        happyClients: profile.happyClients ? parseInt(profile.happyClients) : 0,
        awardsWon: profile.awardsWon ? parseInt(profile.awardsWon) : 0
      }
      await profileAPI.update(dataToSend)
      toast?.success('Profile updated successfully')

      // Clear photo file input after successful save
      setPhotoFile(null)
      const photoInput = document.getElementById('photo-upload')
      if (photoInput) photoInput.value = ''
    } catch (err) {
      toast?.error('Failed to update profile')
    }
  }

  // Handle Photo Selection
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setPhotoFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle Delete Message
  const handleDeleteMessage = async (id) => {
    if (!confirm('Are you sure you want to delete this message?')) return
    try {
      await contactAPI.delete(id)
      toast?.success('Message deleted successfully')
      // Refresh messages
      const res = await contactAPI.getAll()
      setMessages(res.data || [])
      // Refresh stats
      fetchData()
    } catch (err) {
      toast?.error('Failed to delete message')
    }
  }

  // Handle Resume Upload
  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    try {
      setLoading(true)
      const res = await profileAPI.uploadResume(formData)
      const data = res.data.data
      setProfile(prev => ({
        ...prev,
        ...data,
        skills: Array.isArray(data.skills) ? data.skills.join(', ') : (data.skills || ''),
        linkedin: data.linkedin || prev.linkedin,
        yearsOfExperience: data.yearsOfExperience || prev.yearsOfExperience,
        projectsCompleted: data.projectsCompleted || prev.projectsCompleted,
        happyClients: data.happyClients || prev.happyClients,
        awardsWon: data.awardsWon || prev.awardsWon
      }))
      toast?.success('Resume parsed and profile updated!')
    } catch (err) {
      toast?.error('Failed to parse resume')
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart },
    { id: 'projects', label: 'Projects', icon: FolderOpen },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'profile', label: 'Profile', icon: User }
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <p className="text-muted">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted mt-1">Welcome back, {user?.name || 'Admin'}!</p>
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-xl hover:bg-surface-hover transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                ? 'bg-primary text-background'
                : 'bg-surface text-muted hover:text-foreground hover:bg-surface-hover'
                }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <div
              onClick={() => setActiveTab('projects')}
              className="bg-surface border border-border rounded-2xl p-6 cursor-pointer hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-xl group-hover:bg-primary/20 transition-colors">
                  <FolderOpen className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-muted text-sm">Total Projects</p>
                  <p className="font-display text-3xl font-bold text-foreground">
                    {stats?.totalProjects || projects.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-success/10 rounded-xl">
                  <Eye className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-muted text-sm">Total Views</p>
                  <p className="font-display text-3xl font-bold text-foreground">
                    {stats?.totalViews || 0}
                  </p>
                </div>
              </div>
            </div>

            <div
              onClick={() => setActiveTab('messages')}
              className="bg-surface border border-border rounded-2xl p-6 cursor-pointer hover:border-warning/50 transition-colors group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-warning/10 rounded-xl group-hover:bg-warning/20 transition-colors">
                  <MessageSquare className="w-6 h-6 text-warning" />
                </div>
                <div>
                  <p className="text-muted text-sm">Contact Messages</p>
                  <p className="font-display text-3xl font-bold text-foreground">
                    {messages.length || stats?.totalContacts || 0}
                  </p>
                </div>
              </div>
            </div>
            {/* Graph Section */}
            <div className="md:col-span-2 lg:col-span-3 bg-surface border border-border rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Analytics Overview</h3>
                  <p className="text-muted text-sm">Profile views and engagement over the last 7 days</p>
                </div>
              </div>

              {/* Simple SVG Line Chart */}
              <div className="h-64 w-full flex items-end gap-2">
                {[45, 60, 75, 50, 80, 95, 110].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
                    <div className="relative w-full h-full flex items-end justify-center">
                      <div
                        className="w-full bg-primary/20 rounded-t-lg transition-all duration-500 group-hover:bg-primary/40 relative"
                        style={{ height: `${h}%` }}
                      >
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-surface border border-border px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity text-xs font-bold pointer-events-none whitespace-nowrap z-10">
                          {h * 12} Views
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-muted">
                      {new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Messages Tab */}
        {activeTab === 'messages' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Contact Messages</h2>
              <span className="text-sm text-muted">{messages.length} messages</span>
            </div>

            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="bg-surface border border-border rounded-2xl p-12 text-center">
                  <MessageSquare className="w-12 h-12 text-muted mx-auto mb-4" />
                  <p className="text-muted">No messages yet.</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className="bg-surface border border-border rounded-2xl p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-semibold text-foreground">{msg.name}</h3>
                        <a href={`mailto:${msg.email}`} className="text-sm text-primary hover:underline">{msg.email}</a>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-muted">
                          {msg.createdAt ? new Date(msg.createdAt).toLocaleDateString() : ''}
                        </span>
                        <button
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-foreground bg-background/50 p-4 rounded-xl whitespace-pre-wrap">
                      {msg.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Actions */}
            <div className="flex flex-wrap gap-3 mb-6">
              <button
                onClick={() => openModal()}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-background font-medium rounded-xl hover:bg-primary-hover transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Project
              </button>
              <button
                onClick={() => setBulkModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-surface border border-border text-foreground font-medium rounded-xl hover:bg-surface-hover transition-colors"
              >
                <Upload className="w-4 h-4" />
                Bulk Upload
              </button>
            </div>

            {/* Projects Table */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-6 py-4 text-sm font-medium text-muted">Project</th>
                      <th className="text-left px-6 py-4 text-sm font-medium text-muted hidden md:table-cell">Views</th>
                      <th className="text-left px-6 py-4 text-sm font-medium text-muted hidden lg:table-cell">Tags</th>
                      <th className="text-right px-6 py-4 text-sm font-medium text-muted">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(projects || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-muted">
                          No projects found. Add your first project!
                        </td>
                      </tr>
                    ) : (
                      (projects || []).map((project) => (
                        <tr key={project.id} className="border-b border-border last:border-0 hover:bg-background/50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={project.image || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=100'}
                                alt={project.title}
                                className="w-12 h-12 rounded-lg object-cover"
                              />
                              <div>
                                <p className="font-medium text-foreground">{project.title}</p>
                                <p className="text-sm text-muted truncate max-w-xs">{project.description}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 hidden md:table-cell">
                            <span className="text-muted">{project.views || 0}</span>
                          </td>
                          <td className="px-6 py-4 hidden lg:table-cell">
                            <div className="flex flex-wrap gap-1">
                              {(project.tags || []).slice(0, 2).map((tag, i) => (
                                <span key={i} className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openModal(project)}
                                className="p-2 text-muted hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleSoftDelete(project.id)}
                                className="p-2 text-muted hover:text-warning hover:bg-warning/10 rounded-lg transition-colors"
                                title="Archive"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(project.id)}
                                className="p-2 text-muted hover:text-danger hover:bg-danger/10 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl">
            <div className="bg-surface border border-border rounded-2xl p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-foreground">Personal Details</h2>
                  <p className="text-muted text-sm mt-1">Manage your personal information</p>
                </div>
                <div className="relative">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeUpload}
                    className="hidden"
                    id="resume-upload"
                  />
                  <label
                    htmlFor="resume-upload"
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary/10 text-primary font-medium rounded-xl hover:bg-primary/20 transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    Auto-fill from Resume
                  </label>
                </div>
              </div>

              <form onSubmit={handleProfileUpdate} className="space-y-6">
                {/* Profile Photo Upload */}
                <div className="flex items-center gap-6 pb-6 border-b border-border">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-background border-2 border-border">
                      {photoPreview ? (
                        <img src={photoPreview} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted">
                          <User className="w-10 h-10" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-foreground mb-2">Profile Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                      id="photo-upload"
                    />
                    <label
                      htmlFor="photo-upload"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-background border border-border text-foreground rounded-xl hover:bg-surface-hover transition-colors cursor-pointer"
                    >
                      <Image className="w-4 h-4" />
                      Choose Photo
                    </label>
                    <p className="text-xs text-muted mt-2">JPG, PNG or GIF (max 5MB)</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Full Name</label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={e => setProfile({ ...profile, name: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={e => setProfile({ ...profile, email: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Phone</label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={e => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Skills (comma separated)</label>
                    <input
                      type="text"
                      value={profile.skills}
                      onChange={e => setProfile({ ...profile, skills: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">LinkedIn URL</label>
                    <input
                      type="url"
                      value={profile.linkedin}
                      onChange={e => setProfile({ ...profile, linkedin: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Work Type</label>
                    <select
                      value={profile.workType}
                      onChange={e => setProfile({ ...profile, workType: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="Freelance">Freelance</option>
                      <option value="Fulltime">Fulltime</option>
                      <option value="Freelance/Fulltime">Freelance/Fulltime</option>
                      <option value="Contract">Contract</option>
                      <option value="Part-time">Part-time</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Bio</label>
                    <textarea
                      value={profile.bio}
                      onChange={e => setProfile({ ...profile, bio: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                    />
                  </div>
                </div>

                {/* Stats for Home Page */}
                <div className="pt-6 mt-6 border-t border-border">
                  <h3 className="text-sm font-semibold text-foreground mb-4">Home Page Statistics</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5">Years Experience</label>
                      <input
                        type="number"
                        value={profile.yearsOfExperience}
                        onChange={e => setProfile({ ...profile, yearsOfExperience: e.target.value })}
                        placeholder="12"
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5">Projects Completed</label>
                      <input
                        type="number"
                        value={profile.projectsCompleted}
                        onChange={e => setProfile({ ...profile, projectsCompleted: e.target.value })}
                        placeholder="100"
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5">Happy Clients</label>
                      <input
                        type="number"
                        value={profile.happyClients}
                        onChange={e => setProfile({ ...profile, happyClients: e.target.value })}
                        placeholder="50"
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5">Awards Won</label>
                      <input
                        type="number"
                        value={profile.awardsWon}
                        onChange={e => setProfile({ ...profile, awardsWon: e.target.value })}
                        placeholder="10"
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                  </div>
                </div>

                {/* Resume Projects Section */}
                <div className="pt-6 mt-6 border-t border-border">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-primary" />
                      Featured Projects (from Resume)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setProfile({
                        ...profile,
                        projects: [...(profile.projects || []), { title: '', description: '' }]
                      })}
                      className="text-xs font-medium text-primary hover:text-primary-hover flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Project
                    </button>
                  </div>

                  <div className="space-y-4">
                    {(profile.projects || []).map((proj, idx) => (
                      <div key={idx} className="p-4 bg-surface-hover rounded-xl border border-border relative group">
                        <button
                          type="button"
                          onClick={() => {
                            const newProjects = [...profile.projects]
                            newProjects.splice(idx, 1)
                            setProfile({ ...profile, projects: newProjects })
                          }}
                          className="absolute top-2 right-2 p-1 text-muted hover:text-danger opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="grid gap-3">
                          <input
                            type="text"
                            placeholder="Project Title"
                            value={proj.title}
                            onChange={(e) => {
                              const newProjects = [...profile.projects]
                              newProjects[idx].title = e.target.value
                              setProfile({ ...profile, projects: newProjects })
                            }}
                            className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                          <textarea
                            placeholder="Project Description"
                            value={proj.description}
                            onChange={(e) => {
                              const newProjects = [...profile.projects]
                              newProjects[idx].description = e.target.value
                              setProfile({ ...profile, projects: newProjects })
                            }}
                            rows={2}
                            className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                          />
                        </div>
                      </div>
                    ))}
                    {(!profile.projects || profile.projects.length === 0) && (
                      <p className="text-xs text-muted italic">No projects added yet. Use 'Auto-fill from Resume' or add manually.</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-6 border-t border-border">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-8 py-3 bg-primary text-background font-bold rounded-xl hover:bg-primary-hover transition-colors shadow-lg shadow-primary/20"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )
        }

        {/* Add/Edit Project Modal */}
        {
          modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-lg bg-surface border border-border rounded-2xl p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-xl font-semibold text-foreground">
                    {editingProject ? 'Edit Project' : 'Add Project'}
                  </h2>
                  <button
                    onClick={() => setModalOpen(false)}
                    className="p-2 text-muted hover:text-foreground hover:bg-background rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Title</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                      rows={3}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Image URL</label>
                    <div className="relative">
                      <Image className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                      <input
                        type="url"
                        value={formData.image}
                        onChange={(e) => setFormData(p => ({ ...p, image: e.target.value }))}
                        className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">Live URL</label>
                      <div className="relative">
                        <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input
                          type="url"
                          value={formData.liveUrl}
                          onChange={(e) => setFormData(p => ({ ...p, liveUrl: e.target.value }))}
                          className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">GitHub URL</label>
                      <div className="relative">
                        <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input
                          type="url"
                          value={formData.githubUrl}
                          onChange={(e) => setFormData(p => ({ ...p, githubUrl: e.target.value }))}
                          className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Tags (comma separated)</label>
                    <input
                      type="text"
                      value={formData.tags}
                      onChange={(e) => setFormData(p => ({ ...p, tags: e.target.value }))}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                      placeholder="React, TypeScript, UI/UX"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="flex-1 px-4 py-3 border border-border text-foreground font-medium rounded-xl hover:bg-background transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary text-background font-medium rounded-xl hover:bg-primary-hover transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {editingProject ? 'Update' : 'Create'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )
        }

        {/* Bulk Upload Modal */}
        {
          bulkModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md bg-surface border border-border rounded-2xl p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-xl font-semibold text-foreground">Bulk Upload</h2>
                  <button
                    onClick={() => setBulkModalOpen(false)}
                    className="p-2 text-muted hover:text-foreground hover:bg-background rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleBulkUpload} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-3">
                      Upload JSON file with projects array
                    </label>
                    <input
                      type="file"
                      accept=".json"
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium"
                    />
                  </div>

                  <div className="bg-background rounded-xl p-4 text-sm text-muted">
                    <p className="font-medium text-foreground mb-2">Expected format:</p>
                    <pre className="text-xs overflow-x-auto">
                      {`[
  {
    "title": "Project Name",
    "description": "...",
    "image": "https://...",
    "tags": ["React", "UI"]
  }
]`}
                    </pre>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setBulkModalOpen(false)}
                      className="flex-1 px-4 py-3 border border-border text-foreground font-medium rounded-xl hover:bg-background transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary text-background font-medium rounded-xl hover:bg-primary-hover transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      Upload
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )
        }
      </div >
    </div >
  )
}
