import { PageHeader } from "@/components/ui";
import { Studio } from "./studio";

export const metadata = { title: "AI Studio" };

export default function StudioPage() {
  return (
    <div>
      <PageHeader title="AI Studio" description="Make product shots, banners and short videos from a sentence. Everything you make is saved to your media library." />
      <Studio />
    </div>
  );
}
