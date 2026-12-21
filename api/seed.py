"""Demo data, loaded at every start of the API container (FR-08, SEC-11).

Idempotent: every row is looked up by its natural key (course id, e-mail,
course + lesson title, the enrollment pair) and inserted only if missing, so a
second start duplicates nothing. A demo lesson gets a video (a copy of
seed/sample.mp4 under a new random name) only if it has none or its file is
gone, so the files are not duplicated either.

development: the catalog, the lessons, an administrator and demo students.
production:  the catalog and lessons, and only the administrator from
             ADMIN_EMAIL / ADMIN_PASSWORD: the demo passwords do not exist there.
"""

import shutil
import sys
import uuid
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

import videos
from config import settings
from db import SessionLocal
from models import Course, Enrollment, Lesson, LessonProgress, Student, User
from security import password_hash

SAMPLE = Path(__file__).parent / "seed" / "sample.mp4"

# (id, title, description, credits, is_elective, likes, level)
COURSES = [
    ("modern-frontend", "Modern Frontend: React & Next.js",
     "React 19, Server Components, and the App Router.", 5, False, 24, "intermediate"),
    ("backend-fastapi", "Backend Foundations: FastAPI",
     "Async REST APIs in Python with FastAPI and Pydantic.", 5, False, 19, "intermediate"),
    ("databases-postgresql", "Relational Databases: PostgreSQL",
     "Schemas, SQLAlchemy, and migrations with Alembic.", 5, False, 15, "intermediate"),
    ("api-design", "API Design: REST vs GraphQL",
     "Comparing REST and GraphQL in one hands-on project.", 4, True, 11, "beginner"),
    ("web-security", "Web Security Essentials",
     "JWT/OAuth2, XSS, CSRF, and SQL injection defense.", 4, False, 21, "intermediate"),
    ("ai-integration", "AI/LLM Integration",
     "LLM features in an app via the OpenAI API.", 5, True, 32, "beginner"),
    ("python-programming", "Python Programming from Scratch",
     "Variables, loops, functions, files and modules: write your first useful scripts "
     "and small command-line tools in Python.", 4, False, 28, "beginner"),
    ("typescript-in-practice", "TypeScript in Practice",
     "Types, interfaces, generics and strict mode: make a JavaScript codebase safer "
     "and easier to refactor.", 4, False, 18, "intermediate"),
    ("git-github-workflow", "Git and GitHub Workflow",
     "Commits, branches, merges, rebases and pull requests: work on code together "
     "without losing changes.", 3, False, 22, "beginner"),
    ("linux-command-line", "Linux and the Command Line",
     "Files, permissions, processes, pipes and shell scripts: feel at home in a "
     "server terminal.", 3, False, 14, "beginner"),
    ("docker-kubernetes", "Containers: Docker and Kubernetes",
     "Build images, run services with Compose, then deploy and scale them on a "
     "Kubernetes cluster.", 5, True, 20, "intermediate"),
    ("cloud-aws-fundamentals", "Cloud Computing with AWS",
     "EC2, S3, IAM, VPC and managed databases: design and run a small application "
     "in the cloud.", 5, True, 16, "intermediate"),
    ("ci-cd-pipelines", "CI/CD and Automated Testing",
     "Unit, integration and end-to-end tests run automatically by a GitHub Actions "
     "pipeline on every change.", 4, True, 10, "intermediate"),
    ("data-structures-algorithms", "Data Structures and Algorithms",
     "Arrays, hash maps, trees, graphs, sorting and Big-O analysis, with coding "
     "interview practice.", 6, False, 27, "intermediate"),
    ("machine-learning-python", "Machine Learning with Python",
     "Regression, classification and clustering with scikit-learn, and how to "
     "evaluate a model honestly.", 6, True, 25, "advanced"),
    ("data-analysis-pandas", "Data Analysis with pandas",
     "Load, clean, group and visualise real datasets with pandas, NumPy and "
     "Matplotlib in Jupyter.", 4, True, 13, "beginner"),
    ("mobile-react-native", "Mobile Apps with React Native",
     "One codebase for iOS and Android: navigation, native APIs, offline storage "
     "and publishing to the stores.", 5, True, 12, "intermediate"),
    ("system-design", "System Design and Scalability",
     "Load balancers, caches, queues, sharding and replication: design services "
     "that survive real traffic.", 6, True, 19, "advanced"),
    ("cybersecurity-pentesting", "Ethical Hacking and Penetration Testing",
     "Reconnaissance, vulnerability scanning and exploitation in a legal lab, and "
     "how to write a clear report.", 5, True, 23, "advanced"),
    ("ui-ux-design", "UI/UX Design for Developers",
     "User research, wireframes, Figma prototypes and accessible interfaces that "
     "people enjoy using.", 3, True, 9, "beginner"),
]

# course id -> [(title, description, duration in seconds, is_preview)]
LESSONS = {
    "modern-frontend": [
        ("Welcome and course map", "What we build and how the course is organised.", 240, True),
        ("Server and Client Components", "Where code runs and how to choose.", 720, False),
        ("Routing with the App Router", "Layouts, pages, loading and error files.", 660, False),
        ("Forms and Server Actions", "Mutations without an API layer of your own.", 840, False),
    ],
    "backend-fastapi": [
        ("Your first FastAPI app", "Routes, path and query parameters.", 300, True),
        ("Validation with Pydantic", "Models, errors and the 422 response.", 600, False),
        ("Dependencies and the database", "Sessions per request with SQLAlchemy.", 780, False),
    ],
    "web-security": [
        ("The threat landscape", "What attackers want and the OWASP Top 10.", 420, True),
        ("Passwords and sessions", "Argon2id, cookies and tokens.", 660, False),
        ("XSS and CSP", "Escaping output and a nonce-based policy.", 720, False),
        ("CSRF and CORS", "SameSite cookies, Origin checks and preflights.", 600, False),
        ("SQL injection", "Parameters, allowlists and the ORM.", 540, False),
    ],
    "databases-postgresql": [
        ("Tables, rows and keys", "Designing a schema with primary and foreign keys.", 360, True),
        ("Joins and aggregates",
         "Combining tables and summarising data with GROUP BY.", 720, False),
        ("Indexes and query plans", "Reading EXPLAIN and making slow queries fast.", 780, False),
    ],
    "api-design": [
        ("What makes a good API",
         "Resources, consistency and the client's point of view.", 300, True),
        ("REST in practice", "Methods, status codes, pagination and errors.", 720, False),
        ("GraphQL basics", "Schemas, queries and when GraphQL is the better fit.", 660, False),
    ],
    "ai-integration": [
        ("How LLMs work", "Tokens, context windows and what a model can and cannot do.", 360, True),
        ("Prompting and tools",
         "System prompts, structured output and function calling.", 720, False),
        ("Embeddings and semantic search",
         "Vectors, pgvector and retrieval-augmented answers.", 780, False),
    ],
    "python-programming": [
        ("Getting started with Python",
         "Installing Python and writing your first script.", 300, True),
        ("Data types and control flow",
         "Numbers, strings, lists, loops and conditions.", 720, False),
        ("Functions and modules", "Reusable code, imports and the standard library.", 660, False),
    ],
    "typescript-in-practice": [
        ("Why TypeScript", "Static types and how they catch bugs early.", 300, True),
        ("Types and interfaces", "Describing objects, unions and optional fields.", 660, False),
        ("Generics", "Writing reusable, type-safe functions and components.", 720, False),
    ],
    "git-github-workflow": [
        ("Git fundamentals", "Repositories, commits and the staging area.", 300, True),
        ("Branches and merging", "Working in parallel and resolving conflicts.", 660, False),
        ("Pull requests and code review", "Collaborating on GitHub as a team.", 600, False),
    ],
    "linux-command-line": [
        ("The shell and the file system", "Navigating directories and managing files.", 300, True),
        ("Permissions and processes", "Users, chmod, ps and kill.", 660, False),
        ("Shell scripting", "Variables, loops and automating everyday tasks.", 720, False),
    ],
    "docker-kubernetes": [
        ("Containers explained", "Images, containers and why they matter.", 360, True),
        ("Docker Compose", "Running a multi-service app on your machine.", 720, False),
        ("Kubernetes basics", "Pods, deployments and services.", 780, False),
    ],
    "cloud-aws-fundamentals": [
        ("The cloud and AWS", "Regions, accounts and the core services.", 300, True),
        ("Compute and storage", "EC2, S3 and choosing the right service.", 720, False),
        ("Networking and security", "VPCs, security groups and IAM roles.", 660, False),
    ],
    "ci-cd-pipelines": [
        ("What CI/CD is", "From a commit to production automatically.", 300, True),
        ("Automated tests", "Unit, integration and end-to-end tests in a pipeline.", 720, False),
        ("Deploying with GitHub Actions", "Workflows, secrets and deployment steps.", 660, False),
    ],
    "data-structures-algorithms": [
        ("Big O notation", "Measuring how fast and how large an algorithm grows.", 360, True),
        ("Arrays, stacks and queues", "The basic structures and their operations.", 720, False),
        ("Sorting and searching", "Classic algorithms and when to use them.", 780, False),
    ],
    "machine-learning-python": [
        ("What machine learning is",
         "Supervised and unsupervised learning in plain words.", 360, True),
        ("Your first model", "Training and evaluating a model with scikit-learn.", 780, False),
        ("Avoiding overfitting", "Validation, metrics and tuning.", 720, False),
    ],
    "data-analysis-pandas": [
        ("Introduction to pandas", "Series, DataFrames and loading data.", 300, True),
        ("Cleaning data", "Missing values, types and duplicates.", 660, False),
        ("Grouping and visualising", "groupby, pivot tables and charts.", 720, False),
    ],
    "mobile-react-native": [
        ("Your first mobile app", "Setting up React Native with Expo.", 360, True),
        ("Components and styling", "Building screens for iOS and Android.", 720, False),
        ("Navigation and data", "Moving between screens and calling an API.", 660, False),
    ],
    "system-design": [
        ("Thinking about scale", "Requirements, bottlenecks and trade-offs.", 360, True),
        ("Caching and load balancing", "Keeping a busy service fast.", 720, False),
        ("Databases at scale", "Replication, sharding and queues.", 780, False),
    ],
    "cybersecurity-pentesting": [
        ("Ethics and the rules of engagement", "Legal testing and the scope of a test.", 300, True),
        ("Reconnaissance", "Gathering information about a target system.", 720, False),
        ("Finding and reporting vulnerabilities",
         "Testing a web app and writing the report.", 780, False),
    ],
    "ui-ux-design": [
        ("Design principles", "Hierarchy, contrast, spacing and typography.", 300, True),
        ("Wireframes and prototypes", "From a sketch to a clickable Figma prototype.", 720, False),
        ("Accessible interfaces", "Designing for everyone, including screen readers.", 660, False),
    ],
}

# demo accounts (development only): e-mail, name, password, role
ADMIN = ("admin@example.com", "admin-demo-password")
STUDENT_ACCOUNTS = [
    ("aigerim@example.com", "Aigerim Sadykova", "aigerim-demo-pass"),
    ("daniyar@example.com", "Daniyar Bekov", "daniyar-demo-pass"),
    ("asel@example.com", "Asel Omarova", "asel-demo-password"),
]
# students without an account (enrolled by the administrator)
STUDENT_PROFILES = [
    ("Timur Akhmetov", "timur@example.com"),
    ("Dana Nurlanovna", "dana@example.com"),
    ("Erlan Serikov", "erlan@example.com"),
    ("Madina Kassymova", "madina@example.com"),
    ("Nursultan Abenov", "nursultan@example.com"),
]
ENROLLMENTS = [
    ("aigerim@example.com", "modern-frontend"),
    ("aigerim@example.com", "backend-fastapi"),
    ("aigerim@example.com", "ai-integration"),
    ("daniyar@example.com", "modern-frontend"),
    ("daniyar@example.com", "web-security"),
    ("asel@example.com", "ai-integration"),
    ("timur@example.com", "api-design"),
    ("dana@example.com", "databases-postgresql"),
]
# partial progress: Aigerim has completed the first two lessons of one course
PROGRESS = [("aigerim@example.com", "modern-frontend", 2)]


def seed_courses(db: Session) -> None:
    existing = set(db.scalars(select(Course.id)))
    for cid, title, description, credits, elective, likes, level in COURSES:
        if cid not in existing:
            db.add(Course(id=cid, title=title, description=description, credits=credits,
                          is_elective=elective, likes=likes, level=level))
    db.commit()


def give_video(lesson: Lesson) -> None:
    """A copy of the sample clip under a new random name, if the lesson needs one."""
    if lesson.video_key and videos.path_for(lesson.video_key).is_file():
        return
    if not SAMPLE.is_file():
        print(f"seed: {SAMPLE.name} is missing, lesson {lesson.id} stays a draft")
        return
    key = f"{uuid.uuid4().hex}.mp4"
    shutil.copyfile(SAMPLE, videos.path_for(key))
    lesson.video_key, lesson.video_type, lesson.video_size = key, "mp4", SAMPLE.stat().st_size


def seed_lessons(db: Session) -> None:
    for cid, lessons in LESSONS.items():
        existing = {lesson.title: lesson for lesson in db.scalars(
            select(Lesson).where(Lesson.course_id == cid))}
        for position, (title, description, seconds, preview) in enumerate(lessons, start=1):
            lesson = existing.get(title)
            if lesson is None:
                lesson = Lesson(course_id=cid, position=position, title=title,
                                description=description, duration_seconds=seconds,
                                is_preview=preview)
                db.add(lesson)
                db.flush()
            give_video(lesson)
    db.commit()


def ensure_user(db: Session, email: str, password: str, role: str,
                student: Student | None = None) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        # an existing user keeps its password: a restart never resets it
        user = User(email=email, password_hash=password_hash.hash(password), role=role,
                    student=student)
        db.add(user)
        db.flush()
    return user


def ensure_student(db: Session, name: str, email: str) -> Student:
    student = db.scalar(select(Student).where(Student.email == email))
    if student is None:
        student = Student(name=name, email=email)
        db.add(student)
        db.flush()
    return student


def seed_people(db: Session) -> None:
    ensure_user(db, *ADMIN, role="admin")
    for email, name, password in STUDENT_ACCOUNTS:
        ensure_user(db, email, password, "student", ensure_student(db, name, email))
    for name, email in STUDENT_PROFILES:
        ensure_student(db, name, email)
    db.commit()

    by_email = {s.email: s.id for s in db.scalars(select(Student))}
    for email, cid in ENROLLMENTS:
        db.execute(pg_insert(Enrollment).values(student_id=by_email[email], course_id=cid)
                   .on_conflict_do_nothing())
    for email, cid, count in PROGRESS:
        first = db.scalars(select(Lesson.id).where(Lesson.course_id == cid)
                           .order_by(Lesson.position, Lesson.id).limit(count))
        for lesson_id in first:
            db.execute(pg_insert(LessonProgress)
                       .values(student_id=by_email[email], lesson_id=lesson_id)
                       .on_conflict_do_nothing())
    db.commit()


def seed_production_admin(db: Session) -> None:
    ensure_user(db, settings.admin_email.strip().lower(),
                settings.admin_password.get_secret_value(), "admin")
    db.commit()


def main() -> None:
    with SessionLocal() as db:
        seed_courses(db)
        seed_lessons(db)
        if settings.is_production:
            seed_production_admin(db)
        else:
            seed_people(db)
    print(f"seed: done ({settings.env})")


if __name__ == "__main__":
    sys.exit(main())
