import io
import re
from pypdf import PdfReader
from datetime import datetime

def extract_text_from_pdf(content: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(content))
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        print(f"Error reading PDF: {e}")
        return ""

def parse_resume_text(text: str) -> dict:
    """
    Enhanced parser to extract comprehensive details from resume text.
    """
    data = {
        "name": "",
        "email": "",
        "phone": "",
        "linkedin": "",
        "github": "",
        "skills": [],
        "bio": "",
        "education": [],
        "experience": [],
        "projects": [], # Added projects field
        "yearsOfExperience": 0,
        "projectsCompleted": 0,
        "happyClients": 0,
        "awardsWon": 0
    }
    
    # Extract Email
    email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    if email_match:
        data["email"] = email_match.group(0)
        
    # Extract Phone
    phone_match = re.search(r'\+?\d{1,4}[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{1,4}[-.\s]?\d{1,9}', text)
    if phone_match:
        data["phone"] = phone_match.group(0)

    # Extract LinkedIn
    linkedin_match = re.search(r'linkedin\.com/in/[\w-]+', text, re.IGNORECASE)
    if linkedin_match:
        data["linkedin"] = f"https://{linkedin_match.group(0)}"
    
    # Extract GitHub
    github_match = re.search(r'github\.com/[\w-]+', text, re.IGNORECASE)
    if github_match:
        data["github"] = f"https://{github_match.group(0)}"

    # Extract Name (first non-empty line)
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    if lines:
        data["name"] = lines[0]

    # Common section headers to look for as boundaries
    section_headers = ["education", "experience", "work history", "projects", "portfolio", "skills", "technical skills", "technologies", "core competencies", "strengths", "summary", "objective", "certifications", "achievements", "interests", "languages"]
    
    def find_next_section_start(text, current_start_idx):
        min_idx = len(text)
        for header in section_headers:
            idx = text.find("\n" + header, current_start_idx)
            if idx != -1 and idx < min_idx:
                min_idx = idx
            # Also check for headers without newline (just in case)
            idx_clean = text.find(header, current_start_idx)
            # Only consider if it looks like a header (short line)
            # This is hard on raw text, so we rely mainly on newlines or double newlines
            
        return min_idx if min_idx != len(text) else -1

    # Known Technical Skills Database
    KNOWN_SKILLS = {
        "python", "java", "c++", "c", "c#", "javascript", "typescript", "html", "css", "sql", "mysql", 
        "postgresql", "mongodb", "nosql", "react", "react.js", "angular", "vue", "vue.js", "node", "node.js", 
        "express", "django", "flask", "fastapi", "spring", "spring boot", "asp.net", ".net", "php", 
        "ruby", "rails", "swift", "kotlin", "flutter", "react native", "aws", "azure", "gcp", "docker", 
        "kubernetes", "git", "github", "gitlab", "jenkins", "ci/cd", "linux", "unix", "bash", "shell", 
        "machine learning", "deep learning", "ai", "artificial intelligence", "data science", "pandas", 
        "numpy", "scikit-learn", "tensorflow", "pytorch", "keras", "opencv", "nlp", "tableau", "power bi", 
        "excel", "jira", "agile", "scrum", "rest api", "graphql", "redux", "tailwind", "bootstrap", "sass", 
        "selenium", "junit", "testing", "android", "ios", "unity", "unreal engine", "figma", "photoshop"
    }

    # Helper to clean and normalize skills
    def normalize_skill(skill):
        return skill.lower().strip().replace('.', '')

    # 1. Existing Section-Based Extraction (Best for context)
    extracted_skills = set()
    
    # Extract Skills from Section
    lower_text = text.lower()
    skill_keywords = ["technical skills", "core competencies", "technologies", "skills", "strengths"]
    
    for keyword in skill_keywords:
        if keyword in lower_text:
            try:
                start_idx = lower_text.find(keyword)
                # Ensure it's not part of a sentence
                if start_idx > 0 and lower_text[start_idx-1].isalnum():
                     continue

                end_idx = find_next_section_start(lower_text, start_idx + len(keyword))
                if end_idx == -1:
                    end_idx = start_idx + 800
                
                skills_section = text[start_idx:end_idx]
                skill_lines = [s.strip() for s in skills_section.split('\n')[1:] if s.strip()]
                
                for line in skill_lines[:25]:
                    cleaned_line = re.sub(r'^[\•\-\*\►\➢\·]\s*', '', line)
                    if cleaned_line.lower().startswith(keyword): continue
                    
                    # Split by comma or pipe
                    parts = re.split(r'[,|]', cleaned_line)
                    for part in parts:
                        s = part.strip()
                        s = re.sub(r'^[^:]*:\s*', '', s) # Remove 'Languages:'
                        if 2 < len(s) < 40:
                            extracted_skills.add(s)
                
                if extracted_skills:
                    break
            except:
                pass

    # 2. Keyword Scan (Backup for 2-column or weird formats)
    # We scan the WHOLE text for known skills
    found_known_skills = set()
    normalized_text = lower_text.replace('\n', ' ').replace(',', ' ').replace('/', ' ')
    
    for skill in KNOWN_SKILLS:
        # Check if the skill exists as a standalone word/phrase
        if skill in normalized_text:
             # Verify it's not a substring of another word (basic check)
             pattern = r'\b' + re.escape(skill) + r'\b'
             if re.search(pattern, lower_text):
                 found_known_skills.add(skill.title()) 
                 # Capitalize for display (Python, Java, etc)
                 
    # Special casing for C++ etc which regex \b misses easily
    if "c++" in lower_text: found_known_skills.add("C++")
    if "c#" in lower_text: found_known_skills.add("C#")
    if ".net" in lower_text: found_known_skills.add(".NET")

    # Combine Results
    # Prefer original extraction if it yields results, but merge with known skills
    # If original extraction was junk (like "Quick", "Learner"), known skills will save us
    
    # Filter out junk from extracted_skills and ensure valid ones
    final_skills = []
    
    # Add all high-confidence known skills found
    final_skills.extend(list(found_known_skills))
    
    # Add other extracted skills if they look legitimate and aren't already added
    for s in extracted_skills:
        # Filter out junk like "Quick", "Learner" if they are not in KNOWN_SKILLS (rough heuristic)
        # But allow if they are technical-sounding
        if s.lower() not in [k.lower() for k in final_skills]:
            final_skills.append(s)
            
    # Limit and save
    data["skills"] = list(set(final_skills))[:40]
    
    # Extract Education
    if "education" in lower_text:
        try:
            start_idx = lower_text.find("education")
            end_idx = find_next_section_start(lower_text, start_idx + 10)
            if end_idx == -1:
                end_idx = start_idx + 1000
            
            edu_section = text[start_idx:end_idx]
            edu_lines = [line.strip() for line in edu_section.split('\n')[1:] if line.strip()]
            
            current_edu = {}
            for line in edu_lines:
                year_match = re.search(r'(19|20)\d{2}', line)
                if year_match and not current_edu:
                    current_edu = {"year": year_match.group(0), "title": line, "institution": ""}
                    # Try to extract institution from the same line if possible or next lines
                elif current_edu and not current_edu.get("institution"):
                    current_edu["institution"] = line
                    data["education"].append(current_edu)
                    current_edu = {}
        except:
            pass
    
    # Extract Experience
    if "experience" in lower_text or "work" in lower_text:
        try:
            start_idx = -1
            if "experience" in lower_text:
                 start_idx = lower_text.find("experience")
            if "work" in lower_text:
                 work_idx = lower_text.find("work") # careless match "work" might match "working"
                 # better to check "work history" or "work experience"
                 if "work history" in lower_text:
                     start_idx = lower_text.find("work history")
            
            if start_idx != -1:
                end_idx = find_next_section_start(lower_text, start_idx + 10)
                if end_idx == -1:
                    end_idx = start_idx + 1200
                
                exp_section = text[start_idx:end_idx]
                exp_lines = [line.strip() for line in exp_section.split('\n')[1:] if line.strip()]
                
                current_exp = {}
                for line in exp_lines:
                    # Look for date ranges
                    year_match = re.search(r'(19|20)\d{2}\s*[-–to]\s*((19|20)\d{2}|Present|Current|Now)', line, re.IGNORECASE)
                    if year_match and not current_exp:
                        current_exp = {"year": year_match.group(0), "title": line, "company": ""}
                    elif current_exp and not current_exp.get("company"):
                        current_exp["company"] = line
                        data["experience"].append(current_exp)
                        current_exp = {}
        except:
            pass

    # Extract Projects from Resume
    if "projects" in lower_text or "portfolio" in lower_text or "personal projects" in lower_text:
        try:
            start_idx = -1
            if "projects" in lower_text: start_idx = lower_text.find("projects")
            elif "portfolio" in lower_text: start_idx = lower_text.find("portfolio")
            
            if start_idx != -1:
                end_idx = find_next_section_start(lower_text, start_idx + 10)
                if end_idx == -1:
                    end_idx = start_idx + 1200
                
                project_section = text[start_idx:end_idx]
                project_lines = [line.strip() for line in project_section.split('\n')[1:] if line.strip()]
                
                current_project = {}
                for line in project_lines:
                    # Look for bold-like titles (short lines or separated by bullets)
                    # Exclude dates
                    is_date = re.search(r'(19|20)\d{2}', line)
                    is_likely_title = len(line) < 60 and len(line) > 3 and not line.startswith((' ', '\t', '-')) and not is_date
                    
                    if is_likely_title and not current_project:
                        current_project = {"title": line, "description": ""}
                    elif current_project:
                        current_project["description"] += line + " "
                        if len(current_project["description"]) > 150: # Limit description length
                            current_project["description"] = current_project["description"][:200].strip() + "..."
                            data["projects"].append(current_project)
                            current_project = {}
                
                # Append last one if exists
                if current_project and current_project.get("title"):
                     data["projects"].append(current_project)
                
                # Clean up and limit
                data["projects"] = data["projects"][:6]
        except Exception as e:
            print(f"Error parsing projects: {e}")
            pass
    
    # Calculate years of experience
    if data["experience"]:
        try:
            years = set()
            for exp in data["experience"]:
                year_range = exp.get("year", "")
                year_matches = re.findall(r'(19|20)\d{2}', year_range)
                if len(year_matches) >= 2:
                    years.add(int(year_matches[1]) - int(year_matches[0]))
                elif len(year_matches) == 1:
                    years.add(datetime.now().year - int(year_matches[0]))
            data["yearsOfExperience"] = sum(years) if years else 0
        except:
            pass
    
    # Extract Bio (summary/objective section or first paragraph)
    if "summary" in lower_text or "objective" in lower_text:
        try:
            start_idx = max(lower_text.find("summary"), lower_text.find("objective"))
            end_idx = lower_text.find("\n\n", start_idx)
            if end_idx == -1:
                end_idx = start_idx + 300
            bio_section = text[start_idx:end_idx]
            data["bio"] = bio_section.split('\n', 1)[1].strip() if '\n' in bio_section else text[:300].strip()
        except:
            data["bio"] = text[:300].strip()
    else:
        data["bio"] = text[:300].strip()
    
    return data
