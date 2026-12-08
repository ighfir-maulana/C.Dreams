import { lazy, Suspense } from "react";
import { Route, BrowserRouter as Router, Routes } from "react-router";
import { ScrollToTop } from "./components/common/ScrollToTop";
// import AppLayout from "./layout/AppLayout";
// import ProtectedRoute from "./components/auth/ProtectedRoute";

const AppLayout = lazy(() => import("./layout/AppLayout"));
const ProtectedRoute = lazy(() => import("./components/auth/ProtectedRoute"));
// Dynamic Imports (Lazy Loading) - Mengunduh halaman hanya saat rute diakses
const SignIn = lazy(() => import("./pages/AuthPages/SignIn"));
const SignUp = lazy(() => import("./pages/AuthPages/SignUp"));
const Home = lazy(() => import("./pages/Dashboard/Ecommerce"));
const Province = lazy(() => import("./pages/Locations/Province/index"));
const ProvinceForm = lazy(() => import("./pages/Locations/Province/form"));
const City = lazy(() => import("./pages/Locations/City/index"));
const CityForm = lazy(() => import("./pages/Locations/City/form"));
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
          {/* Dashboard Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index path="/" element={<Home />} />

              <Route path="/profile" element={<UserProfiles />} />
              <Route path="/users" element={<Users />} />

              {/* Locations */}
              <Route path="/location/province" element={<Province />} />
              <Route path="/location/province/create" element={<ProvinceForm />} />
              <Route path="/location/province/:uuid/edit" element={<ProvinceForm />} />

              <Route path="/location/city" element={<City />} />
              <Route path="/location/city/create" element={<CityForm />} />
              <Route path="/location/city/:uuid/edit" element={<CityForm />} />
            </Route>
          </Route>

          {/* Auth Layout */}
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Fallback Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Router>
  );
}