import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import CourseCard from "@/components/CourseCard";
import { Loading } from "@/components/Loading";
import { buttonVariants } from "@/components/ui/button";
import { getCourses, type Course } from "@/lib/catalog";

export default function Home() {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold">Build real IT skills with video courses</h1>
        <p>
          From your first line of Python to cloud deployment, security and machine learning:
          pick a course, enroll in one click and learn through short video lessons at your own
          pace. Your progress is saved after every lesson, so you can always continue where you
          stopped. Not sure where to start? The AI assistant will suggest courses that match
          your goals.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/courses" className="link">
            Explore the courses →
          </Link>
          <Link href="/register" className="link">
            Create a free account
          </Link>
        </div>
      </section>

      <Suspense fallback={<Loading label="Loading the most popular courses…" />}>
        <FeaturedCourses />
      </Suspense>
    </div>
  );
}

/** The most popular courses; left out quietly when the catalog cannot be read. */
async function FeaturedCourses() {
  let courses: Course[];
  let total: number;
  try {
    ({ courses, total } = await getCourses({
      sort: "popular",
      electiveOnly: false,
      page: 1,
      pageSize: 4,
    }));
  } catch {
    return null;
  }
  if (courses.length === 0) return null;

  return (
    <section aria-labelledby="featured" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2
          id="featured"
          className="text-2xl font-semibold"
        >
          Most popular courses
        </h2>
        <Link href="/courses" className="link inline-flex items-center gap-1.5 text-sm">
          View all courses <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <li>
          <CatalogCard total={total} />
        </li>
        {courses.map((course) => (
          <li key={course.id}>
            <CourseCard course={course} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The big-number card at the start of the featured row. */
function CatalogCard({ total }: { total: number }) {
  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex items-start gap-2">
        <span className="text-5xl font-bold tabular-nums">
          {total}
        </span>
        <span className="pt-1 text-sm text-muted-foreground">{total === 1 ? "course" : "courses"}</span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Practical video courses in programming, web development, DevOps, data and security, for
        beginners and experienced developers alike. Enroll for free and track your progress.
      </p>
      <Link
        href="/courses"
        className={buttonVariants({ variant: "secondary", className: "mt-auto self-start px-4" })}
      >
        Browse the catalog
        <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
