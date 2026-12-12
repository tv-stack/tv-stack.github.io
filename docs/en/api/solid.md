---
title: Solid
description: useFetchData and useMutateData on @tanstack/solid-query, with query keys derived from the config and cancellation through the query's signal.
order: 6
---

`@js-stack/api/solid` has hooks on `@tanstack/solid-query` 6 (the version for Solid 2). Put a `QueryClientProvider` above them, or pass `queryClient`.

## useFetchData {#use-fetch-data}

```tsx
import { useFetchData } from "@js-stack/api/solid";
import { api } from "./api";

function UserCard(props: { id: number }) {
  const user = useFetchData<User>({
    apiConfig: () => ({ path: `/users/${props.id}` }),
    queryOptions: { staleTime: 60000 },
    client: api,
  });
  return (
    <Show when={user.data} fallback={<p>Loading…</p>}>
      {(u) => <p>{u().name}</p>}
    </Show>
  );
}
```

| Option | What it is |
| --- | --- |
| `apiConfig` | The request, or an accessor of it. With an accessor the query follows it: a new config is a new query key and a new request. |
| `queryOptions` | Options of `useQuery` (`enabled`, `staleTime`, `select`, ...) but `queryFn`, or an accessor of them. `queryKey` is optional. |
| `client` | The client that sends the request. Default: `fetchApi`. |
| `queryClient` | An accessor of the `QueryClient`. Default: the provider's. |

It returns what `useQuery` returns; `error` is an `ApiError`.

## Query keys {#query-keys}

The key is `queryOptions.queryKey`, else `apiQueryKey(config)`: `[url, { method, params, body }]`, where `url` is `url`, or `baseUrl` and `path` joined. The client's `baseUrl` and the headers are not part of it.

The URL comes first, so one prefix matches every query of a URL, whatever its params:

```ts
queryClient.invalidateQueries({ queryKey: ["/users"] });
```

## Cancellation {#cancellation}

The query's `signal` is passed to the request, so a cancelled query (a new key, an unmounted component, `cancelQueries`) aborts it.

## useMutateData {#use-mutate-data}

```tsx
import { useMutateData } from "@js-stack/api/solid";

const save = useMutateData<User, Partial<User>>({
  apiConfig: { path: "/me", method: "PATCH" },
  mutationOptions: {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/me"] });
    },
  },
  client: api,
});

await save.mutate({ name: "An" }); // PATCH /me with the JSON body
```

`apiConfig` is a config (the variables of `mutate` become its `body`) or a function of the variables that returns the whole config:

```ts
const remove = useMutateData<void, number>({
  apiConfig: (id) => ({ path: `/items/${id}`, method: "DELETE" }),
  client: api,
});
```

`mutationOptions` takes the options of `useMutation` but `mutationFn`, or an accessor of them.

## createApiHooks {#create-api-hooks}

Both hooks bound to one client, so components do not pass `client`:

```ts
// api.ts
export const api = createApiClient({ baseUrl, auth });
export const { useFetchData, useMutateData } = createApiHooks(api);
```
