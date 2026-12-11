import PasswordReset from "./pages/store/PasswordReset";
import { lazy, Suspense } from "react";
import { Navigate, Route, BrowserRouter as Router, Routes } from "react-router";
import { ScrollToTop } from "./components/common/ScrollToTop";
// import AppLayout from "./layout/AppLayout";
// import ProtectedRoute from "./components/auth/ProtectedRoute";

const AppLayout = lazy(() => import("./layout/AppLayout"));
const ProtectedRoute = lazy(() => import("./components/auth/ProtectedRoute"));
// Dynamic Imports (Lazy Loading) - Mengunduh halaman hanya saat rute diakses
const Home = lazy(() => import("./pages/Dashboard/SalesDashboard"));
const SizeCharts = lazy(() => import("./pages/Catalog/SizeCharts"));
const AdminVouchers = lazy(() => import("./pages/Marketing/Vouchers"));
const AdminCollections = lazy(() => import("./pages/Marketing/Collections"));
const StyleHits = lazy(() => import("./pages/Marketing/StyleHits"));
const Faqs = lazy(() => import("./pages/Content/Faqs"));
const StoreSettings = lazy(() => import("./pages/Settings/StoreSettings"));
const District = lazy(() => import("./pages/Locations/District"));
const Village = lazy(() => import("./pages/Locations/Village"));
const Categories = lazy(() => import("./pages/Catalog/Categories"));
const Products = lazy(() => import("./pages/Catalog/Products"));
const ProductFormPage = lazy(() => import("./pages/Catalog/Products/form"));
const Orders = lazy(() => import("./pages/Sales/Orders"));
const OrderDetail = lazy(() => import("./pages/Sales/Orders/detail"));
const Province = lazy(() => import("./pages/Locations/Province/index"));
const ProvinceForm = lazy(() => import("./pages/Locations/Province/form"));
const City = lazy(() => import("./pages/Locations/City/index"));
const CityForm = lazy(() => import("./pages/Locations/City/form"));
const StoreLayout = lazy(() => import("./layout/store/StoreLayout"));
const StoreHome = lazy(() => import("./pages/store/Home"));
const Shop = lazy(() => import("./pages/store/Shop"));
const ProductDetail = lazy(() => import("./pages/store/ProductDetail"));
const AuthPage = lazy(() => import("./pages/store/AuthPage"));
const Cart = lazy(() => import("./pages/store/Cart"));
const Checkout = lazy(() => import("./pages/store/Checkout"));
const Payment = lazy(() => import("./pages/store/Payment"));
const TrackOrder = lazy(() => import("./pages/store/TrackOrder"));
const Vouchers = lazy(() => import("./pages/store/Vouchers"));
const CollectionsPage = lazy(() => import("./pages/store/Collections"));
const CollectionDetail = lazy(() => import("./pages/store/CollectionDetail"));
const StaticPage = lazy(() => import("./pages/store/StaticPage"));
const About = lazy(() => import("./pages/store/About"));
const PrivacyPolicy = lazy(() => import("./pages/store/PrivacyPolicy"));
const Faq = lazy(() => import("./pages/store/Faq"));
const AccountOrders = lazy(() => import("./pages/store/account/Orders"));
const RequireAuth = lazy(() => import("./components/store/RequireAuth"));
const AccountLayout = lazy(() => import("./pages/store/account/AccountLayout"));
const AccountProfile = lazy(() => import("./pages/store/account/Profile"));
const AccountPassword = lazy(() => import("./pages/store/account/Password"));
const AccountAddresses = lazy(() => import("./pages/store/account/Addresses"));
const AccountLikes = lazy(() => import("./pages/store/account/Likes"));
const AccountWishlist = lazy(() => import("./pages/store/account/Wishlist"));
const NotFound = lazy(() => import("./pages/OtherPage/NotFound"));
const Users = lazy(() => import("./pages/Users/UserList"));
const UserProfiles = lazy(() => import("./pages/UserProfiles"));

// Component Loading indikator saat chunk JS halaman sedang diunduh
const PageLoader = () => (
  <div className="flex h-screen items-center justify-center bg-white dark:bg-gray-900">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
  </div>
);

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Storefront (pembeli) */}
          <Route element={<StoreLayout />}>
            <Route path="/" element={<StoreHome />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:slug" element={<ProductDetail />} />
            <Route path="/about" element={<About />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/collections/:slug" element={<CollectionDetail />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/forgot-password" element={<PasswordReset mode="forgot" />} />
            <Route path="/reset-password" element={<PasswordReset mode="reset" />} />
            <Route element={<RequireAuth />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/payment/:invoice" element={<Payment />} />
              <Route path="/account" element={<AccountLayout />}>
                <Route index element={<AccountProfile />} />
                <Route path="password" element={<AccountPassword />} />
                <Route path="addresses" element={<AccountAddresses />} />
                <Route path="likes" element={<AccountLikes />} />
                <Route path="wishlist" element={<AccountWishlist />} />
                <Route path="orders" element={<AccountOrders />} />
              </Route>
            </Route>
            <Route path="/faq" element={<Faq />} />
            <Route path="/help/payment" element={<StaticPage page="payment" />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/vouchers" element={<Vouchers />} />
            <Route path="/track-order" element={<TrackOrder />} />
          </Route>

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<Home />} />

              <Route path="categories" element={<Categories />} />
              <Route path="products" element={<Products />} />
              <Route path="products/create" element={<ProductFormPage />} />
              <Route path="products/:uuid/edit" element={<ProductFormPage />} />
              <Route path="size-charts" element={<SizeCharts />} />
              <Route path="vouchers" element={<AdminVouchers />} />
              <Route path="collections" element={<AdminCollections />} />
              <Route path="style-hits" element={<StyleHits />} />
              <Route path="faqs" element={<Faqs />} />
              <Route path="settings" element={<StoreSettings />} />
              <Route path="location/district" element={<District />} />
              <Route path="location/village" element={<Village />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:uuid" element={<OrderDetail />} />
              <Route path="profile" element={<UserProfiles />} />
              <Route path="users" element={<Users />} />

              {/* Locations */}
              <Route path="location/province" element={<Province />} />
              <Route path="location/province/create" element={<ProvinceForm />} />
              <Route path="location/province/:uuid/edit" element={<ProvinceForm />} />

              <Route path="location/city" element={<City />} />
              <Route path="location/city/create" element={<CityForm />} />
              <Route path="location/city/:uuid/edit" element={<CityForm />} />
            </Route>
          </Route>

          {/* Auth Layout */}
          <Route path="/signin" element={<Navigate to="/login" replace />} />

          {/* Fallback Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Router>
  );
}