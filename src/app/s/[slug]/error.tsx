"use client";

import { useParams } from "next/navigation";
import { ErrorView } from "@/components/error-view";

export default function StoreError(props: { error: Error & { digest?: string }; reset: () => void }) {
  const { slug } = useParams<{ slug: string }>();
  return <ErrorView {...props} store home={`/s/${slug}`} homeLabel="Back to the shop" />;
}
