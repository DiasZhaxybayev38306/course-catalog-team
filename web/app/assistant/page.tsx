import type { Metadata } from "next";
import { verifySession } from "@/lib/dal";
import { AssistantPanels } from "./AssistantPanels";

export const metadata: Metadata = { title: "Assistant" };

/** UI-05: recommendations (AI-02), questions (AI-07) and search by meaning (AI-06). */
export default async function AssistantPage() {
  // signed-in users only, like the API routes behind it
  await verifySession("/assistant");
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">AI helper</p>
        <h1 className="text-3xl font-bold">
          Assistant
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Your personal guide to the catalog. Get course recommendations based on your goals,
          ask questions about what each course covers, or search for topics in your own words.
          You can send up to 10 requests a minute.
        </p>
      </header>
      <AssistantPanels />
    </div>
  );
}
