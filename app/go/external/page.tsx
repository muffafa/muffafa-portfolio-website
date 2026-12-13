import { redirect } from 'next/navigation';
import Redirect from '@/components/redirect';
import { isAllowedExternalUrl } from '@/lib/external-links';

export default async function ExternalRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const { url } = await searchParams;

  // Only the external links the site shows (see lib/external-links.ts).
  // Anything else, from unknown sites to javascript: URLs, goes home.
  if (!isAllowedExternalUrl(url)) {
    redirect('/');
  }

  return <Redirect to={url} />;
}
