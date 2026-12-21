import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

const STACK = [
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "FastAPI",
  "REST",
  "GraphQL",
  "WebSocket",
  "PostgreSQL",
  "pgvector",
  "OpenAI API",
  "Docker Compose",
];

export default function AboutPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">About us</p>
        <h1 className="text-3xl font-bold">
          An online platform for learning IT
        </h1>
      </header>
      <div className="surface flex flex-col gap-5 p-6 text-[1.05rem] leading-8 sm:p-8">
        <p>
          Course Catalog brings together practical IT courses in one place: programming, web
          development, databases, DevOps, cloud, data science and cybersecurity. Every course is a
          series of short video lessons, and each one is marked with its level, from beginner to
          advanced, so you can choose what fits you.
        </p>
        <p>
          Create an account, enroll in a course and start watching. The platform remembers where
          you stopped in every video, shows how much of each course you have completed, and lets you
          mark lessons as done. Likes and enrollment counters on a course page update live, and the
          AI assistant helps you find the right course and answers questions about the catalog.
        </p>
        <p>
          The site was built as the final project of the Advanced Web Technologies course. The
          frontend uses Next.js and TypeScript; the backend is FastAPI with REST and GraphQL APIs on
          PostgreSQL, live updates over WebSocket, and search by meaning with pgvector. Everything
          runs in Docker Compose.
        </p>
        <ul aria-label="Technologies" className="flex flex-wrap gap-2 border-t border-dashed border-border pt-5">
          {STACK.map((name) => (
            <li key={name} className="chip px-3 py-1 text-sm">
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
