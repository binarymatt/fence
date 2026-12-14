# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`ui/` is the web frontend for the `fence` ConnectRPC service (see `../CLAUDE.md` for the backend). It is a React Router v8 app in **SPA mode** (`ssr: false` in `react-router.config.ts`), built with Vite, Tailwind v4 and shadcn/ui components on top of `@base-ui/react`. It talks to the backend directly from the browser with `@connectrpc/connect-web`.

## Original Setup

- ui was originall setup with this command `npm create vite@latest -- fence-ui --template react-ts`
- shadcn initialized with `pnpm dlx shadcn@latest init --preset b1FQguY2S --template react-router`

## Commands

Use `pnpm` (there is a `pnpm-lock.yaml`; no `package-lock.json`).

- Dev server: `pnpm dev`
- Type check (also regenerates route types into `.react-router/types`): `pnpm typecheck`
- Format: `pnpm format` (Prettier: no semicolons, double quotes, `es5` trailing commas, Tailwind class sorting for `cn`/`cva`)
- Production build / serve: `pnpm build`, then `pnpm start`
- Regenerate TS protobuf code after a `.proto` change: `pnpm buf generate` (run from `ui/` so the local `protoc-gen-es` from `node_modules/.bin` is on `PATH`)
- Add a shadcn component: `pnpm dlx shadcn@latest add <name>` (lands in `app/components/ui/`)

There is no test suite in the UI.

## Architecture

- **Protos and codegen**: `ui/proto` is a symlink to `../proto`, the same source of truth the Go backend uses. `ui/buf.gen.yaml` runs `protoc-gen-es` (`target=ts`, `include_imports: true`) into `app/gen/`, so generated code includes `fence/v1` plus imported deps (`buf/validate`, `temporal/...`). `app/gen/` is committed and must never be hand-edited.
- **RPC client**: `app/lib/client.ts` builds one module-level Connect transport and client; `useClient()` just returns it (it is not a real React hook, which is why it's called inside loaders and event handlers). The backend URL is hardcoded there as `http://localhost:8081`, so run the backend with `-addr :8081` for local development (the backend's documented default is `:8080`). The backend allows CORS from any origin.
- **Messages**: build request messages with `create(XxxSchema, {...})` from `@bufbuild/protobuf`. `int64` fields are `bigint` (e.g. `ttl: BigInt(300)`); timestamps are `Timestamp` messages (`.seconds` is a `bigint`).
- **Routing**: routes are declared explicitly in `app/routes.ts` (files in `app/routes/` are not auto-registered). Everything except `/` is nested under the `dashboard/layout.tsx` layout (sidebar, header, `TitleProvider`). Route modules import generated types from `./+types/<route>`.
- **Data loading**: since this is an SPA, routes fetch data in `clientLoader` (not `loader`) and read it via `loaderData`. After a mutation, refresh with `useRevalidator().revalidate()` or `navigate(...)`.
- **Page title**: pages set the header title with `useTitle().setTitle(...)` from `~/components/ui/title`.
- **Forms**: built with `@felte/react` (`useForm`), composed from the shadcn `Field*` components (see `app/components/environment-form.tsx`).
- **Toasts**: use the base-ui toast manager exported from `~/components/ui/toast` (`toast.add({ type, title, description })`); `<Toaster />` is mounted in `root.tsx`. (`sonner` is also installed but this is the one in use.)
- **Imports**: use the `~/*` alias for `app/*`.

## Gotchas

- `app/dashboard/data.json`, `chart-area-interactive`, `data-table` and `section-cards` are leftover shadcn dashboard template content.
