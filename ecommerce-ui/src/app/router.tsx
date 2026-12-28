import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PageTransition } from '../components/motion/PageTransition';
import { LoadingState } from '../components/common/PageState';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';

const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage
  }))
);
const AdminInventoryPage = lazy(() =>
  import('../pages/admin/AdminInventoryPage').then((module) => ({
    default: module.AdminInventoryPage
  }))
);
const AdminProductFormPage = lazy(() =>
  import('../pages/admin/AdminProductFormPage').then((module) => ({
    default: module.AdminProductFormPage
  }))
);
const AdminProductsPage = lazy(() =>
  import('../pages/admin/AdminProductsPage').then((module) => ({
    default: module.AdminProductsPage
  }))
);
const CartPage = lazy(() =>
  import('../pages/CartPage').then((module) => ({ default: module.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('../pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage }))
);
const HomePage = lazy(() =>
  import('../pages/HomePage').then((module) => ({ default: module.HomePage }))
);
const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((module) => ({ default: module.LoginPage }))
);
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage }))
);
const OrderDetailsPage = lazy(() =>
  import('../pages/OrderDetailsPage').then((module) => ({ default: module.OrderDetailsPage }))
);
const OrdersPage = lazy(() =>
  import('../pages/OrdersPage').then((module) => ({ default: module.OrdersPage }))
);
const ProductDetailsPage = lazy(() =>
  import('../pages/ProductDetailsPage').then((module) => ({ default: module.ProductDetailsPage }))
);
const ProductsPage = lazy(() =>
  import('../pages/ProductsPage').then((module) => ({ default: module.ProductsPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((module) => ({ default: module.RegisterPage }))
);
const SearchPage = lazy(() =>
  import('../pages/SearchPage').then((module) => ({ default: module.SearchPage }))
);

function AuthRedirect() {
  const location = useLocation();
  return <Navigate to="/login" replace state={{ from: location }} />;
}

export function AppRouter() {
  const location = useLocation();

  return (
    <Suspense fallback={<LoadingState label="Loading page" />}>
      <PageTransition key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailsPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/cart"
            element={
              <ProtectedRoute fallback={<AuthRedirect />}>
                <CartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute fallback={<AuthRedirect />}>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute fallback={<AuthRedirect />}>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute fallback={<AuthRedirect />}>
                <OrderDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="ADMIN" fallback={<Navigate to="/login" replace />}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <ProtectedRoute role="ADMIN" fallback={<Navigate to="/login" replace />}>
                <AdminProductsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products/new"
            element={
              <ProtectedRoute role="ADMIN" fallback={<Navigate to="/login" replace />}>
                <AdminProductFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products/:id/edit"
            element={
              <ProtectedRoute role="ADMIN" fallback={<Navigate to="/login" replace />}>
                <AdminProductFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <ProtectedRoute role="ADMIN" fallback={<Navigate to="/login" replace />}>
                <AdminInventoryPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </PageTransition>
    </Suspense>
  );
}
