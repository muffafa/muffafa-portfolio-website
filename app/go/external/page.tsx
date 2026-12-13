import { redirect } from 'next/navigation';
import Redirect from '@/components/redirect';

export default async function ExternalRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const { url } = await searchParams;

  if (!url) {
    redirect('/');
  }

  return <Redirect to={url} />;
}
