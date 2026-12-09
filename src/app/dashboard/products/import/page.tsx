import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { Card, LinkButton } from "@/components/ui";
import { CsvImporter } from "@/components/dashboard/csv-importer";

export const metadata = { title: "Import products" };

export default async function ImportPage() {
  const { store } = await requireStore();
  const allowed = PLANS[store.plan].csvImport;
  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard/products" className="rounded-full p-2 hover:bg-sand" aria-label="Back"><ArrowLeft className="size-5" /></Link>
        <h1 className="h-display text-3xl">Import products from CSV</h1>
      </div>
      {!allowed ? (
        <Card className="p-8 text-center">
          <Lock className="mx-auto size-8 text-muted" />
          <h2 className="mt-3 font-semibold">Bulk import is on the Growth plan</h2>
          <p className="mt-1 text-sm text-muted">Add up to 500 products in one go from a spreadsheet.</p>
          <LinkButton href="/dashboard/settings/billing" variant="brand" className="mt-5">See plans</LinkButton>
        </Card>
      ) : (
        <Card className="p-6">
          <p className="text-sm text-muted">
            Upload a CSV with a header row. Columns: <code className="rounded bg-sand px-1">name</code>, <code className="rounded bg-sand px-1">price</code> (required), and optionally{" "}
            <code className="rounded bg-sand px-1">compare_at_price</code>, <code className="rounded bg-sand px-1">stock</code>, <code className="rounded bg-sand px-1">description</code>,{" "}
            <code className="rounded bg-sand px-1">category</code>, <code className="rounded bg-sand px-1">sku</code>, <code className="rounded bg-sand px-1">weight_grams</code>,{" "}
            <code className="rounded bg-sand px-1">image_urls</code> (separate with |), <code className="rounded bg-sand px-1">status</code> (ACTIVE or DRAFT). New categories are created for you.
          </p>
          <a
            download="storehub-products-template.csv"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent("name,price,compare_at_price,stock,description,category,sku,weight_grams,image_urls,status\nCotton kurta,899,1199,12,Soft breathable cotton,Kurtas,KUR-01,300,,ACTIVE\n")}`}
            className="mt-3 inline-block text-sm font-semibold text-brand"
          >
            Download a template
          </a>
          <CsvImporter />
        </Card>
      )}
    </div>
  );
}
