import {
  type RouteConfig,
  index,
  route,
  layout,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  layout("dashboard/layout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("roles", "routes/roles.tsx"),
    route("users", "routes/users.tsx"),
    route("users/new", "routes/user-new.tsx"),
    route("tenants", "routes/tenants.tsx"),
    route("tenants/new", "routes/tenant-new.tsx"),

    route("resources", "routes/resources.tsx"),
    route("test", "routes/test.tsx"),
  ]),
] satisfies RouteConfig;
