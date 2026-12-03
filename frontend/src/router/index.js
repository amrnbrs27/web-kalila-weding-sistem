import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";

const routes = [
  {
    path: "/",
    name: "home",
    component: HomeView,
  },
  {
    path: "/katalog",
    name: "catalog",
    component: () => import("../views/CatalogView.vue"),
  },
  {
    path: "/katalog/catering",
    name: "catalog-catering",
    component: () => import("../views/CateringView.vue"),
  },
  {
    path: "/catering",
    redirect: "/katalog/catering",
  },
  {
    path: "/katalog/wedding",
    name: "catalog-wedding",
    component: () => import("../views/WeddingView.vue"),
  },
  {
    path: "/wedding",
    redirect: "/katalog/wedding",
  },
  {
    path: "/katalog/:category",
    name: "catalog-category",
    component: () => import("../views/CatalogView.vue"),
  },
  {
    path: "/paket/:id",
    name: "package-detail",
    component: () => import("../views/DetailView.vue"),
  },
  {
    path: "/booking/:packageId?",
    name: "booking",
    component: () => import("../views/BookingView.vue"),
  },
  {
    path: "/portofolio",
    name: "portfolio",
    component: () => import("../views/PortfolioView.vue"),
  },
  {
    path: "/portofolio/dekorasi",
    name: "portfolio-dekorasi",
    component: () => import("../views/PortfolioView.vue"),
  },
  {
    path: "/portofolio/catering",
    name: "portfolio-catering",
    component: () => import("../views/CateringPortfolioView.vue"),
  },
  {
    path: "/portofolio/wedding",
    name: "portfolio-wedding",
    component: () => import("../views/WeddingPortfolioView.vue"),
  },
  {
    path: "/blog",
    name: "blog",
    component: () => import("../views/BlogView.vue"),
  },
  {
    path: "/kontak",
    alias: "/contact",
    name: "contact",
    component: () => import("../views/ContactView.vue"),
  },
  {
    path: "/progress",
    name: "progress",
    component: () => import("../views/ProgressView.vue"),
  },
  {
    path: "/self-design",
    name: "self-design",
    component: () => import("../views/selfdesign/canvas.vue"),
  },
  {
    path: "/self-design",
    name: "self-design",
    component: () => import("../views/selfdesign/canvas.vue"),
  },
  {
    path: "/login",
    name: "login",
    component: () => import("../views/LoginView.vue"),
  },
  {
    path: "/register",
    name: "register",
    component: () => import("../views/RegisterView.vue"),
  },
  {
    path: "/admin",
    name: "admin",
    component: () => import("../views/admin/DashboardOrders.vue"),
  },
  {
    path: "/admin/dashboard",
    redirect: "/admin",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

export default router;
