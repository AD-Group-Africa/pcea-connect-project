import { redirect } from "next/navigation";

/**
 * Older shareable church links (/churches/<id>) now open the church's page in
 * Explore, which uses the same directory id. Links already shared keep working.
 */
export default async function ChurchProfileRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/explore/${encodeURIComponent(id)}`);
}
