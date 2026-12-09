import { PageHeader } from "@/components/ui";
import { MediaLibrary } from "@/components/builder/media-library";

export const metadata = { title: "Media library" };

export default function MediaPage() {
  return (
    <div>
      <PageHeader title="Media library" description="Logos, banners, lookbook shots and product photos, ready to reuse anywhere in your store." />
      <div className="card p-5 sm:p-6">
        <MediaLibrary />
      </div>
    </div>
  );
}
