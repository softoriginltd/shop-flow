import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import WishlistCheckout from "@/components/Product/WishlistCheckout";

export default function WishlistCheckoutPage() {
  return (
    <>
      <CommonBanner
        title="Wishlist থেকে একসাথে অর্ডার"
        description="পছন্দের সব পণ্য এক অর্ডারে নিন এবং পণ্য হাতে পেয়ে টাকা পরিশোধ করুন।"
      />
      <WishlistCheckout />
    </>
  );
}
