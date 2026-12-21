import Link from "next/link";
import { NavLink } from "@/components/NavLink";
import { getUser, type CurrentUser } from "@/lib/dal";

// same link style as awt-lab01; the current section is highlighted
const linkClass =
  "px-3 py-2 rounded-md transition hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400 aria-[current=page]:bg-slate-100 aria-[current=page]:text-blue-600 dark:aria-[current=page]:bg-slate-800 dark:aria-[current=page]:text-blue-400";

const ctaClass =
  "px-3 py-2 rounded-md bg-primary text-primary-foreground font-medium transition hover:bg-primary/90";

async function currentUser(): Promise<CurrentUser | null> {
  try {
    return await getUser();
  } catch {
    // the API is down: show the guest links instead of breaking every page
    return null;
  }
}

export async function SiteNav() {
  const user = await currentUser();

  return (
    <header>
      <nav
        aria-label="Main"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 px-6 py-4 dark:border-slate-800"
      >
        <Link href="/" className={linkClass}>
          Home
        </Link>
        <NavLink href="/courses" className={linkClass}>
          Courses
        </NavLink>
        <NavLink href="/about" className={linkClass}>
          About
        </NavLink>
        {user && (
          <>
            <NavLink href="/my-courses" className={linkClass}>
              My courses
            </NavLink>
            <NavLink href="/assistant" className={linkClass}>
              Assistant
            </NavLink>
          </>
        )}
        {user?.role === "admin" && (
          <NavLink href="/admin/courses" className={linkClass}>
            Admin
          </NavLink>
        )}

        <span className="ml-auto flex items-center gap-2">
          {user ? (
            <NavLink href="/account" className={linkClass}>
              <span className="inline-block max-w-40 truncate align-bottom">
                {user.name ?? user.email}
              </span>
            </NavLink>
          ) : (
            <>
              <NavLink href="/login" className={linkClass}>
                Sign in
              </NavLink>
              <NavLink href="/register" className={ctaClass}>
                Register
              </NavLink>
            </>
          )}
        </span>
      </nav>
    </header>
  );
}
