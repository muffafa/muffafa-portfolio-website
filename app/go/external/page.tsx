import { redirect } from 'next/navigation';
import Redirect from '@/components/redirect';
import { isSafeRedirectUrl } from '@/lib/utils';

export default async function ExternalRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const { url } = await searchParams;

  // Only absolute http(s) links: anything else, such as a javascript: URL,
  // would run code on this site when the redirect fires.
  if (!isSafeRedirectUrl(url)) {
    redirect('/');
  }

  return <Redirect to={url} />;
}
