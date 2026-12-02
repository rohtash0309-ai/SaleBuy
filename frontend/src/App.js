
import "./App.css";

import HomePage from "./pages/HomePage";

// Authentication
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import Register from "./pages/Register";

// Customer Pages
import CustomerDashboard from "./pages/CustomerDashboard";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import DeliveryTracking from "./pages/DeliveryTracking";
import Profile from "./pages/Profile";

// Seller Pages
import SellerDashboard from "./pages/SellerDashboard";
import CreateShop from "./pages/CreateShop";
import MyShop from "./pages/MyShop";
import AddProduct from "./pages/AddProduct";
import MyProducts from "./pages/MyProducts";
import SellerOrders from "./pages/SellerOrders";
import SellerReviews from "./pages/SellerReviews";
import SellerShopReviews from "./pages/SellerShopReviews";

// Product and Shop Pages
import ProductDetails from "./pages/ProductDetails";
import Wishlist from "./pages/Wishlist";
import ProductComparison from "./pages/ProductComparison";
import RecentlyViewed from "./pages/RecentlyViewed";
import NearbyShops from "./pages/NearbyShops";
import ShopDetails from "./pages/ShopDetails";

// Admin Page
import AdminDashboard from "./pages/AdminDashboard";

// Delivery Partner Page
import DeliveryPartnerDashboard from "./pages/DeliveryPartnerDashboard";

function App() {
  const params = new URLSearchParams(window.location.search);
  const page = params.get("page");

  const user = JSON.parse(
    localStorage.getItem("salebuyUser") || "null"
  );

  // ================= ADMIN =================

  if (page === "admin") {
    if (!user || user.role !== "ADMIN") {
      window.location.href = "/?page=login";
      return null;
    }

    return <AdminDashboard />;
  }

  // ================= AUTHENTICATION =================

  if (page === "register") return <Register />;
  if (page === "login") return <Login />;
  if (page === "forgot-password") return <ForgotPassword />;

  // ================= CUSTOMER =================

  if (page === "dashboard") return <CustomerDashboard />;
  if (page === "cart") return <Cart />;
  if (page === "wishlist") return <Wishlist />;
  if (page === "compare") return <ProductComparison />;
  if (page === "orders") return <Orders />;
  if (page === "profile") return <Profile />;

  // Customer Delivery Tracking
  if (page === "track-delivery") {
    if (!user || user.role !== "CUSTOMER") {
      window.location.href = "/?page=login";
      return null;
    }

    return <DeliveryTracking />;
  }

  // ================= DELIVERY PARTNER =================

  if (page === "delivery-partner") {
    if (!user || user.role !== "DELIVERY_PARTNER") {
      window.location.href = "/?page=login";
      return null;
    }

    return <DeliveryPartnerDashboard />;
  }

  // ================= SELLER =================

  if (page === "seller") return <SellerDashboard />;
  if (page === "create-shop") return <CreateShop />;
  if (page === "my-shop") return <MyShop />;
  if (page === "add-product") return <AddProduct />;
  if (page === "my-products") return <MyProducts />;
  if (page === "seller-orders") return <SellerOrders />;
  if (page === "seller-reviews") return <SellerReviews />;
  if (page === "seller-shop-reviews") return <SellerShopReviews />;

  // ================= PRODUCTS AND SHOPS =================

  if (page === "product-details") return <ProductDetails />;
  if (page === "recently-viewed") return <RecentlyViewed />;
  if (page === "nearby-shops") return <NearbyShops />;
  if (page === "shop-details") return <ShopDetails />;

  // ================= PUBLIC HOMEPAGE =================

  return <HomePage />;
}

export default App;
