import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Github, Linkedin, Mail, Twitter, Heart } from 'lucide-react'

import { profileAPI } from '../services/api'

import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const [profile, setProfile] = useState(null)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (isAuthenticated) {
          const res = await profileAPI.get()
          if (res.data && Object.keys(res.data).length > 0) {
            setProfile(res.data)
          } else {
            // Fallback if authenticated but no profile
            setProfile({ name: 'User' })
          }
        } else {
          // Public/Sample mode - Show generic portfolio info
          setProfile({
            name: 'Portfolio',
            bio: 'A showcase of my latest work and projects.',
            email: 'sample@email.com',
            phone: '+1 234 567 890'
          })
        }
      } catch (error) {
        console.error("Failed to load profile", error)
        setProfile({ name: 'Portfolio' })
      }
    }
    fetchProfile()
  }, [isAuthenticated])

  const socialLinks = [
    { icon: Github, href: profile?.github || 'https://github.com/', label: 'GitHub' },
    { icon: Linkedin, href: profile?.linkedin || 'https://linkedin.com/', label: 'LinkedIn' },
    { icon: Twitter, href: profile?.twitter || 'https://twitter.com/', label: 'Twitter' },
    { icon: Mail, href: `mailto:${profile?.email || 'sengchhunsour@gmail.com'}`, label: 'Email' }
  ]

  const quickLinks = [
    { path: '/', label: 'Home' },
    { path: '/about', label: 'About' },
    { path: '/projects', label: 'Projects' },
    { path: '/contact', label: 'Contact' }
  ]

  return (
    <footer className="bg-surface border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="font-display text-2xl font-bold text-foreground">
              {profile?.name?.split(' ')[0] || 'My Portfolio'}
            </Link>
            <p className="text-muted text-sm leading-relaxed">
              {profile?.bio && profile.bio.length < 150 ? profile.bio : (profile?.bio?.substring(0, 150) + "..." || "Freelance Fullstack Developer & Designer.")}
            </p>
            {/* Social Links */}
            <div className="flex items-center gap-3 pt-2">
              {socialLinks.filter(l => l.href && l.href !== 'null').map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-background hover:bg-primary/10 hover:text-primary text-muted transition-all duration-200"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Quick Links</h3>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-muted hover:text-primary transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Info</h3>
            <ul className="space-y-3 text-sm text-muted">
              {profile?.email && (
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary" />
                  {profile.email}
                </li>
              )}
              {profile?.phone && <li>{profile.phone}</li>}
              {profile?.name && <li>{profile.name}</li>}
              <li>Working Hours: 9 AM - 6 PM</li>
              <li>Location: Remote / Worldwide</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-muted text-sm">
            © {currentYear} Anvesh. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
