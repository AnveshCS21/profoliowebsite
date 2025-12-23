import React, { useState, useContext, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Send, Mail, Phone, MapPin, Clock, MessageSquare, User, Loader2, Linkedin } from 'lucide-react'
import { contactAPI, profileAPI } from '../services/api'
import { ToastContext } from '../App'

import { useAuth } from '../context/AuthContext'

export default function Contact() {
  const { isAuthenticated } = useAuth()
  const toast = useContext(ToastContext)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (!isAuthenticated) return // Do not fetch if not logged in

        const res = await profileAPI.get()
        if (res.data) setProfile(res.data)
      } catch (error) {
        console.error("Failed to load profile", error)
      }
    }
    fetchProfile()
  }, [isAuthenticated])

  const contactInfo = [
    { icon: Mail, label: 'Email', value: profile?.email || 'your-email@gmail.com', href: `mailto:${profile?.email || 'your-email@gmail.com'}` },
    { icon: Phone, label: 'Phone', value: profile?.phone || '+1234567890', href: `tel:${profile?.phone || '+1234567890'}` },
    ...(profile?.linkedin ? [{ icon: Linkedin, label: 'LinkedIn', value: 'View Profile', href: profile.linkedin }] : []),
    { icon: Clock, label: 'Working Hours', value: '9:00 AM - 6:00 PM' },
    { icon: MapPin, label: 'Location', value: 'Your Location' }
  ]

  // Validate form
  const validate = () => {
    const newErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required'
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email'
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required'
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validate()) return

    setLoading(true)

    try {
      await contactAPI.send(formData)
      toast?.success('Message sent successfully! I\'ll get back to you soon.')
      setFormData({ name: '', email: '', message: '' })
    } catch (err) {
      console.error('Contact form error:', err)
      const message = err.response?.data?.message || 'Failed to send message. Please try again.'
      toast?.error(message)
    } finally {
      setLoading(false)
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
            Contact Me
          </h1>
          <div className="w-24 h-1 bg-primary mx-auto rounded-full mb-6" />
          <p className="text-muted max-w-xl mx-auto">
            Feel free to contact me at anytime. I will get back to you as soon as possible, thanks.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-3"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name Field */}
              <div>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Name"
                    className={`w-full pl-12 pr-4 py-4 bg-surface border rounded-xl text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${errors.name ? 'border-danger' : 'border-border'
                      }`}
                  />
                </div>
                {errors.name && (
                  <p className="mt-2 text-sm text-danger">{errors.name}</p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Email"
                    className={`w-full pl-12 pr-4 py-4 bg-surface border rounded-xl text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${errors.email ? 'border-danger' : 'border-border'
                      }`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-2 text-sm text-danger">{errors.email}</p>
                )}
              </div>

              {/* Message Field */}
              <div>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-muted" />
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Message"
                    rows={5}
                    className={`w-full pl-12 pr-4 py-4 bg-surface border rounded-xl text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none ${errors.message ? 'border-danger' : 'border-border'
                      }`}
                  />
                </div>
                {errors.message && (
                  <p className="mt-2 text-sm text-danger">{errors.message}</p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 bg-primary text-background font-semibold rounded-xl hover:bg-primary-hover disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    SEND
                  </>
                )}
              </button>
            </form>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2"
          >
            <div className="bg-gradient-to-br from-primary to-primary-hover p-8 rounded-2xl text-background h-full">
              <h2 className="font-display text-2xl font-bold mb-6">Info</h2>

              <div className="space-y-5">
                {contactInfo.map((info, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="p-2 bg-background/10 rounded-lg">
                      <info.icon className="w-5 h-5" />
                    </div>
                    <div>
                      {info.href ? (
                        <a
                          href={info.href}
                          target={info.href.startsWith('http') ? '_blank' : undefined}
                          rel={info.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                          className="text-background/90 hover:text-background transition-colors"
                        >
                          {info.value}
                        </a>
                      ) : (
                        <p className="text-background/90">{info.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
