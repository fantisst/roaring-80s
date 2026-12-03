import Layout from "@/components/Layout";
import AdminApprovalsPage from "@/pages/AdminApprovalsPage";
import PosterPage from "@/pages/PosterPage";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});

const posterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: PosterPage,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: AdminApprovalsPage,
});

const routeTree = rootRoute.addChildren([posterRoute, adminRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
