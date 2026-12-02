// The admin session lives in localStorage, so the server can only render the
// guard's spinner: there is nothing here to validate for instant navigation.
export const instant = false;

// /ecommerce-admin has no page of its own: the panel layout's guard sends
// signed-in staff to their role's landing page and everyone else to login.
export default function AdminIndexPage() {
  return null;
}
