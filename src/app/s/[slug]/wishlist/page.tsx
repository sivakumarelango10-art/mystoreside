import { WishlistView } from "@/components/store/wishlist";

export const metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return <WishlistView />;
}
