import React, { useEffect, useState } from 'react'
import { profileAPI } from '../services/api'
import { motion } from 'framer-motion'
import { GraduationCap, Briefcase, Award, Code, FolderOpen } from 'lucide-react'
import SkillBar from '../components/SkillBar'

import { useAuth } from '../context/AuthContext'

export default function About() {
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
            setProfile({ name: 'My Portfolio' })
          }
        } else {
          // Public/Sample mode
          setProfile({
            name: 'Sample User',
            skills: ['React', 'Node.js', 'Python', 'Design'],
            education: [
              { title: 'Computer Science', institution: 'University of Tech', year: '2020-2024' }
            ],
            experience: [
              { title: 'Frontend Developer', company: 'Tech Corp', year: '2022-Present' }
            ],
            projects: []
          })
        }
      } catch (error) {
        console.error("Failed to load profile", error)
        setProfile({ name: 'My Portfolio' })
      }
    }
    fetchProfile()
  }, [isAuthenticated])

  // Use profile education
  const education = React.useMemo(() => {
    if (profile?.education && profile.education.length > 0) return profile.education
    return []
  }, [profile])

  // Use profile experience
  const experience = React.useMemo(() => {
    if (profile?.experience && profile.experience.length > 0) return profile.experience
    return []
  }, [profile])

  // Use profile projects (extracted from resume or manual)
  const resumeProjects = React.useMemo(() => {
    if (profile?.projects && profile.projects.length > 0) {
      return profile.projects
    }
    return []
  }, [profile])

  // Parse skills from profile if available
  const skills = React.useMemo(() => {
    let skillList = []
    if (profile?.skills) {
      skillList = Array.isArray(profile.skills)
        ? profile.skills
        : typeof profile.skills === 'string'
          ? profile.skills.split(',').map(s => s.trim())
          : []
    }
    // No fallback skills based on user request ('remove core Expertise...')

    return skillList.map(s => ({
      name: s.toUpperCase(),
      level: 80, // Default level
      icon: Code
    }))
  }, [profile])

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  }

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">
            About Me
          </h1>
          <div className="w-24 h-1 bg-primary mx-auto rounded-full" />
        </motion.div>

        {/* Skills Section (Top priority as requested) */}
        {skills.length > 0 && (
          <motion.section
            variants={container}
            initial="hidden"
            animate="show"
            className="mb-20"
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-success/10 rounded-xl">
                <Code className="w-6 h-6 text-success" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-foreground tracking-wide">TECHNICAL SKILLS</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {skills.map((skill, index) => (
                <motion.div
                  key={skill.name}
                  variants={item}
                  className="bg-surface p-5 rounded-xl border border-border hover:border-primary/30 transition-all hover:shadow-lg hover:shadow-primary/5 group"
                >
                  <SkillBar
                    name={skill.name}
                    level={skill.level}
                    icon={skill.icon}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Resume Projects Section (Below Skills) */}
        {resumeProjects.length > 0 && (
          <motion.section
            variants={container}
            initial="hidden"
            animate="show"
            className="mb-20"
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-primary/10 rounded-xl">
                <FolderOpen className="w-6 h-6 text-primary" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-foreground tracking-wide">FEATURED PROJECTS</h2>
            </div>

            <div className="relative pl-8 border-l-2 border-border space-y-10">
              {resumeProjects.map((proj, index) => (
                <motion.div
                  key={index}
                  variants={item}
                  className="relative"
                >
                  <div className="absolute -left-[25px] top-1 w-4 h-4 bg-primary rounded-full border-4 border-background" />
                  <div className="bg-surface p-6 rounded-2xl border border-border hover:border-primary/30 transition-all hover:shadow-md">
                    <h3 className="text-xl font-bold text-foreground">{proj.title}</h3>
                    <p className="text-muted text-base mt-3 leading-relaxed">{proj.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Education Section (Below Projects) */}
        {education.length > 0 && (
          <motion.section
            variants={container}
            initial="hidden"
            animate="show"
            className="mb-20"
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-info/10 rounded-xl">
                <GraduationCap className="w-6 h-6 text-info" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-foreground tracking-wide">EDUCATION</h2>
            </div>

            <div className="relative pl-8 border-l-2 border-border space-y-10">
              {education.map((edu, index) => (
                <motion.div
                  key={index}
                  variants={item}
                  className="relative"
                >
                  <div className="absolute -left-[25px] top-1 w-4 h-4 bg-info rounded-full border-4 border-background" />
                  <div className="bg-surface p-6 rounded-2xl border border-border hover:border-info/30 transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <span className="inline-block px-3 py-1 bg-info/10 text-info text-xs font-bold rounded-full uppercase tracking-wider">
                        {edu.year}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground mt-2">{edu.title}</h3>
                    <p className="text-muted text-base mt-2">{edu.institution}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Experience Section (Below Education) */}
        {experience.length > 0 && (
          <motion.section
            variants={container}
            initial="hidden"
            animate="show"
            className="mb-20"
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-warning/10 rounded-xl">
                <Briefcase className="w-6 h-6 text-warning" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-foreground tracking-wide">PROFESSIONAL JOURNEY</h2>
            </div>

            <div className="relative pl-8 border-l-2 border-border space-y-10">
              {experience.map((exp, index) => (
                <motion.div
                  key={index}
                  variants={item}
                  className="relative"
                >
                  <div className="absolute -left-[25px] top-1 w-4 h-4 bg-warning rounded-full border-4 border-background" />
                  <div className="bg-surface p-6 rounded-2xl border border-border hover:border-warning/30 transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <span className="inline-block px-3 py-1 bg-warning/10 text-warning text-xs font-bold rounded-full uppercase tracking-wider">
                        {exp.year}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground mt-2">{exp.title}</h3>
                    <p className="text-muted text-base mt-2 font-medium">{exp.company}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}
      </div>
    </div>
  )
}
