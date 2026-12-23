import { redirect } from "next/navigation";
import { createClient } from "@/prismicio";

// Only the designated public selection is eligible for the short URL.
// Never expose the most recently edited client page as a fallback.
export default async function LandingIndex() {
  const selection = await createClient().getByUID("landing_page", "selected-work").catch(() => null);
  redirect(selection ? "/landing/selected-work" : "/");
}
