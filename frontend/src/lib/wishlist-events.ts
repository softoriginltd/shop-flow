export const WISHLIST_CHANGE_EVENT = "pgs:wishlist-change";

export const notifyWishlistChanged = () => {
  window.dispatchEvent(new Event(WISHLIST_CHANGE_EVENT));
};
