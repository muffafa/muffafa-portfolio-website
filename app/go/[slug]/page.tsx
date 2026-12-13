import { redirects } from "@/lib/redirects";
import Redirect from "@/components/redirect";
import { notFound } from "next/navigation";

interface RedirectPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function RedirectPage({ params }: RedirectPageProps) {
  const { slug } = await params;
  const destination = redirects[slug];

  if (!destination) {
    notFound();
  }

  return <Redirect to={destination} />;
}
